const {test,expect}=require('@playwright/test');
test('JW402-B real module worker prepares the next canonical region and GPU consumes it without changing pixels or picks',async({page},info)=>{
 test.setTimeout(90000);
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 const result=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js');
  const {RenderingResources}=await import('/game/render-resources.js');
  const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const {writeEdit}=await import('/packages/world-kernel/spatial.js');
  const {voxel}=await import('/packages/world-kernel/index.js');
  const make=prewarmRegions=>{
   const canvas=document.createElement('canvas'),owner=new RenderingResources(),gpu=createFrontierGPU(canvas,owner,{streamRegionalPacking:true,prewarmRegions,opaqueMode:'extended-depth-sky'});
   if(!gpu)throw Error('No WebGL2');
   gpu.resize(390,560);gpu.setThirdPerson(false);
   return {canvas,owner,gpu,gl:canvas.getContext('webgl2')};
  };
  const base=make(false),next=make(true),cases=[];let w=createPhysicalWorld(17);const spawn=w.entities.p1.position;
  function position(x){w={...w,entities:{...w.entities,p1:{...w.entities.p1,position:{...spawn,x}}}};}
  function draw(r){r.gpu.render(w,'p1',0,.12,w.entities.p1.position);}
  function verify(label){
   draw(base);draw(next);
   const read=r=>{const out=new Uint8Array(390*560*4);r.gl.readPixels(0,0,390,560,r.gl.RGBA,r.gl.UNSIGNED_BYTE,out);return out;};
   const a=read(base),b=read(next);let differing=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])differing++;
   const picks=[[195,330],[110,410],[280,400]].map(([x,y])=>[base.gpu.pick(x,y),next.gpu.pick(x,y)]);
   cases.push({label,differing,picksEqual:picks.every(([a,b])=>JSON.stringify(a)===JSON.stringify(b)),worker:next.gpu.report().regions.prefetch,owner:next.owner.report()});
  }
  async function warm(){
   for(let i=0;i<60;i++){
    const status=next.gpu.report().regions.prefetch;
    if(status.ready>0)return status;
    if(status.failure)throw Error(status.failure);
    if(!status.pending)draw(next);
    await new Promise(resolve=>setTimeout(resolve,25));
   }
   throw Error('Worker did not prepare a region');
  }
  try{
   verify('initial');position(1);draw(next);const prepared=await warm();
   position(8);verify('crossing');
   const consumed=next.gpu.report().regions.prefetch;
   // The next lookahead can become stale while editing. Never draw its old
   // mesh; exact synchronous fallback remains valid.
   await warm();
   const q={x:-9,y:spawn.y-1,z:-24};w={...w,chunks:writeEdit(w.chunks,q,voxel(w,q)===null?'dirt':null)};
   position(16);verify('edited-crossing');
   return {cases,prepared,consumed,released:(()=>{base.gpu.dispose();next.gpu.dispose();return [base.owner.report(),next.owner.report()];})()};
  }finally{base.gpu.dispose();next.gpu.dispose();}
 });
 await info.attach('JW402-B worker transfer and equivalence',{body:JSON.stringify(result),contentType:'application/json'});
 expect(result.prepared.completed).toBeGreaterThan(0);
 expect(result.consumed.hits).toBeGreaterThan(0);
 for(const c of result.cases){
  expect(c.differing,c.label).toBe(0);expect(c.picksEqual,c.label).toBe(true);
  expect(c.owner.peakBytes,c.label).toBeLessThanOrEqual(9292800);
  expect(c.worker.ready,c.label).toBeLessThanOrEqual(4);
 }
 for(const r of result.released){expect(r.bytes).toBe(0);expect(r.allocations).toBe(0);}
});
