const {test,expect}=require('@playwright/test'),fs=require('node:fs/promises');
test('JW347 exact adjacent height generations preserve pixels, picking, edited terrain and budget fallback',async({page},info)=>{
 test.setTimeout(120000);
 await page.goto('http://127.0.0.1:8080/');
 const result=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js');
  const {RenderingResources}=await import('/game/render-resources.js');
  const {createPhysicalWorld,move,stepPhysical}=await import('/packages/world-kernel/physical.js');
  const {writeEdit}=await import('/packages/world-kernel/spatial.js');
  const {voxel}=await import('/packages/world-kernel/index.js');
  const make=cacheVerticalGenerations=>{
   const canvas=document.createElement('canvas'),owner=new RenderingResources();
   const gpu=createFrontierGPU(canvas,owner,{opaqueMode:'extended-depth-sky',omitProvedColorClear:true,cacheDrawUniforms:true,staticOcclusion:true,cacheVerticalGenerations});
   if(!gpu)throw Error('WebGL2 unavailable');
   return {canvas,owner,gpu,gl:canvas.getContext('webgl2')};
  };
  const reference=make(false),candidate=make(true),cases=[];
  let w=createPhysicalWorld(17),sequence=0;
  const lateral=dz=>{
   w=move(w,{id:'jw347-'+sequence++,actor:'p1',revision:w.revision,type:'move',dx:0,dz});
   for(let i=0;i<6;i++)w=stepPhysical(w);
  };
  const edit=q=>{w={...w,chunks:writeEdit(w.chunks,q,voxel(w,q)===null?'dirt':null)};};
  const read=r=>{const b=new Uint8Array(r.canvas.width*r.canvas.height*4);r.gl.readPixels(0,0,r.canvas.width,r.canvas.height,r.gl.RGBA,r.gl.UNSIGNED_BYTE,b);return b;};
  function verify(label,width=390,height=720,yaw=0,pitch=.1,third=false){
   const p=w.entities.p1.position;
   for(const r of [reference,candidate]){
    r.gpu.resize(width,height);r.gpu.setThirdPerson(third);
    r.gpu.render(w,'p1',yaw,pitch,p);
   }
   const a=read(reference),b=read(candidate);let differing=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])differing++;
   const picks=[[.25,.65],[.5,.5],[.75,.8]].map(([x,y])=>[reference.gpu.pick(width*x,height*y),candidate.gpu.pick(width*x,height*y)]);
   const rr=reference.gpu.report(),cr=candidate.gpu.report();
   cases.push({label,position:p,differing,picksEqual:picks.every(([x,y])=>JSON.stringify(x)===JSON.stringify(y)),picks,reference:rr,candidate:cr,ownership:candidate.owner.report()});
  }
  try{
   verify('initial');
   // Use the actual repeated canonical one-block rise from the failed 120
   // joystick action run, including collision and gravity. No artificial pose.
   for(let i=0;i<12;i++){lateral(i%2?-1:1);verify('rise-return-'+i);}
   const repeated=cases.at(-1);
   // Terrain edits must invalidate both generations when relevant, including
   // the old cached elevation. Unmodified coordinates are not a sufficient key.
   const p=w.entities.p1.position;edit({x:p.x-1,y:p.y,z:p.z});verify('near-edit');
   lateral(1);verify('edited-rise');
   lateral(-1);verify('edited-return');
   edit({x:80,y:3,z:80});verify('wide-edit');
   lateral(1);verify('wide-edited-rise',390,720,.3,.15,true);
   lateral(-1);verify('wide-edited-return',390,720,.3,.15,true);
   verify('rotated',720,390,1.2,-.1,true);
   const rotated=cases.at(-1);
   // Inject an optional second-generation resource admission failure. The
   // original single-generation path must remain exact and operational.
   const reserve=candidate.owner.reserve.bind(candidate.owner);let forced=false;
   candidate.owner.reserve=(bytes,label)=>{
    if(!forced&&label==='GPU vertex/index buffers'){forced=true;throw Error('Rendering resource budget exceeded: injected second-generation admission');}
    return reserve(bytes,label);
   };
   try{lateral(1);verify('capacity-fallback',720,390,1.2,-.1,true);}
   finally{candidate.owner.reserve=reserve;}
   const fallback=cases.at(-1);
   lateral(-1);verify('post-fallback',720,390,1.2,-.1,true);
   // On disposal both active and inactive buffers and camera bounds retire.
   reference.gpu.dispose();candidate.gpu.dispose();
   return {cases,repeated,rotated,fallback,forced,released:[reference.owner.report(),candidate.owner.report()]};
  }finally{reference.gpu.dispose();candidate.gpu.dispose();}
 });
 const path=info.outputPath('vertical-generation.json');await fs.writeFile(path,JSON.stringify(result,null,2));await info.attach('vertical generation',{path,contentType:'application/json'});
 for(const c of result.cases){
  expect(c.differing,c.label).toBe(0);expect(c.picksEqual,c.label).toBe(true);
  expect(c.ownership.peakBytes,c.label).toBeLessThanOrEqual(9292800);
  expect(c.candidate.verticalGenerations.retained,c.label).toBeLessThanOrEqual(1);
 }
 expect(result.repeated.reference.terrainRebuilds).toBe(13);
 expect(result.repeated.candidate.terrainRebuilds).toBe(2);
 expect(result.repeated.candidate.decorRebuilds).toBe(2);
 expect(result.repeated.candidate.verticalGenerations.hits).toBe(11);
 expect(result.rotated.candidate.verticalGenerations.retained).toBe(0);
 expect(result.forced).toBe(true);expect(result.fallback.candidate.verticalGenerations.rejected).toBeGreaterThan(0);
 expect(result.fallback.candidate.verticalGenerations.retained).toBe(0);
 for(const r of result.released){expect(r.bytes).toBe(0);expect(r.allocations).toBe(0);}
});
