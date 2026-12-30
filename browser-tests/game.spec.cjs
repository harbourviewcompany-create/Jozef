async function classicPoint(canvas,column,row){return canvas.evaluate((e,{column,row})=>{const b=e.getBoundingClientRect(),cols=Math.ceil(e.width/32),rows=Math.ceil(e.height/32);return {x:(Math.floor(cols/2)+column-12+.5)*32*b.width/e.width,y:(Math.floor(rows/2)+row-8+.5)*32*b.height/e.height};},{column,row});}
async function enableDirections(page){
 await expect(page.locator('#inventory')).toContainText('Earth');
 await page.locator('#hud-menu').click();
 await page.locator('#hud-access').click();
 await page.locator('#hud-close').click();
}
const {test,expect}=require('@playwright/test');
test('Founding Valley loads, mines, switches and restores',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toHaveText('Earth 0 · Stone 0');
 const canvas=page.locator('#world');const b=await canvas.boundingBox();
 await canvas.click({position:await classicPoint(canvas,12,9)});
 await expect(page.locator('#inventory')).toHaveText('Earth 1 · Stone 0');
 await page.locator('#view').click();await expect(page.locator('#view')).toHaveText('Classic 2D');
 await page.locator('#view').click();await page.locator('#save').click();
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 await page.reload();await enableDirections(page);await expect(page.locator('#inventory')).toHaveText('Earth 1 · Stone 0');
 expect(errors).toEqual([]);
});

test('IndexedDB retains prior checkpoint',async({page})=>{await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);await expect(page.locator('#inventory')).toHaveText('Earth 0 · Stone 0');const result=await page.evaluate(async()=>{const {openWorldDB,openSession,readCheckpoint}=await import('/packages/persistence/indexed.js');const {Runtime}=await import('/packages/runtime/index.js');const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js');const db=await openWorldDB(),r=new Runtime(createPhysicalWorld(17));const session=await openSession(db,'test',()=>r.save());r.start();r.advance(100);await session.commit(r.save());const a=await readCheckpoint(db,'test'),b=await readCheckpoint(db,'test:previous');db.close();return [a.clock,b.clock];});expect(result).toEqual([2,0]);});

test('stale writers, aborted transactions and damaged saves preserve progress',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toHaveText('Earth 0 · Stone 0');
 const result=await page.evaluate(async()=>{
  const {openWorldDB,openSession,readCheckpoint}=await import('/packages/persistence/indexed.js');
  const {Runtime}=await import('/packages/runtime/index.js');
  const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const db=await openWorldDB(),other=await openWorldDB(),key='faults';
  const init=()=>new Runtime(createPhysicalWorld(17)).save();
  const a=await openSession(db,key,init),b=await openSession(other,key,init);
  const r=new Runtime(a.world);
  r.start();
  const p=a.world.entities.p1.position;
  const mine={id:'mine',actor:'p1',revision:0,type:'mine',position:{...p,y:p.y-1}};
  r.dispatch(mine);
  const rejected=async promise=>{try{await promise;return false;}catch{return true;}};
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...args){
   const request=put.apply(this,args);
   if(args[1]===key)this.transaction.abort();
   return request;
  };
  let aborted;
  try{aborted=await rejected(a.commit(r.save(),mine));}
  finally{IDBObjectStore.prototype.put=put;}
  const unchanged=(await readCheckpoint(db,key)).revision===0;
  await a.commit(r.save(),mine);
  const stale=new Runtime(b.world);
  stale.start();stale.advance(100);
  const fenced=await rejected(b.commit(stale.save()));
  r.advance(200);await a.commit(r.save());
  const damage=k=>new Promise((resolve,reject)=>{
   const tx=db.transaction('worlds','readwrite');
   tx.objectStore('worlds').put('broken',k);
   tx.oncomplete=()=>resolve(true);tx.onabort=()=>reject(tx.error);
  });
  await damage(key);
  const restored=await openSession(db,key,init);
  const exact=JSON.stringify(restored.world)===r.save();
  await damage(key+':journal');
  const refused=await rejected(openSession(db,key,init));
  const preserved=JSON.stringify(await readCheckpoint(db,key))===r.save();
  db.close();other.close();
  return {aborted,unchanged,fenced,exact,recovered:restored.recovered,refused,preserved};
 });
 expect(result).toEqual({aborted:true,unchanged:true,fenced:true,exact:true,recovered:true,refused:true,preserved:true});
});

test('legacy migration, journal rotation and missing journal fail-safe',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toHaveText('Earth 0 · Stone 0');
 const result=await page.evaluate(async()=>{
  const {openWorldDB,openSession,readCheckpoint}=await import('/packages/persistence/indexed.js');
  const {Runtime}=await import('/packages/runtime/index.js');
  const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const db=await openWorldDB(),key='legacy',r=new Runtime(createPhysicalWorld(17));
  const edit=action=>new Promise((resolve,reject)=>{
   const tx=db.transaction('worlds','readwrite');
   action(tx.objectStore('worlds'));
   tx.oncomplete=()=>resolve(true);tx.onabort=()=>reject(tx.error);
  });
  const never=()=>{throw Error('Unexpected new world');};
  r.start();r.advance(150);
  await edit(store=>store.put(r.save(),key));
  const session=await openSession(db,key,never);
  const migrated=(await readCheckpoint(db,key+':previous')).clock===3;
  for(let i=0;i<35;i++){
   const input={id:'m'+i,actor:'p1',type:'move',revision:i,dx:i%2?1:-1,dz:0};
   r.dispatch(input);await session.commit(r.save(),input);
  }
  await edit(store=>store.delete(key));
  const recovered=await openSession(db,key,never);
  const exact=JSON.stringify(recovered.world)===r.save();
  await edit(store=>store.delete(key+':journal'));
  let missing=false;
  try{await openSession(db,key,never);}catch(e){missing=e.message.includes('Journal missing');}
  db.close();
  return {migrated,exact,missing};
 });
 expect(result).toEqual({migrated:true,exact:true,missing:true});
});

