const {test,expect}=require('@playwright/test');

test('JW170 cached surfaces retain pixels and pick geometry across terrain edits and resize',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await expect(page.locator('#inventory')).toContainText('Earth');
 const result=await page.evaluate(async()=>{
  const {createWorldRenderer}=await import('/game/render.js');
  const {explorer}=await import('/game/explore.js');
  const {Runtime}=await import('/packages/runtime/index.js');
  const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const {site}=await import('/packages/world-kernel/founding.js');
  const {gait}=await import('/game/motion.js');
  const rt=new Runtime(createPhysicalWorld(17));rt.start();
  const canvas=document.createElement('canvas');canvas.width=390;canvas.height=844;
  const ctx=canvas.getContext('2d');
  const renderer=createWorldRenderer(),eyes=explorer();
  const makeFrame=(view,walking=false)=>{
   const w=rt.presentationSnapshot(),p=w.entities.p1.position,target=site(w.seed);
   return {w,actor:'p1',reduced:true,peerPosition:undefined,localPose:gait().sample(p,0,true),
    otherPose:gait().sample(w.entities.p2.position,0,true),hud:{target,stage:'site',lit:false,progress:0,feast:false,market:undefined,field:undefined,dx:target.x-p.x,dz:target.z-p.z},walking,eyes,view,yaw:0,pitch:.1};
  };
  const verify=(view,walking=false)=>{
   const frame=makeFrame(view,walking);
   const actual=renderer.render(ctx,frame),before=renderer.resourceUsage();
   const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
   const again=renderer.render(ctx,frame),after=renderer.resourceUsage();
   const cached=ctx.getImageData(0,0,canvas.width,canvas.height).data;
   // Reconstruct independent surfaces and a distinct first-person ray cache.
   const fresh=createWorldRenderer(),freshEyes=explorer();
   const other=fresh.render(ctx,{...frame,eyes:freshEyes});
   const reference=ctx.getImageData(0,0,canvas.width,canvas.height).data;
   fresh.dispose();freshEyes.dispose();
   return {view,walking,unchanged:before.terrain.rebuilds===after.terrain.rebuilds,
    backgroundUnchanged:before.background.rebuilds===after.background.rebuilds,
    pixelsEqual:pixels.every((v,i)=>v===cached[i]&&v===reference[i]),
    geometryEqual:JSON.stringify(actual)===JSON.stringify(again)&&JSON.stringify(actual)===JSON.stringify(other)};
  };
  const cases=[verify('classic')];
  const before=renderer.resourceUsage();
  const p=rt.presentationSnapshot().entities.p1.position;
  rt.dispatch({id:'render-mine',actor:'p1',revision:rt.revision,type:'mine',position:{...p,y:p.y-1}});
  cases.push(verify('classic'));
  const edited=renderer.resourceUsage();
  cases.push(verify('valley'),verify('classic',true));
  const rays=eyes.resourceUsage().rebuilds;
  renderer.render(ctx,makeFrame('classic',true));
  const repeatedRays=eyes.resourceUsage().rebuilds;
  canvas.width=844;canvas.height=390;cases.push(verify('valley'),verify('classic',true));
  renderer.dispose();renderer.dispose();eyes.dispose();eyes.dispose();
  const disposed=renderer.resourceUsage(),raster=eyes.resourceUsage();
  let rejected=false;try{renderer.render(ctx,makeFrame('classic'));}catch{rejected=true;}
  return {cases,rays,repeatedRays,editInvalidated:edited.terrain.rebuilds>before.terrain.rebuilds,backgroundReused:edited.background.rebuilds===before.background.rebuilds,
   artBytes:before.art.bytes,artDisposed:disposed.art.disposed,
   released:disposed.background.bytes+disposed.terrain.bytes+disposed.art.bytes+raster.bytes===0,rejected};
 });
 expect(result.cases).toHaveLength(6);
 for(const c of result.cases){
  expect(c.unchanged,JSON.stringify(c)).toBe(true);
  expect(c.backgroundUnchanged,JSON.stringify(c)).toBe(true);
  expect(c.pixelsEqual,JSON.stringify(c)).toBe(true);
  expect(c.geometryEqual,JSON.stringify(c)).toBe(true);
 }
 expect(result.editInvalidated).toBe(true);
 expect(result.backgroundReused).toBe(true);
 expect(result.repeatedRays).toBe(result.rays);
 expect(result.artBytes).toBe(128*168*4);
 expect(result.artDisposed).toBe(true);
 expect(result.released).toBe(true);
 expect(result.rejected).toBe(true);
});
