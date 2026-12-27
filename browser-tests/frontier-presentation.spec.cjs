const {test,expect}=require('@playwright/test');const fs=require('node:fs/promises');
// Compare actual production renderer presentation paths in isolation. These
// controlled alternatives are not automatically enabled in gameplay and do
// not replace the unmodified sustained frame-interval acceptance test.
test('JW321 compare direct canvas and bounded frame handoff presentation',async({page},info)=>{
 test.setTimeout(120000);
 const url='http://127.0.0.1:8080/jw321-presentation.html';
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;background:#172e39"></body>'}));await page.goto(url);
 const result=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js'),{RenderingResources}=await import('/game/render-resources.js'),{createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const width=390,height=664,w=createPhysicalWorld(17),before=JSON.stringify(w),p=w.entities.p1.position;
  const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const summary=values=>{const a=[...values].sort((a,b)=>a-b),q=n=>a[Math.ceil(a.length*n)-1]??null;return {samples:a.length,p50:q(.5),p95:q(.95),p99:q(.99),peak:a.at(-1)??null};};
  const owner=new RenderingResources(),source=document.createElement('canvas'),gpu=createFrontierGPU(source,owner);if(!gpu)throw Error('WebGL2 unavailable');gpu.resize(width,height);
  const gl=source.getContext('webgl2'),draw=()=>gpu.render(w,'p1',0,.1,p);
  const newCanvas=()=>{const c=document.createElement('canvas');c.width=width;c.height=height;c.style.cssText=`display:block;width:${width}px;height:${height}px`;return c;};source.style.cssText=`display:block;width:${width}px;height:${height}px`;
  const pixelsGL=g=>{const data=new Uint8Array(width*height*4),flipped=new Uint8Array(data.length),stride=width*4;g.readPixels(0,0,width,height,g.RGBA,g.UNSIGNED_BYTE,data);for(let row=0;row<height;row++)flipped.set(data.subarray(row*stride,(row+1)*stride),(height-row-1)*stride);return flipped;};
  const pixelsCanvas=c=>{const scratch=newCanvas(),ctx=scratch.getContext('2d',{alpha:false,willReadFrequently:true});ctx.drawImage(c,0,0);const d=ctx.getImageData(0,0,width,height).data;scratch.width=0;scratch.height=0;return d;};
  const compare=(a,b)=>{let differences=0,maxDelta=0;for(let i=0;i<a.length;i++){if(a[i]!==b[i])differences++;maxDelta=Math.max(maxDelta,Math.abs(a[i]-b[i]));}return {differences,maxDelta};};
  draw();const expected=pixelsGL(gl);const routes={direct:{canvas:source,draw,gl,extraDisplayBytes:0,release:()=>{}},copy2d:null,bitmap:null,offscreen:null};const unavailable={};
  let copy=newCanvas(),ctx=copy.getContext('2d',{alpha:false});if(ctx)routes.copy2d={canvas:copy,draw:()=>{draw();ctx.drawImage(source,0,0);},gl,extraDisplayBytes:width*height*4,release:()=>{copy.width=0;copy.height=0;}};else unavailable.copy2d='Canvas 2D unavailable';
  let bitmapCanvas=newCanvas(),bitmapContext=bitmapCanvas.getContext('bitmaprenderer');
  if(bitmapContext&&typeof createImageBitmap==='function')routes.bitmap={canvas:bitmapCanvas,draw:async()=>{draw();const frame=await createImageBitmap(source);try{bitmapContext.transferFromImageBitmap(frame);}finally{frame.close();}},gl,extraDisplayBytes:width*height*4,temporaryBitmapBytes:width*height*4,release:()=>{bitmapCanvas.width=0;bitmapCanvas.height=0;}};else unavailable.bitmap='ImageBitmap / bitmaprenderer unavailable';
  let offOwner,offGPU,off;
  try{
   if(typeof OffscreenCanvas!=='function')throw Error('OffscreenCanvas unavailable');
   off=new OffscreenCanvas(width,height);Object.defineProperty(off,'dataset',{value:{}});offOwner=new RenderingResources();offGPU=createFrontierGPU(off,offOwner);if(!offGPU)throw Error('Offscreen WebGL2 unavailable');offGPU.resize(width,height);
   const output=newCanvas(),transfer=output.getContext('bitmaprenderer');if(!transfer)throw Error('Offscreen bitmaprenderer unavailable');const offGL=off.getContext('webgl2');
   routes.offscreen={canvas:output,draw:()=>{offGPU.render(w,'p1',0,.1,p);const frame=off.transferToImageBitmap();try{transfer.transferFromImageBitmap(frame);}finally{frame.close();}},gl:offGL,extraDisplayBytes:width*height*4,temporaryBitmapBytes:width*height*4,release:()=>{output.width=0;output.height=0;offGPU.dispose();}};
  }catch(error){unavailable.offscreen=String(error);offGPU?.dispose();}
  const metrics={};
  // Verify candidate visual output once before timing; an inexact or unavailable
  // diagnostic path must be rejected, not substituted for the production route.
  for(const [key,route] of Object.entries(routes))if(route){
   try{await route.draw();const actual=key==='direct'?pixelsGL(gl):pixelsCanvas(route.canvas);metrics[key]={pixels:compare(expected,actual),interval:[],submission:[],extraDisplayBytes:route.extraDisplayBytes,temporaryBitmapBytes:route.temporaryBitmapBytes??0};}
   catch(error){unavailable[key]=String(error);route.release();routes[key]=null;}
  }
  const active=Object.keys(metrics).filter(k=>metrics[k].pixels.differences===0);
  for(const name of [...active,...active.slice().reverse()]){
   const route=routes[name],m=metrics[name];document.body.replaceChildren(route.canvas);let previous;
   for(let i=0;i<25;i++){const now=await raf();if(previous!==undefined)m.interval.push(now-previous);previous=now;const t=performance.now();await route.draw();m.submission.push(performance.now()-t);}route.gl.finish();
  }
  const reports=Object.fromEntries(Object.entries(metrics).map(([k,m])=>[k,{...m,interval:summary(m.interval),submission:summary(m.submission)}]));
  const resources=owner.report(),offscreenResources=offOwner?.report();document.body.replaceChildren();for(const route of Object.values(routes))route?.release();gpu.dispose();source.width=0;source.height=0;
  return {reports,unavailable,resources,offscreenResources,released:owner.report(),offscreenReleased:offOwner?.report(),unchanged:JSON.stringify(w)===before,
   limitations:['software or hosted browser, not native iPhone','visible output readback verifies RGBA equivalence, not display color calibration','awaited handoff submission includes optional asynchronous bitmap creation; no direct compositor timing','extra display and temporary bitmap byte estimates are separate from the original owned rendering budget']};
 });
 const path=info.outputPath('frontier-presentation.json');await fs.writeFile(path,JSON.stringify(result,null,2));await info.attach('frontier-presentation',{path,contentType:'application/json'});
 expect(result.unchanged).toBe(true);expect(result.reports.direct.pixels.differences).toBe(0);expect(result.reports.direct.interval.samples).toBe(48);expect(result.released.bytes).toBe(0);if(result.offscreenReleased)expect(result.offscreenReleased.bytes).toBe(0);
 for(const route of Object.values(result.reports))if(route.pixels.differences===0)expect(route.interval.samples).toBe(48);
});