test('First Light is playable through the canvas and survives a return visit',async({page},testInfo)=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#quest')).toContainText('First Light');
 await page.locator('#hud-menu').click();
 await expect(page.locator('#journal-progress')).toContainText('0/5');
 await expect(page.locator('#journal-craft')).toBeDisabled();
 await expect(page.locator('#journal-cost')).toHaveText('Earth 0/2');
 await expect(page.locator('#journal-materials li:visible')).toHaveCount(1);
 await expect(page.locator('[data-ingredient=dirt]')).toHaveAttribute('data-state','missing');
 await expect(page.locator('[data-ingredient=dirt] [data-shortage]')).toHaveText('Need 2');
 await page.locator('#hud-close').click();
 await page.screenshot({path:testInfo.outputPath('first-light-arrival.png')});
 const canvas=page.locator('#world');
 for(const row of [8,9,11]){
  const b=await canvas.boundingBox();
  await canvas.click({position:await classicPoint(canvas,13,row)});
 }
 await expect(page.locator('#inventory')).toHaveText('Earth 2 · Stone 1');
 await page.locator('#hud-menu').click();
 await expect(page.locator('[data-ingredient=dirt]')).toHaveAttribute('data-state','ready');
 await expect(page.locator('[data-ingredient=dirt] [data-count]')).toHaveText('2/2');
 await page.locator('#hud-close').click();
 for(let i=0;i<4;i++)await page.locator('[data-move="-1,0"]').click();
 await page.getByRole('button',{name:'Build kiln'}).click();
 await page.getByRole('button',{name:'Light beacon'}).click();
 await expect(page.locator('#quest')).toContainText('Your beacon shines');
 await page.locator('#view').click();
 await page.getByRole('button',{name:'Return home'}).click();
 await page.screenshot({path:testInfo.outputPath('first-light-beacon.png')});
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 await page.reload();await enableDirections(page);
 await expect(page.locator('#quest')).toContainText('Your beacon shines');
 await expect(page.locator('#inventory')).toHaveText('Earth 0 · Stone 0');
 await page.locator('#hud-menu').click();
 await expect(page.locator('#journal-progress')).toContainText('2/5');
 await expect(page.locator('#journal-recipe')).toHaveText('Build cottage');
 await expect(page.locator('#journal-materials li:visible')).toHaveCount(2);
 await expect(page.locator('[data-ingredient=stone] [data-shortage]')).toHaveText('Need 1');
 await expect(page.locator('#journal-craft')).toBeDisabled();
 await page.locator('#hud-close').click();
});

