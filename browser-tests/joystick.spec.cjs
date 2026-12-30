const {test,expect}=require('@playwright/test');
async function world(page){
 return page.evaluate(()=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('jozef-reborn',1);
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{const db=req.result,tx=db.transaction('worlds','readonly'),get=tx.objectStore('worlds').get('jozef-reborn-world-v2');
   get.onsuccess=()=>resolve(JSON.parse(get.result));get.onerror=()=>reject(get.error);tx.oncomplete=()=>db.close();};
 }));
}
async function press(page,x,y,measure=false){
 if(measure)await page.locator('#joystick').evaluate(pad=>{
  // Capture the trusted browser-delivered coordinates before game handlers.
  // WebKit can round a requested mouse position away from the nominal axis.
  pad.addEventListener('pointerdown',event=>{
   const b=pad.getBoundingClientRect();
   window.__jw340Press={x:event.clientX-b.left-b.width/2,y:event.clientY-b.top-b.height/2,trusted:event.isTrusted};
  },{capture:true,once:true});
 });
 const b=await page.locator('#joystick').boundingBox();
 await page.mouse.move(b.x+b.width/2+x*b.width*.31,b.y+b.height/2+y*b.height*.31);
 await page.mouse.down();
 if(measure){
  const actual=await page.evaluate(()=>window.__jw340Press);
  expect(actual.trusted).toBe(true);
  expect(Math.hypot(actual.x,actual.y)).toBeGreaterThan(10);
  return actual;
 }
}
async function start(page,gpu=false,third=false){
 await page.setViewportSize({width:390,height:844});
 await page.goto('http://127.0.0.1:8080/'+(gpu?'?frontier=1':'?frontier=0'));
 await expect(page.locator('#inventory')).toContainText('Earth 0');
 if(gpu){
  await expect(page.locator('#frontier')).toBeVisible();
  if(!third)await page.locator('#frontier-view').click();
  await expect(page.locator('#frontier')).toHaveAttribute('data-submitted-projection',new RegExp('^'+(third?'third':'first')+':'));
 }else{
  await page.locator('#hud-menu').click();await page.locator('#hud-first').click();
 }
 await expect(page.locator('#world')).toHaveAttribute('aria-label','First-person world');
}
function addedMoves(before,after){
 return Object.entries(after.receipts).filter(([id])=>!Object.hasOwn(before.receipts,id)).map(([,raw])=>JSON.parse(raw)).sort((a,b)=>a[4]-b[4]);
}
function delta(before,after){
 const p=before.entities.p1.position,q=after.entities.p1.position;
 return [q.x-p.x,q.z-p.z];
}
async function committed(page,before){
 await expect.poll(async()=>addedMoves(before,await world(page)).length).toBeGreaterThan(0);
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 return world(page);
}
// Independent oracle uses raw delivered screen displacement, not input CSS,
// steering helpers, or the requested Playwright position. Check every prefix.
function balancedPath(before,after,wx,wz){
 const moves=addedMoves(before,after),total=Math.abs(wx)+Math.abs(wz);
 expect(moves.length).toBeGreaterThanOrEqual(4);
 let x=0,z=0;
 for(const [i,m] of moves.entries()){
  expect(m.slice(0,2)).toEqual(['move','p1']);
  expect(m[4]).toBe(before.revision+i);
  expect(Math.abs(m[2])+Math.abs(m[3])).toBe(1);
  expect(m[2]===0||m[2]===Math.sign(wx)).toBe(true);
  expect(m[3]===0||m[3]===Math.sign(wz)).toBe(true);
  x+=m[2];z+=m[3];
  expect(Math.abs(x-(i+1)*wx/total)).toBeLessThanOrEqual(.500001);
  expect(Math.abs(z-(i+1)*wz/total)).toBeLessThanOrEqual(.500001);
 }
 expect(delta(before,after)).toEqual([x,z]);
 expect(after.revision-before.revision).toBe(moves.length);
 expect(x).toBeLessThan(0);expect(z).toBeGreaterThan(0);
 return moves;
}
function expectLeft(actual){
 expect(actual.x).toBeLessThan(0);
 expect(Math.abs(actual.y/actual.x)).toBeLessThan(.12);
}
async function step(page,x,y,dx,dz){
 const before=await world(page);
 await press(page,x,y);await page.mouse.up();
 const after=await committed(page,before),moves=addedMoves(before,after);
 // Each receipt remains a canonical unit command; tolerate a genuine repeat
 // only when browser scheduling held the trusted press across its deadline.
 for(const move of moves)expect(move.slice(0,4)).toEqual(['move','p1',dx,dz]);
 expect(delta(before,after)).toEqual([dx*moves.length,dz*moves.length]);
 expect(after.revision-before.revision).toBe(moves.length);
 await page.waitForTimeout(600);
 expect(addedMoves(before,await world(page))).toEqual(moves);
}
async function turn(page,angle){
 const b=await page.locator('#world').boundingBox(),dx=angle*b.width/4;
 const x=b.x+b.width*.5,y=b.y+b.height*.45;
 await page.mouse.move(x,y);await page.mouse.down();
 await page.mouse.move(x+dx,y,{steps:4});await page.mouse.up();
}
for(const gpu of [false,true])test('JW340 camera-relative left joystick before and after quarter turn ('+(gpu?'GPU':'Canvas')+')',async({page})=>{
 await start(page,gpu);
 // West-facing camera: left is world +z; never world -x (forward).
 await step(page,-1,0,0,1);
 await turn(page,-Math.PI/2);
 // Forward now +z; left now +x, independent of world compass.
 await step(page,0,-1,0,1);
 await step(page,-1,0,1,0);
});
test('JW340 third-person orbit offset and sustained left use both ground axes',async({page})=>{
 await start(page,true,true);
 const before=await world(page);
 const actual=await press(page,-1,0,true);
 try{
  expectLeft(actual);
  // The actual eye yaw is +.35; screen-left must be west AND south.
  await expect.poll(async()=>addedMoves(before,await world(page)).length).toBeGreaterThanOrEqual(4);
 }finally{await page.mouse.up();}
 const after=await committed(page,before);
 const moves=balancedPath(before,after,
  actual.x*Math.sin(.35)+actual.y*Math.cos(.35),
  -actual.x*Math.cos(.35)+actual.y*Math.sin(.35));
 await page.waitForTimeout(600);
 expect(addedMoves(before,await world(page))).toEqual(moves);
});
test('JW340 diagonal hold retains both intended axes and releases in the dead zone',async({page})=>{
 await start(page);
 const before=await world(page);
 const actual=await press(page,-Math.SQRT1_2,-Math.SQRT1_2,true);
 try{
  expect(actual.x).toBeLessThan(0);expect(actual.y).toBeLessThan(0);
  expect(actual.x/actual.y).toBeGreaterThan(.8);expect(actual.x/actual.y).toBeLessThan(1.2);
  await expect.poll(async()=>addedMoves(before,await world(page)).length).toBeGreaterThanOrEqual(4);
  const b=await page.locator('#joystick').boundingBox();
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2);
  await expect.poll(()=>page.locator('#joystick').evaluate(e=>e.style.getPropertyValue('--jx'))).toBe('0px');
  const after=await committed(page,before);
  const moves=balancedPath(before,after,actual.y,-actual.x);
  await page.waitForTimeout(650);
  expect(addedMoves(before,await world(page))).toEqual(moves);
 }finally{await page.mouse.up();}
});
test('JW340 classic controls remain intact and valley left follows isometric screen',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('http://127.0.0.1:8080/');
 await expect(page.locator('#inventory')).toContainText('Earth 0');
 await step(page,-1,0,-1,0);
 await page.locator('#view').click();
 await expect(page.locator('#world')).toHaveAttribute('aria-label','Valley view');
 const before=await world(page);
 const actual=await press(page,-1,0,true);
 try{expectLeft(actual);await expect.poll(async()=>addedMoves(before,await world(page)).length).toBeGreaterThanOrEqual(4);}
 finally{await page.mouse.up();}
 const after=await committed(page,before);
 const moves=balancedPath(before,after,actual.x/38+actual.y/20,-actual.x/38+actual.y/20);
 await page.waitForTimeout(600);
 expect(addedMoves(before,await world(page))).toEqual(moves);
});

