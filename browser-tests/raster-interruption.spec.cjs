const {test,expect}=require('@playwright/test');
test('JW337 pending raster cannot admit stale terrain commands across resize, exit and suspension',async({page})=>{
 await page.addInitScript(()=>{
  const Native=window.Worker,gate={hold:true,posted:0,terminated:0,queue:[]};
  window.__rasterGate=gate;
  window.Worker=class extends Native{
   postMessage(data,...rest){
    if(data&&data.view&&data.terrain){gate.posted++;if(gate.hold){gate.queue.push({worker:this,send:()=>super.postMessage(data,...rest)});return;}}
    return super.postMessage(data,...rest);
   }
   terminate(){gate.terminated++;gate.queue=gate.queue.filter(q=>q.worker!==this);return super.terminate();}
  };
  gate.release=()=>{gate.hold=false;const pending=gate.queue.splice(0);for(const q of pending)q.send();};
 });
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8080/');
 const canvas=page.locator('#world');await expect(page.locator('#inventory')).toContainText('Earth 0');
 await page.locator('#explore').click();await expect(canvas).toHaveAttribute('aria-busy','true');
 await expect.poll(()=>page.evaluate(()=>window.__rasterGate.posted)).toBeGreaterThan(0);
 const before=await canvas.getAttribute('data-accepted-command');
 const b=await canvas.boundingBox();await canvas.click({position:{x:b.width*.5,y:b.height*.78}});expect(await canvas.getAttribute('data-accepted-command')).toBe(before);
 await page.setViewportSize({width:844,height:390});
 await page.locator('#view').click();await expect(canvas).toHaveAttribute('aria-label','Classic world view');
 await page.evaluate(()=>window.__rasterGate.release());
 await expect.poll(()=>page.evaluate(()=>window.__rasterGate.terminated)).toBeGreaterThan(0);
 await expect(canvas).toHaveAttribute('aria-label','Classic world view');expect(await canvas.getAttribute('data-accepted-command')).toBe(before);
 await page.locator('#explore').click();await expect(canvas).toHaveAttribute('aria-label','First-person world');await expect(canvas).toHaveAttribute('aria-busy','false');
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});
 await expect(canvas).toHaveAttribute('data-presentation-state','suspended');await expect(canvas).toHaveAttribute('data-suspended-render-bytes','0');
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'));});
 await expect(canvas).toHaveAttribute('aria-label','First-person world');await expect(canvas).toHaveAttribute('aria-busy','false');
 expect(await canvas.getAttribute('data-accepted-command')).toBe(before);expect(errors).toEqual([]);
});

test('JW337 publication owns transferred bytes and only announces real accessibility transitions',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?profile=1');
 const canvas=page.locator('#world');
 await page.locator('#explore').click();
 await expect(canvas).toHaveAttribute('aria-label','First-person world');
 await expect(canvas).toHaveAttribute('aria-busy','false');
 const proof=await page.evaluate(async()=>{
  const {adoptRasterFrame}=await import('/game/raster-publication.js');
  const old=new ImageData(new Uint8ClampedArray([11,12,13,255,21,22,23,0,31,32,33,255]),3,1);
  const color=new Uint8ClampedArray([1,2,3,255,0,0,0,0,4,5,6,128]);
  const result={id:1,pixels:color,depths:new Float32Array([1,2,3]),opaque:0,computeMs:1};
  const replacement=adoptRasterFrame(old,result,3,1);
  const element=document.querySelector('#world'),records=[];
  const observer=new MutationObserver(entries=>records.push(...entries.map(r=>[r.attributeName,r.oldValue])));
  observer.observe(element,{attributes:true,attributeOldValue:true,attributeFilter:['aria-label','aria-busy']});
  const count=()=>JSON.parse(document.querySelector('#profile').textContent).walking.count;
  const before=count(),deadline=performance.now()+5000;
  while(count()<=before+3&&performance.now()<deadline)await new Promise(requestAnimationFrame);
  observer.disconnect();
  return {pixels:[...replacement.data],sameBacking:replacement.data.buffer===color.buffer,old:[...old.data],records,frames:count()-before};
 });
 expect(proof.pixels).toEqual([1,2,3,255,21,22,23,0,4,5,6,128]);expect(proof.sameBacking).toBe(true);
 expect(proof.old).toEqual([11,12,13,255,21,22,23,0,31,32,33,255]);expect(proof.frames).toBeGreaterThan(3);expect(proof.records).toEqual([]);
 await page.locator('#explore').click();await expect(canvas).toHaveAttribute('aria-label','Classic world view');
});
