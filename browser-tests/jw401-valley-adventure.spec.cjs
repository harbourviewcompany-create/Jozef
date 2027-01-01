const {test,expect}=require('@playwright/test');
const origin='http://127.0.0.1:8080/';
async function world(page){return page.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('jozef-reborn',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,t=db.transaction('worlds','readonly'),g=t.objectStore('worlds').get('jozef-reborn-world-v2');g.onerror=()=>reject(g.error);g.onsuccess=()=>resolve(JSON.parse(g.result));t.oncomplete=()=>db.close();};}));}
async function launch(page,terrain=''){await page.setViewportSize({width:390,height:844});await page.goto(origin+'?play=valley'+terrain);await expect(page.locator('#inventory')).toContainText('Earth 0');await expect(page.locator('#frontier')).toHaveAttribute('data-submitted-projection',/^third:/);}

test('Valley adventure opens in third person, cycles views, then returns to the same canonical world',async({page})=>{
 await launch(page);const before=await world(page);
 await expect(page.locator('#world')).toHaveAttribute('aria-label','Third-person adventure');
 await expect(page.locator('#frontier-view')).toHaveText('Overlook');
 const b=await page.locator('#joystick').boundingBox();expect(b.width).toBeGreaterThan(100);
 await page.locator('#frontier-view').click();await expect(page.locator('#frontier-view')).toHaveText('First person');
 await page.locator('#frontier-view').click();await expect(page.locator('#frontier')).toHaveAttribute('data-submitted-projection',/^first:/);
 await page.locator('#frontier-view').click();await expect(page.locator('#frontier')).toHaveAttribute('data-submitted-projection',/^third:/);
 await page.locator('#hud-menu').click();await page.locator('#hud-classic').click();await expect(page.locator('#world')).toHaveAttribute('aria-label','Classic world view');
 await page.locator('#hud-menu').click();await page.locator('#hud-adventure').click();await expect(page.locator('#frontier')).toHaveAttribute('data-submitted-projection',/^third:/);
 expect((await world(page)).revision).toBe(before.revision);
});

test('Valley joystick pressure submits canonical movement, releases and survives reload',async({page})=>{
 await launch(page);const before=await world(page),b=await page.locator('#joystick').boundingBox();
 await page.mouse.move(b.x+b.width/2,b.y+b.height*.85);await page.mouse.down();
 try{await expect.poll(async()=>Number(JSON.parse(await page.locator('#world').getAttribute('data-locomotion-position')??'null')?.x??512)).toBeGreaterThan(before.entities.p1.position.x*1024+512);}finally{await page.mouse.up();}
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 await page.waitForTimeout(1000);await require('./utility.cjs').utility(page,'save');await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 const committed=await world(page);expect(committed.locomotion.p1.position.x).toBeGreaterThan(before.entities.p1.position.x*1024+512);
 await expect.poll(()=>page.locator('#joystick').evaluate(e=>e.style.getPropertyValue('--jy'))).toBe('0px');
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-submitted-projection',/^third:/);
 expect((await world(page)).locomotion.p1.position).toEqual(committed.locomotion.p1.position);
});

test('explicit no-WebGL profile remains playable through compatibility view',async({page})=>{
 await page.addInitScript(()=>{const native=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){if(kind==='webgl2')return null;return native.call(this,kind,...args);};});
 await page.goto(origin+'?play=valley');await expect(page.locator('#inventory')).toContainText('Earth 0');await expect(page.locator('#frontier')).toBeHidden();await expect(page.locator('#world')).toHaveAttribute('aria-label','First-person world');
 await require('./utility.cjs').utility(page,'view');await expect(page.locator('#world')).toHaveAttribute('aria-label','Classic world view');
});

