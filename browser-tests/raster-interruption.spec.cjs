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
 await page.goto('http://127.0.0.1:8080/?frontier=0');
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