test('quick inventory equips a mined material, resumes and conserves the stock',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 const pack=page.locator('#inventory'),canvas=page.locator('#world');
 await expect(pack).toHaveText('Earth 0 · Stone 0');
 await pack.click();
 await expect(page.locator('#hud-panel-title')).toHaveText('Inventory');
 await expect(page.locator('#hud-earth')).toBeDisabled();
 await expect(page.locator('#hud-stone')).toBeDisabled();
 await page.locator('#hud-mine').click();
 await expect(page.locator('#hud-panel')).toBeHidden();
 await expect(pack).toBeFocused();
 await canvas.click({position:await classicPoint(canvas,13,8)});
 await expect(pack).toHaveText('Earth 1 · Stone 0');
 await pack.click();
 await expect(page.locator('#hud-earth')).toHaveText('Build earth · 1');
 await page.locator('#hud-earth').click();
 await expect(page.locator('#hud-panel')).toBeHidden();
 await expect(page.locator('#mode')).toHaveText('Build earth');
 await canvas.click({position:await classicPoint(canvas,13,8)});
 await expect(pack).toHaveText('Earth 0 · Stone 0');
 await pack.click();
 await expect(page.locator('#hud-earth')).toBeDisabled();
 await expect(page.locator('#hud-earth')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#hud-build-note')).toContainText('depleted');
 await page.locator('#hud-mine').click();
 await expect(page.locator('#mode')).toHaveText('Mine');
 await expect(pack).toBeFocused();
 await page.keyboard.press('ArrowLeft');
 await expect(canvas).toHaveAttribute('data-committed-revision','3');
 await expect(page.locator('#status')).toHaveText('World saved');
 await page.reload();
 await expect(pack).toHaveText('Earth 0 · Stone 0');
});
 
test('optional placement review confirms or cancels without consuming an extra block',async({page},testInfo)=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 const pack=page.locator('#inventory'),canvas=page.locator('#world'),review=page.locator('#placement-review');
 await expect(pack).toHaveText('Earth 0 · Stone 0');
 await canvas.click({position:await classicPoint(canvas,13,8)});
 await expect(pack).toHaveText('Earth 1 · Stone 0');
 await page.locator('#hud-menu').click();
 await page.locator('#hud-review-placement').click();
 await page.locator('#hud-close').click();
 await page.locator('#mode').click();
 await canvas.click({position:await classicPoint(canvas,13,8)});
 await expect(review).toHaveAttribute('data-state','ready');
 await expect(page.locator('#placement-marker')).toBeVisible();
 await expect(review).toHaveAttribute('data-shape','wireframe');
 await expect(page.locator('#placement-outline span:not([hidden])')).toHaveCount(4);
 await expect(pack).toHaveText('Earth 1 · Stone 0');
 await page.screenshot({path:testInfo.outputPath('placement-ready.png')});
 await page.locator('#placement-cancel').click();
 await expect(review).toBeHidden();
 await expect(pack).toHaveText('Earth 1 · Stone 0');
 await canvas.click({position:await classicPoint(canvas,13,9)});
 await expect(review).toHaveAttribute('data-state','blocked');
 await expect(page.locator('#placement-confirm')).toBeDisabled();
 await page.screenshot({path:testInfo.outputPath('placement-blocked.png')});
 await page.locator('#placement-cancel').click();
 await canvas.click({position:await classicPoint(canvas,13,8)});
 await expect(review).toBeVisible();
 await page.locator('#hud-menu').click();
 await expect(review).toBeHidden();
 await page.locator('#hud-close').click();
 await canvas.click({position:await classicPoint(canvas,13,8)});
 await expect(review).toHaveAttribute('data-state','ready');
 await page.locator('#placement-confirm').click();
 await expect(review).toBeHidden();
 await expect(pack).toHaveText('Earth 0 · Stone 0');
 await expect(canvas).toHaveAttribute('data-committed-revision','2');
 await page.reload();await expect(pack).toHaveText('Earth 0 · Stone 0');
});