test('half-pressure Adventure uses diagonal drive intent, settles and reloads exact fixed position',async({page})=>{
 await launch(page);
 const before=await world(page),b=await page.locator('#joystick').boundingBox(),canvas=page.locator('#world');
 await page.mouse.move(b.x+b.width*.58,b.y+b.height*.61);
 await page.mouse.down();
 try{await expect.poll(async()=>{const raw=await canvas.getAttribute('data-locomotion-position');if(!raw)return 0;const p=JSON.parse(raw);return Math.hypot(p.x-(before.entities.p1.position.x*1024+512),p.z-(before.entities.p1.position.z*1024+512));}).toBeGreaterThan(0);}
 finally{await page.mouse.up();}
 await page.waitForTimeout(1000);
 const stopped=await canvas.getAttribute('data-locomotion-position');expect(stopped).not.toBeNull();
 await page.waitForTimeout(500);await expect(canvas).toHaveAttribute('data-locomotion-position',stopped);
 await require('./utility.cjs').utility(page,'save');await expect(canvas).toHaveAttribute('data-save-state','saved');
 const committed=await world(page),p=committed.locomotion.p1;
 const receipts=Object.values(committed.receipts).map(JSON.parse).filter(v=>v[0]==='drive'&&(v[2]||v[3]));
 expect(receipts.length).toBeGreaterThan(0);
 expect(receipts.every(v=>Math.hypot(v[2],v[3])<1024&&v[2]!==0&&v[3]!==0)).toBe(true);
 expect(p.position.x%1024!==512||p.position.z%1024!==512).toBe(true);
 expect(p.velocity.x).toBe(0);expect(p.velocity.z).toBe(0);
 expect(committed.entities.p1.subcell).toBeUndefined();
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-submitted-projection',/^third:/);
 await expect(canvas).toHaveAttribute('data-locomotion-position',stopped);
});

test('JW421 Adventure keyboard uses canonical drive and releases every held key after blur',async({page})=>{
 await launch(page);
 const canvas=page.locator('#world'),before=await world(page);
 await canvas.focus();
 await page.keyboard.down('s');await page.keyboard.down('d');
 try{
  await expect.poll(async()=>{const p=JSON.parse(await canvas.getAttribute('data-locomotion-position')??'null');return p?Math.hypot(p.x-(before.entities.p1.position.x*1024+512),p.z-(before.entities.p1.position.z*1024+512)):0;}).toBeGreaterThan(0);
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  await page.waitForTimeout(1000);
  const stopped=await canvas.getAttribute('data-locomotion-position');
  // Browser-generated repeat events from a key still physically held must
  // not restart cancelled input after blur or a modal transition.
  await page.keyboard.down('s');
  await page.waitForTimeout(500);
  await expect(canvas).toHaveAttribute('data-locomotion-position',stopped);
 }finally{await page.keyboard.up('s');await page.keyboard.up('d');}
 await require('./utility.cjs').utility(page,'save');await expect(canvas).toHaveAttribute('data-save-state','saved');
 const saved=await world(page),receipts=Object.values(saved.receipts).map(JSON.parse);
 expect(receipts.some(v=>v[0]==='drive'&&(v[2]||v[3]))).toBe(true);
 expect(receipts.some(v=>v[0]==='move')).toBe(false);
 expect(saved.locomotion.p1.velocity.x).toBe(0);expect(saved.locomotion.p1.velocity.z).toBe(0);
});

test('JW422 Adventure simulation and settled checkpoint continue with presentation callbacks withheld',async({page})=>{
 await page.addInitScript(()=>{
  const native=window.requestAnimationFrame.bind(window);
  window.__jw422={hold:false,callbacks:0};
  window.requestAnimationFrame=callback=>{
   const run=now=>{if(window.__jw422.hold){native(run);return;}window.__jw422.callbacks++;callback(now);};
   return native(run);
  };
 });
 await launch(page);
 const before=await world(page);
 await page.evaluate(()=>{window.__jw422.hold=true;});
 const count=await page.evaluate(()=>window.__jw422.callbacks);
 try{
  await page.keyboard.down('s');await page.waitForTimeout(550);await page.keyboard.up('s');
  // No rAF-driven simulation or auto-checkpoint could pass this assertion.
  await expect.poll(async()=>{const w=await world(page);return w.locomotion?.p1?.velocity.x===0&&w.locomotion?.p1?.velocity.z===0&&w.clock>before.clock+5;},{timeout:5000}).toBe(true);
  const after=await world(page);
  expect(after.locomotion.p1.position.x).not.toBe(before.entities.p1.position.x*1024+512);
  expect(await page.evaluate(()=>window.__jw422.callbacks)).toBe(count);
 }finally{await page.keyboard.up('s');await page.evaluate(()=>{window.__jw422.hold=false;});}
 await expect(page.locator('#world')).toHaveAttribute('data-locomotion-position',JSON.stringify((await world(page)).locomotion.p1.position));
});

