const {test,expect}=require('@playwright/test');
test('JW402 streamed GPU terrain submission is pixel and pick equivalent across local edits and chunk transitions',async({page},info)=>{
 test.setTimeout(90000);
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 const evidence=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js');
  const {RenderingResources}=await import('/game/render-resources.js');
  const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const {writeEdit}=await import('/packages/world-kernel/spatial.js');
  const {voxel}=await import('/packages/world-kernel/index.js');
  function make(streamRegionalPacking){
   const canvas=document.createElement('canvas'),owner=new RenderingResources();
   const gpu=createFrontierGPU(canvas,owner,{opaqueMode:'extended-depth-sky',streamRegionalPacking,cacheVerticalGenerations:true});
   if(!gpu)throw Error('WebGL2 unavailable');
   return {canvas,owner,gpu,gl:canvas.getContext('webgl2')};
  }
  const reference=make(false),candidate=make(true),cases=[];let w=createPhysicalWorld(17);
  const spawn=w.entities.p1.position;
  function verify(label,yaw=0,third=false,width=390,height=640){
   for(const r of [reference,candidate]){
    r.gpu.resize(width,height);r.gpu.setThirdPerson(third);r.gpu.render(w,'p1',yaw,.12,w.entities.p1.position);
   }
   const read=r=>{const out=new Uint8Array(width*height*4);r.gl.readPixels(0,0,width,height,r.gl.RGBA,r.gl.UNSIGNED_BYTE,out);return out;};
   const a=read(reference),b=read(candidate);let differing=0;
   for(let i=0;i<a.length;i++)if(a[i]!==b[i])differing++;
   const picks=[[.5,.5],[.3,.7],[.75,.8]].map(([x,y])=>[reference.gpu.pick(width*x,height*y),candidate.gpu.pick(width*x,height*y)]);
   cases.push({label,differing,picksEqual:picks.every(([a,b])=>JSON.stringify(a)===JSON.stringify(b)),reference:reference.gpu.report(),candidate:candidate.gpu.report(),owner:candidate.owner.report()});
  }
  const edit=p=>{w={...w,chunks:writeEdit(w.chunks,p,voxel(w,p)===null?'dirt':null)};};
  try{
   verify('initial');
   edit({x:0,y:spawn.y-1,z:0});verify('near-edit');
   edit({x:80,y:spawn.y,z:80});verify('wide-edit');
   for(const [x,z,y] of [[8,0,spawn.y],[-8,-8,spawn.y+1],[-16,-8,spawn.y],[-8,-8,spawn.y+1]]){
    w={...w,entities:{...w.entities,p1:{...w.entities.p1,position:{x,y,z}}}};verify('chunk-'+x+','+z+','+y,.4,true);
   }
   verify('orientation',1.3,true,640,390);
  }finally{reference.gpu.dispose();candidate.gpu.dispose();}
  return {cases,released:[reference.owner.report(),candidate.owner.report()]};
 });
 await info.attach('JW402 exact GPU equivalence',{body:JSON.stringify(evidence),contentType:'application/json'});
 for(const c of evidence.cases){
  expect(c.differing,c.label).toBe(0);expect(c.picksEqual,c.label).toBe(true);
  expect(c.owner.peakBytes,c.label).toBeLessThanOrEqual(9292800);
  expect(c.candidate.regions.packedBytes,c.label).toBe(0);
  expect(c.candidate.regions.packedBuilds,c.label).toBeGreaterThan(0);
 }
 expect(evidence.cases.at(-1).candidate.regions.avoidedAssemblyBytes).toBeGreaterThan(0);
 for(const r of evidence.released){expect(r.bytes).toBe(0);expect(r.allocations).toBe(0);}
});
