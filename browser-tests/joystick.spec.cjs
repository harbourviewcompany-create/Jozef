const {test,expect}=require('@playwright/test');
async function world(page){
 return page.evaluate(()=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('jozef-reborn',1);
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{const db=req.result,tx=db.transaction('worlds','readonly'),get=tx.objectStore('worlds').get('jozef-reborn-world-v2');
   get.onsuccess=()=>resolve(JSON.parse(get.result));get.onerror=()=>reject(get.error);tx.oncomplete=()=>db.close();};
 }));
}
async function press(page,x,y){
 const b=await page.locator('#joystick').boundingBox();
 await page.mouse.move(b.x+b.width/2+x*b.width*.31,b.y+b.height/2+y*b.height*.31);
 await page.mouse.down();
}
async function start(page,gpu=false,third=false){
 await page.setViewportSize({width:390,height:844});
 await page.goto('http://127.0.0.1:8080/'+(gpu?'?frontier=1':''));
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
 return Object.entries(after.receipts).filter(([id])=>!Object.hasOwn(before.receipts,id)).map(([,raw])=>JSON.parse(raw));
}
function delta(before,after){
 const p=before.entities.p1.position,q=after.entities.p1.position;
 return [q.x-p.x,q.z-p.z];
}
async function committed(page,before){
 await expect.poll(async()=>addedMoves(before,await world(page)).length).toBeGreaterThan(0);
 await expect(page.locator('#status')).toHaveText('World saved');
 return world(page);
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
 const b=await page.locator('#world').boundingBox(),dx=-angle*b.width/4;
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
 await press(page,-1,0);
 try{
  // The actual eye yaw is +.35; screen-left must be west AND south.
  await expect.poll(async()=>addedMoves(before,await world(page)).length).toBeGreaterThanOrEqual(4);
 }finally{await page.mouse.up();}
 const after=await committed(page,before),moves=addedMoves(before,after),[x,z]=delta(before,after);
 expect(x).toBeLessThan(0);expect(z).toBeGreaterThan(0);
 expect(moves.every(m=>m[0]==='move'&&m[1]==='p1'&&((m[2]===-1&&m[3]===0)||(m[2]===0&&m[3]===1)))).toBe(true);
 const expected=-moves.length*Math.sin(.35)/(Math.sin(.35)+Math.cos(.35));
 expect(Math.abs(x-expected)).toBeLessThanOrEqual(.500001);
 expect(x+(-z)).toBe(-moves.length);
 await page.waitForTimeout(600);
 expect(addedMoves(before,await world(page))).toEqual(moves);
});
test('JW340 diagonal hold retains both intended axes and releases in the dead zone',async({page})=>{
 await start(page);
 const before=await world(page);
 await press(page,-Math.SQRT1_2,-Math.SQRT1_2);
 try{
  await expect.poll(async()=>addedMoves(before,await world(page)).length).toBeGreaterThanOrEqual(4);
  const b=await page.locator('#joystick').boundingBox();
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2);
  await expect.poll(()=>page.locator('#joystick').evaluate(e=>e.style.getPropertyValue('--jx'))).toBe('0px');
  const after=await committed(page,before),moves=addedMoves(before,after),[x,z]=delta(before,after);
  expect(x).toBeLessThan(0);expect(z).toBeGreaterThan(0);
  expect(Math.abs(-x-z)).toBeLessThanOrEqual(1);
  expect(-x+z).toBe(moves.length);
  expect(moves.every(m=>m[0]==='move'&&m[1]==='p1'&&((m[2]===-1&&m[3]===0)||(m[2]===0&&m[3]===1)))).toBe(true);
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
 await press(page,-1,0);
 try{await expect.poll(async()=>addedMoves(before,await world(page)).length).toBeGreaterThanOrEqual(4);}
 finally{await page.mouse.up();}
 const after=await committed(page,before),[x,z]=delta(before,after);
 expect(x).toBeLessThan(0);expect(z).toBeGreaterThan(0);expect(Math.abs(-x-z)).toBeLessThanOrEqual(1);
});