for(const terrain of ['voxel','surface'])test('JW428/JW434 '+terrain+' Adventure selects real terrain, cancels stale aim and persists mine/place',async({page},info)=>{
 await launch(page,terrain==='surface'?'&terrain=surface':'');
 await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry',terrain);
 if(terrain==='surface')await info.attach('Natural terrain actual gameplay',{body:await page.screenshot(),contentType:'image/png'});
 const canvas=page.locator('#world'),aim=page.locator('#aim-action'),marker=page.locator('#adventure-target'),pack=page.locator('#inventory');
 await expect(aim).toHaveText('Tap a block');await expect(aim).toBeDisabled();await expect(page.locator('#mode')).toHaveText('Tool: Mine');
 const before=await world(page),box=await canvas.boundingBox();
 async function select(){
  // Bounded visible ground probes around the avatar; never inject a target or
  // write game state. The rendered ray plus canonical reach must admit a face.
  for(const y of [.57,.62,.67,.52,.72,.47])for(const x of [.42,.58,.33,.66,.5]){
   await page.mouse.click(box.x+box.width*x,box.y+box.height*y);
   if(await aim.isEnabled())return;
  }
  throw Error('No reachable rendered terrain face in the Adventure clearing');
 }
 await select();await expect(marker).toBeVisible();await expect(aim).toHaveText(/^Mine (earth|stone)$/);
 expect((await world(page)).revision).toBe(before.revision);
 // Opening the menu must retire both the marker and capability to act.
 await page.locator('#hud-menu').click();if(terrain==='surface')await expect(page.locator('#hud-terrain-style')).toContainText('Natural terrain trial');await expect(marker).toBeHidden();await expect(aim).toBeDisabled();
 await page.locator('#hud-close').click();await expect(aim).toHaveText('Tap a block');
 await select();
 // A camera gesture cancels the selection without an attempted mining command.
 await page.mouse.move(box.x+box.width*.5,box.y+box.height*.42);await page.mouse.down();await page.mouse.move(box.x+box.width*.55,box.y+box.height*.42,{steps:3});await page.mouse.up();
 await expect(marker).toBeHidden();await expect(aim).toBeDisabled();expect((await world(page)).revision).toBe(before.revision);
 await select();const material=(await aim.textContent()).includes('earth')?'dirt':'stone';
 await aim.click();await expect(marker).toBeHidden();
 await expect(canvas).toHaveAttribute('data-committed-revision',String(before.revision+1));
 await expect(pack).toContainText(material==='dirt'?'Earth 1':'Stone 1');
 await expect(page.locator('#gameplay-feedback')).toHaveText(material==='dirt'?'+1 earth':'+1 stone');
 await require('./utility.cjs').utility(page,'save');await expect(canvas).toHaveAttribute('data-save-state','saved');
 const committed=await world(page);expect(committed.players.p1[material]).toBe(1);
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-submitted-projection',/^third:/);
 await expect(pack).toContainText(material==='dirt'?'Earth 1':'Stone 1');
 await expect(marker).toBeHidden();await expect(aim).toBeDisabled();
 // Spend the same mined material using the new selected-face action. The
 // target must still be empty and reachable when the button is activated.
 await page.locator('#mode').click();await expect(page.locator('#mode')).toHaveText(material==='dirt'?'Tool: Build earth':'Tool: Build stone');
 await select();await expect(aim).toHaveText(material==='dirt'?'Place earth':'Place stone');
 await aim.click();await expect(canvas).toHaveAttribute('data-committed-revision',String(committed.revision+1));
 await expect(pack).toContainText(material==='dirt'?'Earth 0':'Stone 0');
 await require('./utility.cjs').utility(page,'save');await expect(canvas).toHaveAttribute('data-save-state','saved');
 expect((await world(page)).players.p1[material]).toBe(0);
});