test('chapter selection stays bound across a partner advancing the displayed recipe',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 await expect(page.locator('#inventory')).toContainText('Earth');
 const result=await page.evaluate(async()=>{
  const {createChapterJournal,resolveJournalSelection}=await import('/game/chapter-journal.js');
  const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const {founding,site}=await import('/packages/world-kernel/founding.js');
  let w=createPhysicalWorld(17),actor='p1';
  w={...w,players:{p1:{dirt:4,stone:2},p2:{dirt:4,stone:2}},entities:{...w.entities,p1:{...w.entities.p1,position:site(w.seed)},p2:{...w.entities.p2,position:site(w.seed)}}};
  const panel=document.querySelector('#hud-panel').cloneNode(true);
  const seen=[];
  const update=createChapterJournal(panel,selection=>seen.push({selection,intent:resolveJournalSelection(w,actor,selection)??null}));
  const craft=panel.querySelector('#journal-craft');
  update(w,actor);
  craft.dispatchEvent(new PointerEvent('pointerdown',{isPrimary:true,pointerId:1,button:0}));
  w=founding(w,{type:'found',actor:'p2',id:'partner-kiln',revision:w.revision});
  update(w,actor);
  craft.dispatchEvent(new MouseEvent('click',{detail:1}));
  craft.dispatchEvent(new PointerEvent('pointerdown',{isPrimary:true,pointerId:2,button:0}));
  craft.dispatchEvent(new MouseEvent('click',{detail:1}));
  return seen;
 });
 expect(result).toEqual([{selection:{actor:'p1',id:'kiln'},intent:null},{selection:{actor:'p1',id:'light'},intent:{type:'light'}}]);
});

test('a Valley surface edit changes Classic and can be rebuilt there',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth 0');
 await page.locator('#view').click();
 const canvas=page.locator('#world');
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
 let b=await canvas.boundingBox();
 await canvas.click({position:await canvas.evaluate(e=>({x:(e.width/2+19)*e.clientWidth/e.width,y:(e.height/2+8)*e.clientHeight/e.height}))});
 await expect(page.locator('#inventory')).toContainText('Earth 1');
 await page.locator('#view').click();
 await page.locator('#mode').click();
 b=await canvas.boundingBox();
 await canvas.click({position:await classicPoint(canvas,13,8)});
 await expect(page.locator('#inventory')).toContainText('Earth 0');
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
});

test('escape a mining shaft before the beacon and keep the stone on reload',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 const canvas=page.locator('#world'),climb=page.locator('#climb');
 await expect(page.locator('#inventory')).toContainText('Earth 0');
 for(let i=1;i<=4;i++){
  const box=await canvas.boundingBox();
  await canvas.click({position:await classicPoint(canvas,12,9)});
  await expect(page.locator('#inventory')).toHaveText('Earth '+Math.min(i,3)+' · Stone '+(i===4?1:0));
  await expect(climb).toHaveText('Climb '+(i+1)+' ↑');
 }
 await climb.click();
 await expect(climb).toBeHidden();
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 await page.reload();await enableDirections(page);
 await expect(page.locator('#inventory')).toHaveText('Earth 3 · Stone 1');
 await expect(climb).toBeHidden();
});

test('an early frame timestamp cannot stop rendering after startup, resume or reload',async({page})=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  const schedule=window.requestAnimationFrame.bind(window);
  let early=true;
  document.addEventListener('visibilitychange',()=>{early=true;});
  window.requestAnimationFrame=callback=>schedule(time=>{
   const stamp=early?0:time;
   early=false;
   callback(stamp);
  });
 });
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 for(let attempt=0;attempt<3;attempt++){
  if(attempt)await page.reload();await enableDirections(page);
  await expect(page.locator('#inventory')).toHaveText('Earth 0 · Stone 0');
  await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  await page.locator('#view').click();
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  expect(errors).toEqual([]);
 }
});

