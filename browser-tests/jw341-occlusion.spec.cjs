const {test,expect}=require('@playwright/test'),fs=require('node:fs/promises');
test('JW341 conservative static occlusion is exact, bounded and invalidated by every depth generation',async({page},info)=>{
 test.setTimeout(120000);await page.goto('http://127.0.0.1:8080/');
 const result=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js'),{RenderingResources}=await import('/game/render-resources.js'),{createPhysicalWorld}=await import('/packages/world-kernel/physical.js'),{writeEdit}=await import('/packages/world-kernel/spatial.js');
  const w=createPhysicalWorld(17),p=w.entities.p1.position,edited={...w,chunks:writeEdit(w.chunks,{x:p.x-1,y:p.y,z:p.z},'stone')};
  const make=opt=>{const c=document.createElement('canvas'),owner=new RenderingResources(),gpu=createFrontierGPU(c,owner,{opaqueMode:'extended-depth-sky',omitProvedColorClear:true,cacheDrawUniforms:true,...opt});if(!gpu)throw Error('no WebGL2');return {c,owner,gpu,gl:c.getContext('webgl2')};};
  const ref=make({}),alt=make({staticOcclusion:true}),cases=[],queryTypes={};
  const native=alt.gl.getQueryParameter.bind(alt.gl);alt.gl.getQueryParameter=(q,p)=>{const value=native(q,p);if(p===alt.gl.QUERY_RESULT){const key=typeof value+':'+String(value);queryTypes[key]=(queryTypes[key]||0)+1;}return value;};
  const read=r=>{const b=new Uint8Array(r.c.width*r.c.height*4);r.gl.readPixels(0,0,r.c.width,r.c.height,r.gl.RGBA,r.gl.UNSIGNED_BYTE,b);return b;};
  const raf=()=>new Promise(requestAnimationFrame);
  function render(r,world,width,height,yaw,pitch,third,reduced){r.gpu.resize(width,height);r.gpu.setThirdPerson(third);r.gpu.render(world,'p1',yaw,pitch,p,undefined,undefined,reduced);}
  function verify(world,width,height,yaw,pitch,third,reduced){
   render(ref,world,width,height,yaw,pitch,third,reduced);render(alt,world,width,height,yaw,pitch,third,reduced);
   const a=read(ref),b=read(alt);let differing=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])differing++;
   const rr=ref.gpu.report(),ar=alt.gpu.report();
   return {differing,referenceSubmitted:rr.submitted,submitted:ar.submitted,occlusion:ar.staticOcclusion,bytes:alt.owner.report().bytes,peak:alt.owner.report().peakBytes};
  }
  try{
   for(const [name,world,width,height,yaw,pitch,third,reduced] of [['spawn',w,390,664,0,.1,true,false],['turned',w,390,664,1.9,-.25,false,false],['edited-landscape',edited,664,390,4.4,.28,true,true]]){
    const samples=[];
    // Every sampled frame is compared. Clock changes force genuine lighting
    // and rain rendering while static geometry/depth may be reused.
    for(let i=0;i<23;i++){
     samples.push(verify({...world,clock:i*17},width,height,yaw,pitch,third,reduced));await raf();
    }
    const picks=[.25,.5,.75].every(x=>JSON.stringify(ref.gpu.pick(width*x,height*.6))===JSON.stringify(alt.gpu.pick(width*x,height*.6)));
    cases.push({name,samples,picks});
   }
   const a=alt.gl.drawElements;let interrupted=false;alt.gl.drawElements=()=>{throw Error('injected static submission fault');};
   try{render(alt,edited,664,390,4.4,.28,true,true);}catch(e){interrupted=String(e).includes('injected static submission fault');}
   finally{alt.gl.drawElements=a;}
   const stale=alt.gpu.pick(332,195)!==undefined,afterError=alt.gpu.report().staticOcclusion;
   const recovered=verify(edited,664,390,4.4,.28,true,true);
   ref.gpu.dispose();alt.gpu.dispose();
   return {cases,queryTypes,interrupted,stale,afterError,recovered,released:[ref.owner.report(),alt.owner.report()]};
  }finally{ref.gpu.dispose();alt.gpu.dispose();}
 });
 const path=info.outputPath('static-occlusion.json');await fs.writeFile(path,JSON.stringify(result,null,2));await info.attach('static-occlusion',{path,contentType:'application/json'});
 for(const c of result.cases){
  expect(c.samples[0].occlusion.omitted,c.name).toBe(0);expect(c.picks,c.name).toBe(true);
  for(const s of c.samples){expect(s.differing,c.name).toBe(0);expect(s.occlusion.pending).toBeLessThanOrEqual(4);expect(s.occlusion.segments).toBeLessThanOrEqual(128);expect(s.peak).toBeLessThanOrEqual(9292800);expect(s.submitted).toBeLessThanOrEqual(s.referenceSubmitted);}
 }
 expect(result.cases[0].samples.some(s=>s.occlusion.omitted>0&&s.submitted<s.referenceSubmitted)).toBe(true);
 expect(result.interrupted).toBe(true);expect(result.stale).toBe(false);expect(result.afterError.pending).toBe(0);
 expect(result.recovered.differing).toBe(0);expect(result.recovered.occlusion.omitted).toBe(0);
 for(const r of result.released){expect(r.bytes).toBe(0);expect(r.allocations).toBe(0);}
});