test('JW377 repeated walking commits every receipt without restarting save notifications',async({page})=>{
 await start(page);
 const canvas=page.locator('#world'),status=page.locator('#status');
 await page.keyboard.press('ArrowLeft');
 await expect(canvas).toHaveAttribute('data-committed-revision','1');
 await expect(canvas).toHaveAttribute('data-save-state','saved');
 await expect(status).toHaveText('World saved');
 await page.evaluate(()=>{
  const notices=window.__jw377Notices=[];
  const observe=new MutationObserver(records=>notices.push(...records.map(r=>r.type)));
  for(const id of ['status','hud-sync'])observe.observe(document.getElementById(id),{childList:true,characterData:true,attributes:true,subtree:true});
 });
 for(let i=2;i<=5;i++){
  await page.keyboard.press('ArrowLeft');
  await expect(canvas).toHaveAttribute('data-committed-revision',String(i));
  await expect(canvas).toHaveAttribute('data-save-state','saved');
 }
 expect(await page.evaluate(()=>window.__jw377Notices)).toEqual([]);
 const durable=await world(page);
 expect(durable.revision).toBe(5);
 expect(Object.keys(durable.receipts)).toHaveLength(5);
 expect(durable.entities.p1.position.x).toBe(-5);
 await page.reload();
 await expect(page.locator('#inventory')).toContainText('Earth');
 const recovered=await world(page);
 expect(recovered.revision).toBe(durable.revision);
 expect(recovered.receipts).toEqual(durable.receipts);
});

test('JW383 capture refusal permits continuous steering outside pad, then releases without drift',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('http://127.0.0.1:8080/');
 await expect(page.locator('#inventory')).toContainText('Earth 0');
 await page.locator('#joystick').evaluate(pad=>{pad.setPointerCapture=()=>{throw new DOMException('Capture unavailable','NotFoundError');};});
 const before=await world(page),b=await page.locator('#joystick').boundingBox();
 await press(page,-1,0);
 try{
  await expect.poll(async()=>addedMoves(before,await world(page)).filter(m=>m[2]===-1).length).toBeGreaterThanOrEqual(2);
  await page.mouse.move(b.x+b.width+24,b.y+b.height/2);
  await expect.poll(async()=>addedMoves(before,await world(page)).filter(m=>m[2]===1).length).toBeGreaterThanOrEqual(2);
 }finally{await page.mouse.up();}
 const after=await committed(page,before);
 const moves=addedMoves(before,after);
 expect(moves.every(m=>m[3]===0&&Math.abs(m[2])===1)).toBe(true);
 await expect.poll(()=>page.locator('#joystick').evaluate(e=>e.style.getPropertyValue('--jx'))).toBe('0px');
 await page.waitForTimeout(650);
 expect(addedMoves(before,await world(page))).toEqual(moves);
});