test('build a home and a working field from mined resources, then bake and reload',async({page},testInfo)=>{
 test.setTimeout(125000);
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 const canvas=page.locator('#world');
 await expect(page.locator('#quest')).toContainText('First Light');
 async function mine(column,row){
  const b=await canvas.boundingBox();
  await canvas.click({position:await classicPoint(canvas,column,row)});
 }
 for(const row of [8,9,11])await mine(13,row);
 for(let i=0;i<4;i++)await page.locator('[data-move="-1,0"]').click();
 await page.getByRole('button',{name:'Build kiln'}).click();
 await page.getByRole('button',{name:'Light beacon'}).click();
 await expect(page.locator('#quest')).toContainText('Your beacon shines');
 for(const row of [9,10,11])await mine(13,row);
 await mine(12,12);
 await page.locator('#hud-menu').click();
 await expect(page.locator('#journal-recipe')).toHaveText('Build cottage');
 await expect(page.locator('#journal-craft')).toBeEnabled();
 await page.locator('#journal-craft').click();
 await expect(page.locator('#hud-panel')).toBeHidden();
 await page.getByRole('button',{name:'Plant barley'}).click();
 await expect(page.locator('#quest')).toContainText('Rowan');
 await page.getByRole('button',{name:'Bake bread'}).click({timeout:45000});
 await expect(page.locator('#quest')).toContainText('Bread for the valley');
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 await page.reload();await enableDirections(page);
 await expect(page.locator('#quest')).toContainText('Bread for the valley');
 await page.locator('#hud-menu').click();
 await expect(page.locator('#journal-progress')).toContainText('5/5');
 await expect(page.locator('#journal-steps li[data-state=complete]')).toHaveCount(5);
 await expect(page.locator('#journal-craft')).toBeHidden();
 await expect(page.locator('#journal-road-progress')).toContainText('0/4');
 await expect(page.locator('#journal-finale')).toBeHidden();
 await page.screenshot({path:testInfo.outputPath('chapter-journal.png')});
 await expect(page.locator('#journal-road-action')).toHaveText('Invite Mira');
 await expect(page.locator('#journal-road-action')).toBeEnabled();
 await page.locator('#journal-road-action').click();
 await expect(page.locator('#hud-panel')).toBeHidden();
 await page.screenshot({path:testInfo.outputPath('first-harvest.png')});
 await expect(page.locator('#quest')).toContainText('striped cart');
 for(let i=0;i<8;i++)await page.locator('[data-move="-1,0"]').click();
 await expect(page.locator('#quest')).toContainText('4 stone in stock');
 await expect(page.getByRole('button',{name:'Buy stone'})).toBeVisible({timeout:32000});
 await page.locator('#hud-menu').click();
 await expect(page.locator('#journal-road-action')).toHaveText('Buy stone from Mira');
 await expect(page.locator('#journal-road-cost')).toContainText('Shared barley');
 await page.locator('#journal-road-action').click();
 await expect(page.locator('#inventory')).toContainText('Stone 1');
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 await page.reload();await enableDirections(page);
 await expect(page.locator('#quest')).toContainText('3 stone in stock');
 await expect(page.locator('#explore')).toBeInViewport({ratio:1});
 await expect(page.locator('#world')).toBeInViewport({ratio:1});
 await page.screenshot({path:testInfo.outputPath('first-trade.png')});
 await page.getByRole('button',{name:'Sell stone'}).click();
 await expect(page.locator('#inventory')).toContainText('Stone 0');
 await expect(page.locator('#quest')).toContainText('4 stone in stock');
 await page.getByRole('button',{name:'Buy stone'}).click();
 await expect(page.locator('#inventory')).toContainText('Stone 1');
 const west=async count=>{for(let i=0;i<count;i++)await page.locator('[data-move="-1,0"]').click();};
 await west(4);
 await expect(page.getByRole('button',{name:'Build mill'})).toBeEnabled();
 await page.locator('#hud-menu').click();
 await expect(page.locator('#journal-road-action')).toHaveText('Build windmill');
 await expect(page.locator('#journal-road-cost')).toHaveText('Personal stone 1/1');
 await page.locator('#journal-road-action').click();
 await expect(page.locator('#inventory')).toContainText('Flour');
 await west(1);
 await expect(page.getByRole('button',{name:'Open pitch'})).toBeVisible({timeout:35000});
 await page.locator('#hud-menu').click();
 await expect(page.locator('#journal-road-action')).toHaveText('Open football pitch');
 await expect(page.locator('#journal-road-cost')).toContainText('Shared flour');
 await page.locator('#journal-road-action').click();
 await expect(page.getByRole('button',{name:'Shoot'})).toBeEnabled();
 await page.locator('#hud-menu').click();
 await expect(page.locator('#journal-road-action')).toHaveText('Shoot');
 await page.locator('#journal-road-action').click();
 await expect(page.locator('#quest')).toContainText('/1 · Best streak');
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 await page.reload();await enableDirections(page);
 await expect(page.locator('#quest')).toContainText('/1 · Best streak');
 await page.screenshot({path:testInfo.outputPath('west-road-football.png')});
 await page.locator('#hud-menu').click();
 await expect(page.locator('#journal-road-progress')).toContainText('4/4');
 await expect(page.locator('#journal-road-steps li[data-state=complete]')).toHaveCount(4);
 await expect(page.locator('#journal-finale')).toBeVisible();
 await expect(page.locator('#journal-finale')).toBeInViewport({ratio:0.9});
 await expect(page.locator('#journal-project')).toBeHidden();
 await expect(page.locator('#journal-finale-stats')).toContainText('Valley shots 1');
 await page.screenshot({path:testInfo.outputPath('founding-valley-finale.png')});
 await page.locator('#hud-close').click();
});

