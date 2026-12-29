const {test,expect}=require('@playwright/test');
const {fork}=require('node:child_process');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {randomBytes}=require('node:crypto');
const {once}=require('node:events');

test('two private sessions share edits across views, offline recovery and host restart',async({browser})=>{
 const dir=mkdtempSync(join(tmpdir(),'valley-browser-'));
 const {initialize}=await import('../.typed-build/server/world.js');
 initialize(join(dir,'shared.sqlite'));
 const keys=[randomBytes(32).toString('hex'),randomBytes(32).toString('hex')];
 let child;
 async function start(port){
  child=fork('.typed-build/server/host.js',[],{env:{...process.env,PORT:String(port),VALLEY_DIR:dir,VALLEY_P1:keys[0],VALLEY_P2:keys[1]}});
  const [bound]=await Promise.race([once(child,'message'),once(child,'exit').then(()=>{throw Error('Host exited');})]);
  return bound;
 }
 async function stop(signal='SIGTERM'){
  if(child&&child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill(signal);await exited;}
 }
 const one=await browser.newContext(),two=await browser.newContext();
 try{
  const port=await start(0),base='http://127.0.0.1:'+port;
  const a=await one.newPage(),b=await two.newPage();
  const errors=[];
  for(const page of [a,b])page.on('pageerror',e=>errors.push(e.message));
  const unauth=await one.request.post(base+'/sync',{headers:{Origin:base,'Content-Type':'application/json'},data:'null'});
  expect(unauth.status()).toBe(401);
  await Promise.all([a.goto(base+'/shared?profile=1#'+keys[0]),b.goto(base+'/shared#'+keys[1])]);
  await expect(a.locator('#status')).toContainText('Player 1');
  await expect(b.locator('#status')).toContainText('Player 2');
  expect(a.url()).toBe(base+'/shared?profile=1');
  await b.locator('#view').click();
  await expect(b.locator('#view')).toHaveText('Classic 2D');
  const canvas=a.locator('#world'),box=await canvas.boundingBox();
  await canvas.click({position:await canvas.evaluate(e=>({x:(Math.floor(Math.ceil(e.width/32)/2)+.5)*32*e.clientWidth/e.width,y:(Math.floor(Math.ceil(e.height/32)/2)+1.5)*32*e.clientHeight/e.height}))});
  await expect(a.locator('#inventory')).toContainText('Earth 1');
  await expect(b.locator('#world')).toHaveAttribute('data-revision','1');
  await expect(b.locator('#inventory')).toContainText('Earth 0');
  await one.setOffline(true);
  await expect(a.locator('#status')).toContainText('Reconnecting');
  await b.locator('#hud-menu').click();await b.locator('#hud-access').click();await b.locator('#hud-close').click();
  await b.locator('[data-move="1,0"]').click();
  await expect(b.locator('#world')).toHaveAttribute('data-revision','2');
  await one.setOffline(false);
  await expect(canvas).toHaveAttribute('data-revision','2',{timeout:8000});
  await expect.poll(()=>a.locator('#profile').evaluate(el=>JSON.parse(el.textContent).recovery.count)).toBeGreaterThan(0);
  await stop();
  // Leave both documents alive while the actual host socket is down. Force
  // the recovery path before reload rather than relying on a 500ms poll race.
  await expect(a.locator('#status')).toContainText('Reconnecting');
  await expect(b.locator('#status')).toContainText('Reconnecting');
  await start(port);
  await expect(a.locator('#status')).toContainText('Player 1',{timeout:10000});
  await expect(b.locator('#status')).toContainText('Player 2',{timeout:10000});
  for(const page of [a,b])await expect(page.locator('#world')).toHaveAttribute('data-revision','2');
  // Repeat the original quick stop/start/reload boundary without waiting for
  // an acknowledgement from either document. Retain the page-error assertion.
  await stop('SIGKILL');
  await start(port);
  await Promise.all([a.reload(),b.reload()]);
  await expect(a.locator('#inventory')).toContainText('Earth 1');
  await expect(b.locator('#status')).toContainText('Player 2');
  await expect(b.locator('#world')).toHaveAttribute('data-revision','2');
  await b.locator("#explore").click();
  await expect(b.locator("#world")).toHaveAttribute("aria-label","First-person world");
  await expect(canvas).toHaveAttribute("aria-label","Classic world view");
  // Dispatch four moves in one browser task, before the first acknowledgement.
  await b.evaluate(()=>{for(let i=0;i<4;i++)document.querySelector('[data-move="1,0"]').click();});
  await expect(b.locator('#world')).toHaveAttribute('data-revision','6');
  await expect(canvas).toHaveAttribute('data-revision','6');
  expect(errors).toEqual([]);
 }finally{
  await one.close();await two.close();await stop();
  rmSync(dir,{recursive:true,force:true});
 }
});

