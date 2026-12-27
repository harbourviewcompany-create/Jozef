const {test,expect}=require('@playwright/test');
const {fork}=require('node:child_process');
const {once}=require('node:events');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {randomBytes}=require('node:crypto');

test('reopened invite keeps the session and page options',async({browser})=>{
 const dir=mkdtempSync(join(tmpdir(),'valley-invite-'));
 const {initialize}=await import('../.typed-build/server/world.js');
 initialize(join(dir,'shared.sqlite'));
 const key=randomBytes(32).toString('hex');
 const child=fork('.typed-build/server/host.js',[],{env:{...process.env,PORT:'0',VALLEY_DIR:dir,VALLEY_P1:key,VALLEY_P2:randomBytes(32).toString('hex')}}});
 const paired=await browser.newContext(),stranger=await browser.newContext();
 try{
  const [port]=await once(child,'message');
  const base='http://127.0.0.1:'+port,invite=base+'/shared?frontier=1#'+key;
  const page=await paired.newPage();
  for(let visit=0;visit<2;visit++){
   await page.goto('about:blank');
   const response=await page.goto(invite);
   expect(response.status()).toBe(200);
   await expect(page.locator('#status')).toContainText('Connected · Player 1');
   expect(page.url()).toBe(base+'/shared?frontier=1');
   await expect(page.locator('#frontier')).toBeVisible();
   await expect(page.locator('#frontier')).toHaveAttribute('data-rendered-revision',/^\d+$/);
  }
  const other=await stranger.newPage();
  await other.goto(invite);
  await expect(other.locator('#status')).toContainText('Pair this device');
 }finally{
  await paired.close();await stranger.close();
  if(child.exitCode===null){const exited=once(child,'exit');child.kill();await exited;}
  rmSync(dir,{recursive:true,force:true});
 }
});

test('a dropped pairing request keeps the invite and retries',async({browser})=>{
 const dir=mkdtempSync(join(tmpdir(),'valley-retry-'));
 const {initialize}=await import('../.typed-build/server/world.js');
 initialize(join(dir,'shared.sqlite'));
 const key=randomBytes(32).toString('hex');
 const child=fork('.typed-build/server/host.js',[],{env:{...process.env,PORT:'0',VALLEY_DIR:dir,VALLEY_P1:key,VALLEY_P2:randomBytes(32).toString('hex')}}});
 const context=await browser.newContext();
 try{
  const [port]=await once(child,'message');
  const page=await context.newPage();
  let offline=true;
  await page.route('**/pair',route=>offline?route.abort():route.continue());
  await page.goto('http://127.0.0.1:'+port+'/shared#'+key);
  await expect(page.locator('#status')).toContainText('Reconnecting');
  expect(page.url()).not.toContain(key);
  expect(new URL(page.url()).hash).toBe('');
  // HUD input and focus management are live while pairing is still offline.
  await page.locator('#hud-menu').click();
  await expect(page.locator('#hud-panel')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#hud-panel')).toBeHidden();
  // Same-tab reload resumes the invite from session storage, not the URL.
  await page.reload();
  await expect(page.locator('#status')).toContainText('Reconnecting');
  expect(new URL(page.url()).hash).toBe('');
  await page.locator('#hud-menu').click();
  await expect(page.locator('#hud-panel')).toBeVisible();
  await page.keyboard.press('Escape');
  offline=false;
  await expect(page.locator('#status')).toContainText('Connected · Player 1',{timeout:20000});
  expect(page.url()).not.toContain('#');
  expect(await page.evaluate(()=>sessionStorage.getItem('valley-pending-invite'))).toBeNull();
 }finally{
  await context.close();
  if(child.exitCode===null){const exited=once(child,'exit');child.kill();await exited;}
  rmSync(dir,{recursive:true,force:true});
 }
});
