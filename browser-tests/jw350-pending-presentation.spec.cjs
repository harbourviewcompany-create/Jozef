const {test,expect}=require('@playwright/test');
async function persisted(page){
 return page.evaluate(()=>new Promise((resolve,reject)=>{
  const request=indexedDB.open('jozef-reborn',1);
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{
   const db=request.result,tx=db.transaction('worlds','readonly'),r=tx.objectStore('worlds').get('jozef-reborn-world-v2');
   r.onerror=()=>reject(r.error);r.onsuccess=()=>resolve(JSON.parse(r.result));tx.oncomplete=()=>db.close();
  };
 }));
}
test('JW350 held durable admission never rolls back a settled actor or displays the uncommitted climb',async({page})=>{
 test.setTimeout(45000);
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>{
  const proto=WebGL2RenderingContext.prototype,locations=new WeakSet();
  const get=proto.getUniformLocation,write=proto.uniform3f;
  const evidence=window.__jw350={eye:null,trace:[],record:false,held:0,release:null};
  proto.getUniformLocation=function(program,name){
   const location=get.call(this,program,name);if(location&&name==='eye')locations.add(location);return location;
  };
  proto.uniform3f=function(location,x,y,z){
   const result=write.call(this,location,x,y,z);
   if(location&&locations.has(location)){
    evidence.eye={x,y,z};if(evidence.record)evidence.trace.push({x,y,z});
   }
   return result;
  };
 });
 await page.goto('http://127.0.0.1:8080/?frontier=1');
 await expect(page.locator('#inventory')).toContainText('Earth 0');
 await expect(page.locator('#frontier')).toBeVisible();
 await page.locator('#frontier-view').click();
 await expect(page.locator('#frontier')).toHaveAttribute('data-submitted-projection',/^first:/);
 const pos=()=>page.evaluate(()=>window.__jw350.eye);
 const isEye=(p,y,z)=>!!p&&Math.abs(p.y-y)<.005&&Math.abs(p.z-z)<.005&&Math.abs(p.x-.5)<.005;
 const settle=async(y,z)=>expect.poll(async()=>isEye(await pos(),y,z),{timeout:5000}).toBe(true);
 const world=page.locator('#world');
 await settle(1.62,.5);
 await page.keyboard.press('ArrowDown');
 await expect(world).toHaveAttribute('data-committed-revision','1');
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 await settle(2.62,1.5);
 await page.keyboard.press('ArrowUp');
 await expect(world).toHaveAttribute('data-committed-revision','2');
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 await settle(1.62,.5);
 const before=await persisted(page);
 expect(before.entities.p1.position).toEqual({x:0,y:1,z:0});
 await page.evaluate(()=>{
  const s=window.__jw350,proto=SubtleCrypto.prototype,original=proto.digest;
  s.record=true;s.trace=[{...s.eye}];
  let held=false;
  const gate=new Promise(resolve=>{s.release=()=>{proto.digest=original;resolve();};});
  proto.digest=async function(...args){
   if(!held){held=true;s.held++;await gate;}
   return original.apply(this,args);
  };
 });
 try{
  await page.keyboard.press('ArrowDown');
  await expect.poll(()=>page.evaluate(()=>window.__jw350.held)).toBe(1);
  await page.waitForTimeout(350);
  await expect(world).toHaveAttribute('data-committed-revision','2');
  const trace=await page.evaluate(()=>window.__jw350.trace);
  expect(trace.length).toBeGreaterThanOrEqual(1);
  expect(trace.every(p=>isEye(p,1.62,.5))).toBe(true);
  expect(await persisted(page)).toEqual(before);
 }finally{
  await page.evaluate(()=>{const s=window.__jw350;s.record=false;s.release?.();});
 }
 await expect(world).toHaveAttribute('data-committed-revision','3');
 await settle(2.62,1.5);
 const after=await persisted(page);
 expect(after.revision).toBe(before.revision+1);
 expect(after.entities.p1.position).toEqual({x:0,y:1,z:1});
 expect(Object.keys(after.receipts).filter(id=>!Object.hasOwn(before.receipts,id))).toHaveLength(1);
});