test('lost acknowledgement survives page reload without awarding the block twice',async({page})=>{
 const dir=mkdtempSync(join(tmpdir(),'valley-retry-'));
 const {initialize}=await import('../.typed-build/server/world.js');
 initialize(join(dir,'shared.sqlite'));
 const key=randomBytes(32).toString('hex');
 const child=fork('.typed-build/server/host.js',[],{env:{...process.env,PORT:'0',VALLEY_DIR:dir,VALLEY_P1:key,VALLEY_P2:randomBytes(32).toString('hex')}});
 try{
  const [port]=await once(child,'message');
  const base='http://127.0.0.1:'+port;
  const results=[];
  let drop=true;
  await page.route('**/sync',async route=>{
   const request=route.request();
   if(request.postData()==='null')return route.continue();
   const response=await route.fetch();
   results.push((await response.json()).result);
   if(drop)return route.abort();
   await route.fulfill({response});
  });
  await page.goto(base+'/shared#'+key);
  await expect(page.locator('#status')).toContainText('Player 1');
  const canvas=page.locator('#world'),box=await canvas.boundingBox();
  await canvas.click({position:await canvas.evaluate(e=>({x:(Math.floor(Math.ceil(e.width/32)/2)+.5)*32*e.clientWidth/e.width,y:(Math.floor(Math.ceil(e.height/32)/2)+1.5)*32*e.clientHeight/e.height}))});
  await expect(page.locator('#status')).toContainText('Reconnecting');
  expect(results[0]).toBe('accepted');
  await page.goto('about:blank');
  drop=false;
  await page.goto(base+'/shared');
  await expect(page.locator('#status')).toContainText('Player 1');
  await expect(page.locator('#inventory')).toContainText('Earth 1');
  await expect(canvas).toHaveAttribute('data-revision','1');
  expect(results.at(-1)).toBe('duplicate');
  const count=results.length;
  await page.reload();
  await expect(page.locator('#status')).toContainText('Player 1');
  expect(results.length).toBe(count);
 }finally{
  if(child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill();await exited;}
  rmSync(dir,{recursive:true,force:true});
 }
});

