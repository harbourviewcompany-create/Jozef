const {test,expect}=require('@playwright/test');
test('JW328 camera obstruction uses canonical voxels and committed decor while first-person output and picking remain exact',async({page})=>{
 test.setTimeout(90000);
 const url='http://127.0.0.1:8080/jw328-camera.html';
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body></body>'}));await page.goto(url);
 const result=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js'),{RenderingResources}=await import('/game/render-resources.js'),{createPhysicalWorld}=await import('/packages/world-kernel/physical.js'),{createWorld}=await import('/packages/world-kernel/index.js'),{camera}=await import('/packages/presentation/camera.js');
  const raw=createPhysicalWorld(17),p={x:0,y:1,z:0},world={...createWorld(17),clock:raw.clock,entities:{...raw.entities,p1:{...raw.entities.p1,position:p}},edits:{'3,3,0':'stone'}},before=JSON.stringify(world);
  const make=cameraObstruction=>{const canvas=document.createElement('canvas'),owner=new RenderingResources(),gpu=createFrontierGPU(canvas,owner,{cameraObstruction});if(!gpu)throw Error('WebGL2 unavailable');return {canvas,owner,gpu,gl:canvas.getContext('webgl2')};};
  const a=make(true),b=make(false),width=300,height=380,yaw=-.35,pitch=.1,taps=[[150,190],[150,300],[130,350],[180,320]];
  const render=(r,world,third)=>{r.gpu.resize(width,height);r.gpu.setThirdPerson(third);r.gpu.render(world,'p1',yaw,pitch,p);};
  const rgba=r=>{const bytes=new Uint8Array(width*height*4);r.gl.readPixels(0,0,width,height,r.gl.RGBA,r.gl.UNSIGNED_BYTE,bytes);return bytes;};
  const picks=r=>taps.map(([x,y])=>r.gpu.pick(x,y));
  const equal=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
  render(a,world,true);const first=a.gpu.report().cameraOcclusion;const eye=first.last.eye;
  const independent=camera(world,{x:eye.x-.5,y:eye.y-1.62,z:eye.z-.5},yaw+.35,pitch+.18,width,height);
  const actual=picks(a),expected=taps.map(([x,y])=>independent.cast(x,y)),picksMatch=equal(actual,expected);
  render(a,world,true);const cached=a.gpu.report().cameraOcclusion;
  const removed={...world,edits:{'3,3,0':null}};render(a,removed,true);const recovered=a.gpu.report().cameraOcclusion;
  render(a,removed,false);render(b,removed,false);
  const x=rgba(a),y=rgba(b);let differing=0;for(let i=0;i<x.length;i++)if(x[i]!==y[i])differing++;
  const firstPersonPicks=equal(picks(a),picks(b));
  a.gpu.setThirdPerson(true);const transitionStale=a.gpu.pick(150,190)!==undefined;render(a,removed,true);
  a.canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));const lost=a.gpu.isLost(),lostStale=a.gpu.pick(150,190)!==undefined,afterLoss=a.gpu.report().cameraOcclusion;
  a.gpu.dispose();a.gpu.dispose();b.gpu.dispose();
  return {first,cached,recovered,picksMatch,hitCount:actual.filter(Boolean).length,differing,firstPersonPicks,transitionStale,lost,lostStale,afterLoss,unchanged:JSON.stringify(world)===before,released:[a.owner.report(),b.owner.report()]};
 });
 expect(result.first.last.terrainBlocked).toBe(true);expect(result.first.last.fraction).toBeLessThan(1);expect(result.first.last.eye.x).toBeLessThan(2.82);
 expect(result.picksMatch).toBe(true);expect(result.hitCount).toBeGreaterThan(0);
 expect(result.cached.solves).toBe(result.first.solves);expect(result.cached.hits).toBeGreaterThan(result.first.hits);
 expect(result.recovered.solves).toBeGreaterThan(result.cached.solves);expect(result.recovered.last.terrainBlocked).toBe(false);
 expect(result.differing).toBe(0);expect(result.firstPersonPicks).toBe(true);expect(result.transitionStale).toBe(false);
 expect(result.lost).toBe(true);expect(result.lostStale).toBe(false);expect(result.afterLoss.bytes).toBe(0);expect(result.unchanged).toBe(true);
 for(const r of result.released){expect(r.bytes).toBe(0);expect(r.allocations).toBe(0);}
});

test('own figure is not drawn when the retracted camera would sit inside it',async({page})=>{
 const url='http://127.0.0.1:8080/camera-close.html';
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}));await page.goto(url);
 const result=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js'),{createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const base=createPhysicalWorld(17),p={x:0,y:1,z:0},entities={...base.entities,p1:{...base.entities.p1,position:p}};
  // A wall directly behind the player (the camera arm points towards +x).
  const edits={};for(let y=1;y<=4;y++)for(let z=-1;z<=1;z++)edits['1,'+y+','+z]='stone';
  const {chunks,version,generator,...flat}=base,wall={...flat,version:1,entities,edits},clear={...wall,edits:{}};
  const gpu=createFrontierGPU(document.createElement('canvas'),undefined,{});gpu.resize(300,380);
  const frame=(world,swing=0)=>{gpu.render(world,'p1',-.35,0,p,{visual:p,heading:0,facing:1,swing,moving:swing!==0,action:'walk'});const r=gpu.report();return {hidden:r.selfHidden,cut:r.decorCut,fraction:r.cameraOcclusion.last.fraction,uploads:r.figureUploads,figures:r.figureCount};};
  const near=frame(wall),hiddenMotion=frame(wall,.8),far=frame(clear,.8);gpu.dispose();return {near,hiddenMotion,far};
 });
 expect(result.near.fraction).toBeLessThan(.2);expect(result.near.hidden).toBe(true);expect(result.far.hidden).toBe(false);expect(result.far.cut).toBe(0);
 expect(result.hiddenMotion.hidden).toBe(true);expect(result.hiddenMotion.uploads).toBe(result.near.uploads);
 expect(result.far.figures).toBe(result.near.figures+1);expect(result.far.uploads).toBe(result.near.uploads+1);
});
