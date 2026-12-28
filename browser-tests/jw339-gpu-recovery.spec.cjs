const {test,expect}=require('@playwright/test');
test('JW339 proved clear and cached draw state recover exact pixels after interrupted submission',async({page})=>{
 test.setTimeout(60000);await page.goto('http://127.0.0.1:8080/');
 const result=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js'),{RenderingResources}=await import('/game/render-resources.js'),{createPhysicalWorld}=await import('/packages/world-kernel/physical.js'),{weather}=await import('/game/weather.js'),{writeEdit}=await import('/packages/world-kernel/spatial.js');
  let seed=1;while(weather(seed,0).rain<.4)seed++;
  const w=createPhysicalWorld(seed),p=w.entities.p1.position,edit={...w,chunks:writeEdit(w.chunks,{x:p.x-1,y:p.y,z:p.z},'stone')};
  const make=opt=>{const canvas=document.createElement('canvas'),owner=new RenderingResources(),gpu=createFrontierGPU(canvas,owner,{opaqueMode:'extended-depth-sky',...opt});if(!gpu)throw Error('GPU unavailable');return {canvas,owner,gpu,gl:canvas.getContext('webgl2')};};
  const ref=make({}),alt=make({omitProvedColorClear:true,cacheDrawUniforms:true}),cases=[];
  const read=r=>{const a=new Uint8Array(r.canvas.width*r.canvas.height*4);r.gl.readPixels(0,0,r.canvas.width,r.canvas.height,r.gl.RGBA,r.gl.UNSIGNED_BYTE,a);return a;};
  function draw(r,world,width,height,yaw,pitch,third,reduced){r.gpu.resize(width,height);r.gpu.setThirdPerson(third);r.gpu.render(world,'p1',yaw,pitch,p,undefined,undefined,reduced);}
  function check(label,world,width,height,yaw,pitch,third,reduced){
   draw(ref,world,width,height,yaw,pitch,third,reduced);draw(alt,world,width,height,yaw,pitch,third,reduced);
   const a=read(ref),b=read(alt);let diff=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])diff++;
   const ra=ref.gpu.report(),rb=alt.gpu.report(),picks=[.2,.5,.8].every(x=>JSON.stringify(ref.gpu.pick(width*x,height*.6))===JSON.stringify(alt.gpu.pick(width*x,height*.6)));
   cases.push({label,diff,picks,bytesEqual:ra.bytes===rb.bytes,submittedEqual:ra.submitted===rb.submitted,rain:rb.rainCount,clearOmissions:rb.provedColorClearOmissions});
  }
  try{
   check('wet',w,390,664,0,.1,true,false);
   check('reduced orientation',w,664,390,1.7,-.3,false,true);
   check('edited',edit,390,664,2.1,.5,true,false);
   const saved=alt.gl.drawElements;let interrupted=false;
   alt.gl.drawElements=function(...args){throw Error('injected indexed draw interruption');};
   try{draw(alt,{...edit,clock:1},390,664,2.4,.55,true,false);}catch(e){interrupted=String(e).includes('injected indexed draw interruption');}
   finally{alt.gl.drawElements=saved;}
   const stale=alt.gpu.pick(195,332)!==undefined;
   check('recovered',{...edit,clock:1},390,664,2.4,.55,true,false);
   const reference=ref.gpu.report(),candidate=alt.gpu.report();ref.gpu.dispose();alt.gpu.dispose();
   return {cases,interrupted,stale,reference,candidate,released:[ref.owner.report(),alt.owner.report()]};
  }finally{ref.gpu.dispose();alt.gpu.dispose();}
 });
 expect(result.interrupted).toBe(true);expect(result.stale).toBe(false);expect(result.cases[0].rain).toBeGreaterThan(0);
 for(const c of result.cases){expect(c.diff,c.label).toBe(0);expect(c.picks,c.label).toBe(true);expect(c.bytesEqual,c.label).toBe(true);expect(c.submittedEqual,c.label).toBe(true);}
 expect(result.candidate.drawUniformWrites).toBeLessThan(result.reference.drawUniformWrites);
 for(const a of result.released){expect(a.bytes).toBe(0);expect(a.allocations).toBe(0);}
});