test('an interrupted burst resumes the entire durable queue exactly once',async({page})=>{
 const dir=mkdtempSync(join(tmpdir(),'valley-burst-'));
 const {initialize}=await import('../.typed-build/server/world.js');
 const world=initialize(join(dir,'shared.sqlite')),key=randomBytes(32).toString('hex');
 const child=fork('.typed-build/server/host.js',[],{env:{...process.env,PORT:'0',VALLEY_DIR:dir,VALLEY_P1:key,VALLEY_P2:randomBytes(32).toString('hex')}});
 try{
  const [port]=await once(child,'message');
  const base='http://127.0.0.1:'+port;
  const seen=[];let drop=true;
  await page.route('**/sync',async route=>{
   if(route.request().postData()==='null')return route.continue();
   const response=await route.fetch();
   const reply=await response.json();
   seen.push([reply.sequence,reply.result]);
   if(drop)return route.abort();
   await route.fulfill({response});
  });
  await page.goto(base+'/shared#'+key);
  await expect(page.locator('#status')).toContainText('Player 1');
  const count=()=>page.evaluate(async world=>{
   const {openWorldDB}=await import('/packages/persistence/indexed.js');
   const {outbox}=await import('/packages/persistence/outbox.js');
   const db=await openWorldDB();
   try{return (await outbox(db,world,'p1').read()).length;}finally{db.close();}
  },world);
  await page.evaluate(()=>{for(let i=0;i<4;i++)document.querySelector('[data-move="-1,0"]').click();});
  await expect(page.locator('#status')).toContainText('Reconnecting');
  await expect.poll(count).toBe(4);
  await page.goto('about:blank');
  drop=false;await page.goto(base+'/shared');
  await expect(page.locator('#world')).toHaveAttribute('data-revision','4');
  await expect.poll(count).toBe(0);
  expect(seen.filter(r=>r[1]==='accepted').map(r=>r[0])).toEqual([1,2,3,4]);
  expect(seen).toContainEqual([1,'duplicate']);
 }finally{
  if(child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill();await exited;}
  rmSync(dir,{recursive:true,force:true});
 }
});


test('JW150 lost acknowledgement while peer advances authority recovers without overwrite',async({browser})=>{
 const dir=mkdtempSync(join(tmpdir(),'valley-concurrent-recovery-'));
 const {initialize}=await import('../.typed-build/server/world.js');
 initialize(join(dir,'shared.sqlite'));
 const keys=[randomBytes(32).toString('hex'),randomBytes(32).toString('hex')];
 const child=fork('.typed-build/server/host.js',[],{env:{...process.env,PORT:'0',VALLEY_DIR:dir,VALLEY_P1:keys[0],VALLEY_P2:keys[1]}});
 const one=await browser.newContext(),two=await browser.newContext();
 try{
  const [port]=await once(child,'message'),base='http://127.0.0.1:'+port;
  const a=await one.newPage(),b=await two.newPage();
  let drop=true;const seen=[];
  await a.route('**/sync',async route=>{
   if(route.request().postData()==='null')return route.continue();
   const response=await route.fetch(),reply=await response.json();
   seen.push([reply.sequence,reply.result]);
   if(drop)return route.abort();
   await route.fulfill({response});
  });
  await Promise.all([a.goto(base+'/shared#'+keys[0]),b.goto(base+'/shared#'+keys[1])]);
  await expect(a.locator('#status')).toContainText('Player 1');
  await expect(b.locator('#status')).toContainText('Player 2');
  await a.keyboard.press('ArrowLeft');
  await expect(a.locator('#status')).toContainText('Reconnecting');
  expect(seen).toContainEqual([1,'accepted']);
  await expect(b.locator('#world')).toHaveAttribute('data-revision','1');
  await b.keyboard.press('ArrowRight');
  await expect(b.locator('#world')).toHaveAttribute('data-revision','2');
  await a.goto('about:blank');drop=false;
  await a.goto(base+'/shared');
  await expect(a.locator('#world')).toHaveAttribute('data-revision','2');
  await expect.poll(()=>seen.some(r=>r[0]===1&&r[1]==='duplicate')).toBe(true);
  await a.keyboard.press('ArrowLeft');
  await expect(a.locator('#world')).toHaveAttribute('data-revision','3');
  await expect(b.locator('#world')).toHaveAttribute('data-revision','3');
  expect(seen.filter(r=>r[1]==='accepted').map(r=>r[0])).toEqual([1,2]);
  await Promise.all([a.reload(),b.reload()]);
  for(const page of [a,b])await expect(page.locator('#world')).toHaveAttribute('data-revision','3');
 }finally{
  await one.close();await two.close();
  if(child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill();await exited;}
  rmSync(dir,{recursive:true,force:true});
 }
});
