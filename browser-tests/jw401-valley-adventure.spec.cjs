const {test,expect}=require('@playwright/test');
const origin='http://127.0.0.1:8080/';
async function world(page){return page.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('jozef-reborn',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,t=db.transaction('worlds','readonly'),g=t.objectStore('worlds').get('jozef-reborn-world-v2');g.onerror=()=>reject(g.error);g.onsuccess=()=>resolve(JSON.parse(g.result));t.oncomplete=()=>db.close();};}));}
async function launch(page){await page.setViewportSize({width:390,height:844});await page.goto(origin+'?play=valley');await expect(page.locator('#inventory')).toContainText('Earth 0');await expect(page.locator('#frontier')).toHaveAttribute('data-submitted-projection',/^third:/);}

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
 try{await expect.poll(async()=>(await world(page)).revision).toBeGreaterThan(before.revision);}finally{await page.mouse.up();}
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 const committed=await world(page);expect(committed.entities.p1.position.x).toBeGreaterThan(before.entities.p1.position.x);
 await expect.poll(()=>page.locator('#joystick').evaluate(e=>e.style.getPropertyValue('--jy'))).toBe('0px');
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-submitted-projection',/^third:/);
 expect((await world(page)).entities.p1.position).toEqual(committed.entities.p1.position);
});

test('explicit no-WebGL profile remains playable through compatibility view',async({page})=>{
 await page.addInitScript(()=>{const native=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){if(kind==='webgl2')return null;return native.call(this,kind,...args);};});
 await page.goto(origin+'?play=valley');await expect(page.locator('#inventory')).toContainText('Earth 0');await expect(page.locator('#frontier')).toBeHidden();await expect(page.locator('#world')).toHaveAttribute('aria-label','First-person world');
 await page.locator('#view').click();await expect(page.locator('#world')).toHaveAttribute('aria-label','Classic world view');
});

test('half-pressure adventure walk persists a fractional diagonal offset and stops on release',async({page})=>{
 await launch(page);
 const before=await world(page),b=await page.locator('#joystick').boundingBox();
 // The base radius is derived from measured pad/thumb geometry. A small
 // analog deflection must submit a fractional displacement, not a whole tile.
 await page.mouse.move(b.x+b.width*.58,b.y+b.height*.61);
 await page.mouse.down();
 try{await expect.poll(async()=>(await world(page)).revision).toBeGreaterThan(before.revision);}
 finally{await page.mouse.up();}
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 const committed=await world(page),p=committed.entities.p1;
 const walkReceipts=Object.values(committed.receipts).map(JSON.parse).filter(v=>v[0]==='walk');
 expect(walkReceipts.length).toBeGreaterThan(0);
 expect(walkReceipts.every(v=>Math.hypot(v[2],v[3])<256&&Math.hypot(v[2],v[3])>0)).toBe(true);
 expect(p.subcell).toBeDefined();
 expect(Math.hypot(p.subcell.x,p.subcell.z)).toBeGreaterThan(0);
 await page.waitForTimeout(500);
 expect((await world(page)).revision).toBe(committed.revision);
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-submitted-projection',/^third:/);
 expect((await world(page)).entities.p1).toEqual(p);
});