test('first person mines and replaces a Classic tile, drag only rotates',async({page},testInfo)=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 const inventory=page.locator('#inventory'),canvas=page.locator('#world');
 await expect(inventory).toContainText('Earth 0');
 await page.locator('#explore').click();
 await expect(canvas).toHaveAttribute('aria-label','First-person world');
 const b=await canvas.boundingBox();
 const position={x:b.width*.5,y:b.height*485/544};
 // Keep terrain targeting independent of the optional movement cluster.
 await page.locator('#hud-menu').click();await page.locator('#hud-access').click();await page.locator('#hud-close').click();
 await page.screenshot({path:testInfo.outputPath('walk-3d.png')});
 await canvas.click({position});
 await expect(inventory).toContainText('Earth 1');
 await page.locator('#view').click();
 await expect(canvas).toHaveAttribute('aria-label','Classic world view');
 await page.locator('#explore').click();
 await page.locator('#mode').click();
 await canvas.click({position});
 await expect(inventory).toContainText('Earth 0');
 await page.locator('#mode').click();
 await page.mouse.move(b.x+position.x,b.y+position.y);
 await page.mouse.down();
 await page.mouse.move(b.x+b.width*.8,b.y+position.y,{steps:6});
 await page.mouse.up();
 await page.locator('#save').click();
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 await page.reload();await enableDirections(page);
 await expect(inventory).toContainText('Earth 0');
 await canvas.click({position:await classicPoint(canvas,11,8)});
 await expect(inventory).toContainText('Earth 1');
 expect(errors).toEqual([]);
});

test('sound is opt-in and can be muted',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await page.locator('#hud-menu').click();
 const button=page.locator('#sound');
 await expect(page.locator('#inventory')).toContainText('Earth 0');
 await expect(button).toHaveAttribute('aria-pressed','false');
 await button.click();
 await expect(button).toHaveText('Sound on');
 await button.click();
 await expect(button).toHaveText('Sound off');
});

test('local profile records camera work and canvas recovery without changing progress',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth 0');
 await expect(page.locator('#profile')).toHaveCount(0);
 await page.goto('http://127.0.0.1:8080/?frontier=0&profile=1');await enableDirections(page);
 const canvas=page.locator('#world'),inventory=page.locator('#inventory');
 await expect(inventory).toContainText('Earth 0');
 const b=await canvas.boundingBox();
 await canvas.click({position:await classicPoint(canvas,11,8)});
 await expect(inventory).toContainText('Earth 1');
 await page.locator('#explore').click();
 const read=()=>page.locator('#profile').evaluate(e=>JSON.parse(e.textContent));
 await expect.poll(async()=>(await read()).walking.count).toBeGreaterThan(0);
 await canvas.dispatchEvent('contextlost');
 await page.locator('#mode').click();
 await canvas.dispatchEvent('contextrestored');
 await expect(canvas).toHaveAttribute('aria-label','Classic world view');
 await expect.poll(async()=>(await read()).losses).toBe(1);
 await expect(inventory).toContainText('Earth 1');
 await expect.poll(async()=>(await read()).switches.count).toBeGreaterThanOrEqual(2);
 const stats=await read();
 expect(stats.failures).toBe(0);
 expect(stats.classic.count).toBeGreaterThan(0);
});

test('hold to walk repeats and stops on release',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth 0');
 const left=page.locator('[data-move="-1,0"]');
 await expect(left).toBeInViewport();
 const b=await left.boundingBox();
 const revision=()=>page.evaluate(async()=>{
  const {openWorldDB,readCheckpoint}=await import('/packages/persistence/indexed.js');
  const db=await openWorldDB();
  try{return (await readCheckpoint(db,'jozef-reborn-world-v2'))?.revision??0;}
  finally{db.close();}
 });
 await page.mouse.move(b.x+b.width/2,b.y+b.height/2);
 await page.mouse.down();
 await expect.poll(revision,{intervals:[100]}).toBeGreaterThanOrEqual(2);
 await page.mouse.up();
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 const stopped=await revision();
 await page.waitForTimeout(450);
 expect(await revision()).toBe(stopped);
});
