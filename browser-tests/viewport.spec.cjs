async function enableDirections(page){
 await expect(page.locator('#inventory')).toContainText('Earth');
 await page.locator('#hud-menu').click();
 await page.locator('#hud-access').click();
 await page.locator('#hud-close').click();
}
const {test,expect}=require('@playwright/test');
for(const viewport of [{width:390,height:844},{width:844,height:390},{width:1280,height:800},{width:320,height:568}]){
 test('gameplay viewport '+viewport.width+'x'+viewport.height,async({page})=>{
  await page.setViewportSize(viewport);
  await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
  await expect(page.locator('#inventory')).toContainText('Earth');
  const canvas=page.locator('#world'),box=await canvas.boundingBox();
  const logical=await canvas.evaluate(e=>({width:e.width,height:e.height}));
  expect(Math.abs(box.width/box.height-logical.width/logical.height)).toBeLessThan(.02);
  expect(Math.max(logical.width,logical.height)).toBeLessThanOrEqual(960);
  expect(box.width).toBeGreaterThanOrEqual(viewport.width-1);
  expect(box.height).toBeGreaterThanOrEqual(viewport.height-1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width+1);
  for(const button of await page.locator('nav button:visible').all()){
   const b=await button.boundingBox();
   expect(b.height).toBeGreaterThanOrEqual(44);
   expect(b.x).toBeGreaterThanOrEqual(0);
   expect(b.x+b.width).toBeLessThanOrEqual(viewport.width+1);
  }
  await page.locator('#view').click();
  await expect(canvas).toHaveAttribute('aria-label','Valley view');
  await page.locator('#explore').click();
  await expect(canvas).toHaveAttribute('aria-label','First-person world');
 });
}

test('joystick releases movement on pointer up',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 const pad=page.locator('#joystick');
 await pad.scrollIntoViewIfNeeded();
 const box=await pad.boundingBox();
 await page.mouse.move(box.x+box.width*.8,box.y+box.height*.5);
 await page.mouse.down();
 await expect.poll(()=>pad.evaluate(e=>e.style.getPropertyValue('--jx'))).not.toBe('0px');
 await page.mouse.up();
 await expect.poll(()=>pad.evaluate(e=>e.style.getPropertyValue('--jx'))).toBe('0px');
 await expect.poll(()=>pad.evaluate(e=>e.style.getPropertyValue('--jy'))).toBe('0px');
});

test('joystick clears held input when the window loses focus',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 const pad=page.locator('#joystick');
 await pad.scrollIntoViewIfNeeded();
 const box=await pad.boundingBox();
 await page.mouse.move(box.x+box.width*.8,box.y+box.height*.5);
 await page.mouse.down();
 await expect.poll(()=>pad.evaluate(e=>e.style.getPropertyValue('--jx'))).not.toBe('0px');
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 await expect.poll(()=>pad.evaluate(e=>e.style.getPropertyValue('--jx'))).toBe('0px');
 await page.mouse.up();
});
test('environmental rendering preserves all perspective controls',async({page})=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 for(let i=0;i<3;i++){
  await page.locator('#explore').click();
  await expect(page.locator('#world')).toHaveAttribute('aria-label','First-person world');
  await page.locator('#view').click();
  await expect(page.locator('#world')).toHaveAttribute('aria-label','Classic world view');
  await page.locator('#view').click();
  await expect(page.locator('#world')).toHaveAttribute('aria-label','Valley view');
 }
 expect(errors).toEqual([]);
});

async function persistedPosition(page){
 return page.evaluate(()=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('jozef-reborn',1);
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('worlds','readonly');
   const get=tx.objectStore('worlds').get('jozef-reborn-world-v2');
   get.onerror=()=>reject(get.error);
   get.onsuccess=()=>resolve(JSON.parse(get.result).entities.p1.position);
   tx.oncomplete=()=>db.close();
  };
 }));
}
test('held directional movement stops durably after interruption',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 const initial=await persistedPosition(page);
 const button=page.locator('[data-move="1,0"]:visible').first();
 await button.scrollIntoViewIfNeeded();
 const box=await button.boundingBox();
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
 await page.mouse.down();
 await expect.poll(()=>persistedPosition(page)).not.toEqual(initial);
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 const stopped=await persistedPosition(page);
 await page.waitForTimeout(800);
 await page.mouse.up();
 await page.waitForTimeout(400);
 expect(await persistedPosition(page)).toEqual(stopped);
 await page.reload();await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 expect(await persistedPosition(page)).toEqual(stopped);
});

test('renderer context interruption returns to playable classic view',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 await page.locator('#explore').click();
 const canvas=page.locator('#world');
 await expect(canvas).toHaveAttribute('aria-label','First-person world');
 const cancelled=await canvas.evaluate(e=>!e.dispatchEvent(new Event('contextlost',{cancelable:true})));
 expect(cancelled).toBe(true);
 await expect(page.locator('#status')).toContainText('Restoring picture');
 await canvas.evaluate(e=>e.dispatchEvent(new Event('contextrestored')));
 await expect(canvas).toHaveAttribute('aria-label','Classic world view');
 await page.locator('#explore').click();
 await expect(canvas).toHaveAttribute('aria-label','First-person world');
 expect(errors).toEqual([]);
});

test('profiled perspective endurance maintains bounded diagnostics and no runtime faults',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0&profile=1');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 for(let i=0;i<8;i++){
  await page.locator('#explore').click();
  await expect(page.locator('#world')).toHaveAttribute('aria-label','First-person world');
  await page.locator('#view').click();
  await expect(page.locator('#world')).toHaveAttribute('aria-label','Classic world view');
  await page.locator('#view').click();
  await expect(page.locator('#world')).toHaveAttribute('aria-label','Valley view');
 }
 await expect.poll(async()=>JSON.parse(await page.locator('#profile').textContent()).walking.count).toBeGreaterThan(0);
 const profile=JSON.parse(await page.locator('#profile').textContent());
 expect(profile.failures).toBe(0);
 for(const name of ['frame','simulation','classic','valley','walking']){
  expect(profile[name].count).toBeGreaterThan(0);
  expect(Number.isFinite(profile[name].p95)).toBe(true);
  expect(profile[name].p95).toBeLessThanOrEqual(profile[name].peak);
 }
});

test('real IndexedDB write abort retains command for exact retry and durable reload',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 const before=await persistedPosition(page);
 await page.evaluate(()=>{
  const original=IDBObjectStore.prototype.put;
  let armed=true;
  IDBObjectStore.prototype.put=function(...args){
   const request=original.apply(this,args);
   if(armed&&this.name==='worlds'&&args[1]==='jozef-reborn-world-v2'){
    armed=false;
    this.transaction.abort();
   }
   return request;
  };
 });
 await page.locator('[data-move="-1,0"]:visible').first().click();
 await expect(page.locator('#status')).toContainText('Save failed');
 expect(await persistedPosition(page)).toEqual(before);
 await page.locator('#save').click();
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 const after=await persistedPosition(page);
 expect(after.x).toBe(before.x-1);
 await expect(page.locator('#world')).toHaveAttribute('data-committed-command',/^[a-f0-9]{32}$/);
 await page.reload();await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 expect((await persistedPosition(page)).x).toBe(after.x);
});

test('staged write-ahead command survives page termination and recovers exactly once',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 const before=await persistedPosition(page);
 await page.evaluate(()=>{
  const original=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...args){
   if(this.name==='worlds'&&args[1]==='jozef-reborn-world-v2'){
    this.transaction.abort();
    throw new DOMException('Injected finalization interruption','AbortError');
   }
   return original.apply(this,args);
  };
 });
 await page.locator('[data-move="-1,0"]:visible').first().click();
 await expect(page.locator('#status')).toContainText('Save failed');
 expect(await persistedPosition(page)).toEqual(before);
 await page.reload();await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 expect((await persistedPosition(page)).x).toBe(before.x-1);
 await page.reload();await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 expect((await persistedPosition(page)).x).toBe(before.x-1);
});

test('corrupted pending journal preserves authoritative checkpoint on startup',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 const before=await persistedPosition(page);
 await page.evaluate(()=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('jozef-reborn',1);
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('worlds','readwrite');
   tx.objectStore('worlds').put(JSON.stringify(['corrupted','invalid-checksum']),'jozef-reborn-world-v2:pending');
   tx.oncomplete=()=>{db.close();resolve();};
   tx.onabort=()=>{db.close();reject(tx.error);};
  };
 }));
 await page.reload();
 await expect(page.locator('#status')).toContainText(/journal|checksum/i);
 expect(await persistedPosition(page)).toEqual(before);
});

test('stale concurrent local session cannot overwrite a committed command',async({page,context})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 const other=await context.newPage();
 await other.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(other);
 await expect(other.locator('#inventory')).toContainText('Earth');
 const before=await persistedPosition(page);
 await page.locator('[data-move="-1,0"]:visible').first().click();
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 const committed=await persistedPosition(page);
 expect(committed.x).toBe(before.x-1);
 await other.locator('[data-move="-1,0"]:visible').first().click();
 await expect(other.locator('#status')).toContainText('Save failed');
 expect((await persistedPosition(page)).x).toBe(committed.x);
 await other.close();
});

test('committed command survives interruption before application acknowledgement',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 const before=await persistedPosition(page);
 await page.evaluate(()=>{
  const original=IDBDatabase.prototype.transaction;
  IDBDatabase.prototype.transaction=function(...args){
   const tx=original.apply(this,args);
   if(args[1]==='readwrite'){
    tx.addEventListener('complete',()=>{
     if(!document.querySelector('#world')?.dataset.acceptedCommand)return;
     tx.oncomplete=null;
    },{once:true});
   }
   return tx;
  };
 });
 await page.locator('[data-move="-1,0"]:visible').first().click();
 await expect.poll(async()=>(await persistedPosition(page)).x).toBe(before.x-1);
 await page.reload();await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 expect((await persistedPosition(page)).x).toBe(before.x-1);
});

test('durably accepted movement batch recovers its remaining suffix exactly once',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 const before=await persistedPosition(page);
 await page.evaluate(()=>{
  const original=IDBObjectStore.prototype.put;
  let writes=0;
  IDBObjectStore.prototype.put=function(...args){
   if(this.name==='worlds'&&args[1]==='jozef-reborn-world-v2'&&++writes>=3){
    this.transaction.abort();
    throw new DOMException('Injected batch interruption','AbortError');
   }
   return original.apply(this,args);
  };
  const button=document.querySelector('[data-move="-1,0"]');
  for(let i=0;i<4;i++)button.click();
 });
 await expect(page.locator('#status')).toContainText('Save failed');
 expect((await persistedPosition(page)).x).toBe(before.x-2);
 await page.reload();await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 expect((await persistedPosition(page)).x).toBe(before.x-4);
 await page.reload();await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 expect((await persistedPosition(page)).x).toBe(before.x-4);
});

test('committed sequence advances once per movement and survives reload',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 const sequence=()=>page.evaluate(()=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('jozef-reborn',1);
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('worlds','readonly');
   const get=tx.objectStore('worlds').get('jozef-reborn-world-v2:sequence');
   tx.oncomplete=()=>{db.close();resolve(get.result??0);};
   tx.onabort=()=>{db.close();reject(tx.error);};
  };
 }));
 const before=await sequence();
 const position=await persistedPosition(page);
 await page.locator('[data-move="-1,0"]:visible').first().click();
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 expect(await sequence()).toBeGreaterThan(before);
 const committed=await sequence();
 expect((await persistedPosition(page)).x).toBe(position.x-1);
 await page.reload();await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 expect(await sequence()).toBe(committed);
 expect((await persistedPosition(page)).x).toBe(position.x-1);
});

test('invalid durable sequence fails closed without replacing saved world',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 await page.locator('[data-move="-1,0"]:visible').first().click();
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 const before=await persistedPosition(page);
 await page.evaluate(()=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('jozef-reborn',1);
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('worlds','readwrite');
   tx.objectStore('worlds').put(-1,'jozef-reborn-world-v2:sequence');
   tx.oncomplete=()=>{db.close();resolve();};
   tx.onabort=()=>{db.close();reject(tx.error);};
  };
 }));
 await page.reload();
 await expect(page.locator('#status')).toContainText('Invalid journal sequence');
 expect(await persistedPosition(page)).toEqual(before);
});


test('valid-looking sequence corruption is rejected against committed journal checksum',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 await page.locator('[data-move="-1,0"]:visible').first().click();
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 const before=await persistedPosition(page);
 await page.evaluate(()=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('jozef-reborn',1);
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('worlds','readwrite'),store=tx.objectStore('worlds');
   const get=store.get('jozef-reborn-world-v2:sequence');
   get.onsuccess=()=>store.put(get.result+1,'jozef-reborn-world-v2:sequence');
   tx.oncomplete=()=>{db.close();resolve();};
   tx.onabort=()=>{db.close();reject(tx.error);};
  };
 }));
 await page.reload();
 await expect(page.locator('#status')).toContainText('checkpoint mismatch');
 expect(await persistedPosition(page)).toEqual(before);
});


test('historical version-one committed journal remains readable and upgrades on next command',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 await page.locator('[data-move="-1,0"]:visible').first().click();
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 const before=await persistedPosition(page);
 await page.evaluate(async()=>{
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('jozef-reborn',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
  const key='jozef-reborn-world-v2:journal';
  const raw=await new Promise((resolve,reject)=>{const r=db.transaction('worlds').objectStore('worlds').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
  const segment=JSON.parse(JSON.parse(raw)[0]);segment.version=1;delete segment.sequence;
  const payload=JSON.stringify(segment);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload))),v=>v.toString(16).padStart(2,'0')).join('');
  await new Promise((resolve,reject)=>{const tx=db.transaction('worlds','readwrite');tx.objectStore('worlds').put(JSON.stringify([payload,hash]),key);tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);});
  db.close();
 });
 await page.reload();await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 expect(await persistedPosition(page)).toEqual(before);
 await page.locator('[data-move="1,0"]:visible').first().click();
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 expect((await persistedPosition(page)).x).toBe(before.x+1);
});
test('quota failure during checkpoint finalization preserves accepted command for reload',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 const before=await persistedPosition(page);
 await page.evaluate(()=>{
  const original=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...args){
   if(this.name==='worlds'&&args[1]==='jozef-reborn-world-v2')throw new DOMException('Injected quota exhaustion','QuotaExceededError');
   return original.apply(this,args);
  };
 });
 await page.locator('[data-move="-1,0"]:visible').first().click();
 await expect(page.locator('#status')).toContainText('Save failed');
 expect(await persistedPosition(page)).toEqual(before);
 await page.reload();await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 expect((await persistedPosition(page)).x).toBe(before.x-1);
 await page.reload();await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 expect((await persistedPosition(page)).x).toBe(before.x-1);
});


test('competing recovery sessions cannot execute the same accepted command twice',async({page,context})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 const before=await persistedPosition(page);
 await page.evaluate(()=>{
  const original=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...args){
   if(this.name==='worlds'&&args[1]==='jozef-reborn-world-v2')throw new DOMException('Injected interruption','AbortError');
   return original.apply(this,args);
  };
 });
 await page.locator('[data-move="-1,0"]:visible').first().click();
 await expect(page.locator('#status')).toContainText('Save failed');
 const other=await context.newPage();
 await Promise.all([page.reload(),other.goto('http://127.0.0.1:8080/?frontier=0')]);
 await expect.poll(async()=>(await persistedPosition(page)).x).toBe(before.x-1);
 await other.close();
 await page.reload();await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 expect((await persistedPosition(page)).x).toBe(before.x-1);
});


test('quota exhaustion during admission never creates a durable command',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 const before=await persistedPosition(page);
 await page.evaluate(()=>{
  const original=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...args){
   if(this.name==='worlds'&&args[1]==='jozef-reborn-world-v2:pending')throw new DOMException('Injected admission quota','QuotaExceededError');
   return original.apply(this,args);
  };
 });
 await page.locator('[data-move="-1,0"]:visible').first().click();
 await expect(page.locator('#status')).toContainText('Save failed');
 expect(await persistedPosition(page)).toEqual(before);
 await page.reload();await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 expect(await persistedPosition(page)).toEqual(before);
});


for(const legacyVersion of [1,2]){
 test('historical pending journal v'+legacyVersion+' recovers exactly once',async({page})=>{
  await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
  await expect(page.locator('#inventory')).toContainText('Earth');
  const before=await persistedPosition(page);
  await page.evaluate(()=>{
   const original=IDBObjectStore.prototype.put;
   IDBObjectStore.prototype.put=function(...args){
    if(this.name==='worlds'&&args[1]==='jozef-reborn-world-v2')throw new DOMException('Injected interruption','AbortError');
    return original.apply(this,args);
   };
  });
  await page.locator('[data-move="-1,0"]:visible').first().click();
  await expect(page.locator('#status')).toContainText('Save failed');
  await page.evaluate(async(version)=>{
   const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('jozef-reborn',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
   const key='jozef-reborn-world-v2:pending';
   const raw=await new Promise((resolve,reject)=>{const r=db.transaction('worlds').objectStore('worlds').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
   const queue=JSON.parse(JSON.parse(raw)[0]);
   if(queue.entries.length!==1)throw Error('Expected single staged command');
   let legacy;
   if(version===1)legacy=queue.entries[0];
   else {
    const payload=JSON.stringify({version:2,entries:queue.entries});
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload))),v=>v.toString(16).padStart(2,'0')).join('');
    legacy=JSON.stringify([payload,hash]);
   }
   if(version===1){
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(legacy))),v=>v.toString(16).padStart(2,'0')).join('');
    legacy=JSON.stringify([legacy,hash]);
   }
   await new Promise((resolve,reject)=>{const tx=db.transaction('worlds','readwrite');tx.objectStore('worlds').put(legacy,key);tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);});
   db.close();
  },legacyVersion);
  await page.reload();await enableDirections(page);
  await expect(page.locator('#inventory')).toContainText('Earth');
  expect((await persistedPosition(page)).x).toBe(before.x-1);
  await page.reload();await enableDirections(page);
  await expect(page.locator('#inventory')).toContainText('Earth');
  expect((await persistedPosition(page)).x).toBe(before.x-1);
 });
}


test('deterministic recovery matrix covers every batch boundary and segment rotation',async({page})=>{
 test.setTimeout(600000);
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 const results=await page.evaluate(async()=>{
  const {openWorldDB,openSession}=await import('/packages/persistence/indexed.js');
  const {Runtime}=await import('/packages/runtime/index.js');
  const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const {segmentLimit}=await import('/packages/runtime/replay.js');
  const db=await openWorldDB(),other=await openWorldDB();
  const original=IDBObjectStore.prototype.put;
  const outcomes=[];
  const read=async(key)=>new Promise((resolve,reject)=>{
   const tx=db.transaction('worlds'),store=tx.objectStore('worlds');
   const requests=['',':journal',':sequence',':pending'].map(s=>store.get(key+s));
   tx.oncomplete=()=>resolve(requests.map(r=>r.result));tx.onabort=()=>reject(tx.error);
  });
  try{
   for(const warmup of [0,segmentLimit-2]){
    for(let cut=0;cut<=32;cut++){
     const key='jw110-matrix-'+warmup+'-'+cut;
     const runtime=new Runtime(createPhysicalWorld(17));runtime.start();
     const session=await openSession(db,key,()=>runtime.save());
     const prepare=(id)=>{const input={type:'move',id,actor:'p1',dx:0,dz:0,revision:runtime.revision};input.dx=runtime.revision%2===0?1:-1;return {raw:runtime.dispatchPrepared(input).raw,input};};
     for(let i=0;i<warmup;i++){const item=prepare('warm-'+i);await session.commit(item.raw,item.input);}
     const batch=Array.from({length:32},(_,i)=>prepare('batch-'+i));
     const baseline=await read(key);
     let writes=0,interrupted=false;
     IDBObjectStore.prototype.put=function(...args){
      if(this.name==='worlds'&&args[1]===key&&writes++===cut){interrupted=true;throw new DOMException('Injected boundary','AbortError');}
      return original.apply(this,args);
     };
     try{await session.commitBatch(batch);}catch(e){if(!interrupted)throw e;}
     finally{IDBObjectStore.prototype.put=original;}
     const partial=await read(key);
     if(partial[2]!==baseline[2]+cut)throw Error('Unexpected committed prefix '+cut);
     // Freeze the first recovery after its snapshot read, before journal validation.
     const subtle=crypto.subtle,hash=subtle.digest;
     let release,entered;
     const gate=new Promise(r=>{release=r;}),ready=new Promise(r=>{entered=r;});
     subtle.digest=function(...args){subtle.digest=hash;entered();return gate.then(()=>hash.apply(subtle,args));};
     const missing=()=>{throw Error('Missing checkpoint');};
     const first=openSession(db,key,missing);
     let second;
     try{await ready;second=await openSession(other,key,missing);}
     finally{subtle.digest=hash;release();}
     const recovered=[await first,second];
     const final=await read(key);
     if(final[0]!==batch[31].raw||final[2]!==baseline[2]+32||final[3]!==undefined)throw Error('Incorrect recovered checkpoint '+cut);
     if(recovered.some(s=>JSON.stringify(s.world)!==JSON.stringify(JSON.parse(final[0]))))throw Error('Recovery session disagreement');
     const segment=JSON.parse(JSON.parse(final[1])[0]);
     if(segment.events.length!==(warmup+32>segmentLimit?warmup+32-segmentLimit:warmup+32))throw Error('Unexpected segment rotation');
     outcomes.push({warmup,cut,sequence:final[2]});
    }
   }
  }finally{IDBObjectStore.prototype.put=original;db.close();other.close();}
  return outcomes;
 });
 expect(results).toHaveLength(66);
});


test('simultaneous distinct admissions from same checkpoint preserve exactly one winner',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 const result=await page.evaluate(async()=>{
  const {openWorldDB,openSession,readCheckpoint}=await import('/packages/persistence/indexed.js');
  const {Runtime}=await import('/packages/runtime/index.js');
  const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const db=await openWorldDB(),other=await openWorldDB(),key='jw110-admission-race';
  try{
   const initial=new Runtime(createPhysicalWorld(17));initial.start();
   const a=await openSession(db,key,()=>initial.save());
   const b=await openSession(other,key,()=>{throw Error('Missing checkpoint');});
   const prepare=(session,id,dx)=>{
    const r=new Runtime(session.world);r.start();
    const input={type:'move',id,actor:'p1',dx,dz:0,revision:r.revision};
    return {raw:r.dispatchPrepared(input).raw,input};
   };
   const left=prepare(a,'race-left',-1),right=prepare(b,'race-right',1);
   const results=await Promise.allSettled([a.commitBatch([left]),b.commitBatch([right])]);
   const winner=results.findIndex(r=>r.status==='fulfilled');
   if(results.filter(r=>r.status==='fulfilled').length!==1)throw Error('Expected exactly one successful admission');
   const final=await readCheckpoint(db,key);
   const expected=JSON.parse(winner===0?left.raw:right.raw);
   if(JSON.stringify(final)!==JSON.stringify(expected))throw Error('Winner checkpoint mismatch');
   const reopened=await openSession(other,key,()=>{throw Error('Missing checkpoint');});
   if(JSON.stringify(reopened.world)!==JSON.stringify(expected))throw Error('Unexpected pending loser');
   return winner;
  }finally{db.close();other.close();}
 });
 expect([0,1]).toContain(result);
});


test('recovery reconciles an intermediate competing prefix across elapsed tick rotation',async({page})=>{
 test.setTimeout(180000);
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await page.evaluate(async()=>{
  const {openWorldDB,openSession}=await import('/packages/persistence/indexed.js');
  const {Runtime}=await import('/packages/runtime/index.js');
  const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const {tickLimit}=await import('/packages/runtime/replay.js');
  const db=await openWorldDB(),other=await openWorldDB(),key='jw110-tick-prefix';
  const original=IDBObjectStore.prototype.put,subtle=crypto.subtle,hash=subtle.digest;
  const read=()=>new Promise((resolve,reject)=>{
   const tx=db.transaction('worlds'),s=tx.objectStore('worlds');
   const rs=['',':journal',':sequence',':pending'].map(k=>s.get(key+k));
   tx.oncomplete=()=>resolve(rs.map(r=>r.result));tx.onabort=()=>reject(tx.error);
  });
  const missing=()=>{throw Error('Missing checkpoint');};
  let release;
  try{
   const r=new Runtime(createPhysicalWorld(17));r.start();
   const session=await openSession(db,key,()=>r.save());
   const advance=(n)=>{for(let i=0;i<n;i++)r.advance(50);return {raw:r.save(),input:null};};
   const warm=advance(tickLimit-2);await session.commit(warm.raw);
   const batch=Array.from({length:4},()=>advance(1));
   const baseline=await read();
   IDBObjectStore.prototype.put=function(...args){if(this.name==='worlds'&&args[1]===key)throw new DOMException('Initial interruption','AbortError');return original.apply(this,args);};
   try{await session.commitBatch(batch);throw Error('Expected interruption');}catch(e){if(e.name!=='AbortError')throw e;}
   finally{IDBObjectStore.prototype.put=original;}
   let entered;
   const gate=new Promise(r=>{release=r;}),ready=new Promise(r=>{entered=r;});
   subtle.digest=function(...args){subtle.digest=hash;entered();return gate.then(()=>hash.apply(subtle,args));};
   const first=openSession(db,key,missing);
   await ready;
   let writes=0;
   IDBObjectStore.prototype.put=function(...args){if(this.name==='worlds'&&args[1]===key&&writes++===3)throw new DOMException('Intermediate interruption','AbortError');return original.apply(this,args);};
   try{await openSession(other,key,missing);throw Error('Expected intermediate interruption');}catch(e){if(e.name!=='AbortError')throw e;}
   finally{IDBObjectStore.prototype.put=original;}
   const partial=await read();
   if(partial[2]!==baseline[2]+3||partial[0]!==batch[2].raw||!partial[3])throw Error('Incorrect intermediate prefix');
   release();
   const recovered=await first,final=await read();
   if(final[0]!==batch[3].raw||final[2]!==baseline[2]+4||final[3]!==undefined)throw Error('Incorrect final recovery');
   if(JSON.stringify(recovered.world)!==JSON.stringify(JSON.parse(final[0])))throw Error('Recovered world mismatch');
   const segment=JSON.parse(JSON.parse(final[1])[0]);
   if(segment.base!==batch[1].raw||segment.events.length!==2)throw Error('Elapsed tick rotation mismatch');
  }finally{release?.();subtle.digest=hash;IDBObjectStore.prototype.put=original;db.close();other.close();}
 });
});


test('JW120 character pose respects blocked movement, clock discontinuities and reduced motion',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await page.evaluate(async()=>{
  const {gait}=await import('/game/motion.js');
  const p={x:0,y:0,z:0},q={x:1,y:0,z:0},r={x:2,y:0,z:0};
  const g=gait(),check=(condition,message)=>{if(!condition)throw Error(message);};
  check(!g.sample(p,0,false).moving,'initial pose');
  check(!g.sample(p,50,false).moving,'blocked movement must not animate');
  check(g.sample(q,100,false).moving,'accepted step must animate');
  const mid=g.sample(q,195,false);check(mid.visual.x>0&&mid.visual.x<1,'interpolation');
  const settled=g.sample(q,300,false);check(!settled.moving&&settled.visual.x===1,'settled pose');
  const suspended=g.sample(r,1500,false);check(!suspended.moving&&suspended.visual.x===2,'suspended clock');
  const reset=g.sample(q,10,false);check(!reset.moving&&reset.visual.x===1,'reset clock');
  const reduced=g.sample(r,20,true);check(!reduced.moving&&reduced.swing===0&&reduced.visual.x===2,'reduced motion');
  check(!g.sample(r,30,false).moving,'no stale animation after preference change');
  const invalid=g.sample(q,NaN,false);check(!invalid.moving&&Number.isFinite(invalid.visual.x),'invalid clock');
 });
});


test('JW120 interrupted and competing canvas gestures cannot admit commands in any perspective',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 const canvas=page.locator('#world');
 for(const label of ['Classic world view','Valley view','First-person world']){
  if(label==='Valley view')await page.locator('#view').click();
  if(label==='First-person world')await page.locator('#explore').click();
  await expect(canvas).toHaveAttribute('aria-label',label);
  const before=await canvas.getAttribute('data-accepted-command');
  await canvas.scrollIntoViewIfNeeded();const b=await canvas.boundingBox();
  await page.mouse.move(b.x+b.width*.5,b.y+b.height*.5);await page.mouse.down();
  await canvas.evaluate(e=>{e.dispatchEvent(new PointerEvent('pointerdown',{pointerId:999,button:0,bubbles:true}));e.dispatchEvent(new PointerEvent('pointerup',{pointerId:999,button:0,bubbles:true}));});
  expect(await canvas.getAttribute('data-accepted-command')).toBe(before);
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.mouse.up();
  expect(await canvas.getAttribute('data-accepted-command')).toBe(before);
  await page.mouse.move(b.x+b.width*.5,b.y+b.height*.5);await page.mouse.down();
  await page.mouse.move(b.x+b.width*.6,b.y+b.height*.5);await page.mouse.up();
  expect(await canvas.getAttribute('data-accepted-command')).toBe(before);
 }
});

test('JW120 perspective transitions preserve committed character position and movement authority',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 const canvas=page.locator('#world');
 for(const label of ['Classic world view','Valley view','First-person world']){
  const before=await persistedPosition(page);
  if(label==='Valley view')await page.locator('#view').click();
  if(label==='First-person world')await page.locator('#explore').click();
  await expect(canvas).toHaveAttribute('aria-label',label);
  expect(await persistedPosition(page)).toEqual(before);
  await page.locator('[data-move="-1,0"]:visible').first().click();
  await expect.poll(async()=>(await persistedPosition(page)).x).toBe(before.x-1);
  await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 }
 const final=await persistedPosition(page);await page.reload();await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');expect(await persistedPosition(page)).toEqual(final);
});


test('JW120 perspective switch cancels captured targeting before command admission',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');await enableDirections(page);
 await expect(page.locator('#inventory')).toContainText('Earth');
 const canvas=page.locator('#world');
 await canvas.scrollIntoViewIfNeeded();
 const b=await canvas.boundingBox();
 const before=await canvas.getAttribute('data-accepted-command');
 await page.mouse.move(b.x+b.width*.5,b.y+b.height*.5);await page.mouse.down();
 await page.locator('#view').evaluate(e=>e.click());
 await expect(canvas).toHaveAttribute('aria-label','Valley view');
 await page.mouse.up();
 expect(await canvas.getAttribute('data-accepted-command')).toBe(before);
 await page.locator('#explore').click();
 await expect(canvas).toHaveAttribute('aria-label','First-person world');
 const c=await canvas.boundingBox();
 await page.mouse.move(c.x+c.width*.5,c.y+c.height*.5);await page.mouse.down();
 await page.locator('#view').evaluate(e=>e.click());await page.mouse.up();
 expect(await canvas.getAttribute('data-accepted-command')).toBe(before);
});

 test('JW130 pause menu contains focus and exposes accessible movement alternatives',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 await expect(page.locator('#inventory')).toContainText('Earth');
 await expect(page.locator('[data-move]').first()).toBeHidden();
 await page.locator('#hud-menu').click();
 await expect(page.locator('#hud-panel')).toBeVisible();
 await expect(page.locator('#hud-close')).toBeFocused();
 const before=await persistedPosition(page);
 await page.keyboard.press('ArrowLeft');
 expect(await persistedPosition(page)).toEqual(before);
 await page.locator('#hud-access').click();
 await page.locator('#hud-objectives').click();
 await page.keyboard.press('Escape');
 await expect(page.locator('#hud-panel')).toBeHidden();
 await expect(page.locator('#hud-menu')).toBeFocused();
 await expect(page.locator('[data-move]').first()).toBeVisible();
 await expect(page.locator('#quest')).toBeHidden();
 });

test('JW130 dedicated perspective selection survives orientation change without moving actor',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 await expect(page.locator('#inventory')).toContainText('Earth');
 const before=await persistedPosition(page);
 for(const [id,label] of [['hud-valley','Valley view'],['hud-first','First-person world'],['hud-classic','Classic world view']]){
  await page.locator('#hud-menu').click();await page.locator('#'+id).click();
  await expect(page.locator('#world')).toHaveAttribute('aria-label',label);
  await page.setViewportSize({width:844,height:390});
  await expect.poll(()=>page.locator('#world').evaluate(e=>e.width>e.height)).toBe(true);
  await page.setViewportSize({width:390,height:844});
  await expect.poll(()=>page.locator('#world').evaluate(e=>e.width<e.height)).toBe(true);
 }
 expect(await persistedPosition(page)).toEqual(before);
});

// Synthetic independent pointer streams exercise ownership and cancellation on both engines.
test('JW130 concurrent movement and camera pointers cancel independently',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 await expect(page.locator('#inventory')).toContainText('Earth');
 await page.locator('#explore').click();
 const before=await persistedPosition(page);
 await page.evaluate(()=>{
  const pad=document.querySelector('#joystick'),canvas=document.querySelector('#world');
  for(const el of [pad,canvas]){const held=new Set();el.setPointerCapture=id=>held.add(id);el.hasPointerCapture=id=>held.has(id);el.releasePointerCapture=id=>held.delete(id);}
  const p=pad.getBoundingClientRect(),c=canvas.getBoundingClientRect();
  const emit=(el,type,id,x,y)=>el.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',button:0,bubbles:true,clientX:x,clientY:y}));
  emit(pad,'pointerdown',11,p.left+p.width*.2,p.top+p.height*.5);
  emit(canvas,'pointerdown',22,c.left+c.width*.5,c.top+c.height*.5);
  emit(canvas,'pointermove',22,c.left+c.width*.7,c.top+c.height*.5);
  emit(canvas,'pointercancel',22,c.left+c.width*.7,c.top+c.height*.5);
  emit(pad,'pointerup',11,p.left+p.width*.2,p.top+p.height*.5);
 });
 await expect.poll(async()=>(await persistedPosition(page)).z).toBe(before.z+1);
 expect((await persistedPosition(page)).x).toBe(before.x);
 const committed=await persistedPosition(page);
 await page.waitForTimeout(600);
 expect(await persistedPosition(page)).toEqual(committed);
 await expect(page.locator('#inventory')).toContainText('Earth 0');
});


test('JW130 keyboard movement resumes after pause focus restoration',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 await expect(page.locator('#inventory')).toContainText('Earth');
 const before=await persistedPosition(page);
 await page.locator('#hud-menu').click();
 await expect(page.locator('#hud-close')).toBeFocused();
 await page.keyboard.press('ArrowLeft');
 expect(await persistedPosition(page)).toEqual(before);
 await page.keyboard.press('Escape');
 await expect(page.locator('#hud-menu')).toBeFocused();
 await page.keyboard.press('ArrowLeft');
 await expect.poll(async()=>(await persistedPosition(page)).x).toBe(before.x-1);
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 await page.keyboard.press('d');
 await expect.poll(async()=>(await persistedPosition(page)).x).toBe(before.x);
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
});


test('JW130 repeated overlay and orientation transitions cancel captured terrain input',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 await expect(page.locator('#inventory')).toContainText('Earth');
 const canvas=page.locator('#world');
 const before=await persistedPosition(page);
 const accepted=await canvas.getAttribute('data-accepted-command');
 for(let i=0;i<6;i++){
  const b=await canvas.boundingBox();
  await page.mouse.move(b.x+b.width*.5,b.y+b.height*.5);
  await page.mouse.down();
  await page.setViewportSize(i%2===0?{width:844,height:390}:{width:390,height:844});
  await expect.poll(()=>canvas.evaluate(e=>e.width>e.height)).toBe(i%2===0);
  await page.locator('#hud-menu').evaluate(e=>e.click());
  await expect(page.locator('#hud-panel')).toBeVisible();
  await page.mouse.up();
  await page.keyboard.press('ArrowLeft');
  await page.locator(['#hud-valley','#hud-first','#hud-classic'][i%3]).click();
  await expect(page.locator('#hud-panel')).toBeHidden();
  expect(await canvas.getAttribute('data-accepted-command')).toBe(accepted);
  expect(await persistedPosition(page)).toEqual(before);
 }
});


test('JW150 native Chromium two-contact movement and camera interruption',async({browser,browserName})=>{
 test.skip(browserName!=='chromium','Native CDP touch injection is Chromium-only; physical WebKit remains a release gate');
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 try{
  const page=await context.newPage(),cdp=await context.newCDPSession(page);
  await page.goto('http://127.0.0.1:8080/?frontier=0');
  await expect(page.locator('#inventory')).toContainText('Earth');
  await page.locator('#explore').click();
  const pad=page.locator('#joystick'),canvas=page.locator('#world');
  const p=await pad.boundingBox(),c=await canvas.boundingBox();
  const movement={id:1,x:p.x+p.width*.2,y:p.y+p.height*.5};
  const camera={id:2,x:c.x+c.width*.5,y:c.y+c.height*.5};
  const before=await persistedPosition(page);
  await page.evaluate(()=>{window.__touchEvidence=[];document.addEventListener('pointerdown',e=>window.__touchEvidence.push({trusted:e.isTrusted,type:e.pointerType,target:e.target.id}),true);});
  const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  await send('touchStart',[movement]);
  await expect.poll(async()=>(await persistedPosition(page)).z).toBeGreaterThan(before.z);
  expect((await persistedPosition(page)).x).toBe(before.x);
  await send('touchStart',[movement,camera]);
  // A quarter turn makes screen-left world west; keep the first contact held.
  const xBeforeTurn=(await persistedPosition(page)).x;
  await send('touchMove',[movement,{...camera,x:camera.x+c.width*Math.PI/8}]);
  await expect.poll(async()=>(await persistedPosition(page)).x).toBeLessThan(xBeforeTurn);
  const evidence=await page.evaluate(()=>window.__touchEvidence);
  expect(evidence).toEqual(expect.arrayContaining([{trusted:true,type:'touch',target:'joystick'},{trusted:true,type:'touch',target:'world'}]));
  await page.setViewportSize({width:844,height:390});
  await expect.poll(()=>canvas.evaluate(e=>e.width>e.height)).toBe(true);
  await send('touchCancel',[]);
  await expect.poll(()=>pad.evaluate(e=>e.style.getPropertyValue('--jx'))).toBe('0px');
  await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
  const stopped=await persistedPosition(page);
  await page.waitForTimeout(650);
  expect(await persistedPosition(page)).toEqual(stopped);
  await expect(page.locator('#inventory')).toContainText('Earth 0');
 }finally{await context.close();}
});


async function persistedWorld(page){
 return page.evaluate(()=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('jozef-reborn',1);
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{const db=req.result,tx=db.transaction('worlds','readonly'),get=tx.objectStore('worlds').get('jozef-reborn-world-v2');
   get.onsuccess=()=>resolve(JSON.parse(get.result));get.onerror=()=>reject(get.error);tx.oncomplete=()=>db.close();};
 }));
}
for(const [view,expectedOffset] of [['classic',{x:0,y:-1,z:0}],['valley',{x:1,y:0,z:0}]]){
 test('JW150 independent committed terrain coordinate '+view,async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('http://127.0.0.1:8080/?frontier=0');
  await expect(page.locator('#inventory')).toContainText('Earth 0');
  const before=await persistedWorld(page),p=before.entities.p1.position;
  const target={x:p.x+expectedOffset.x,y:p.y+expectedOffset.y,z:p.z+expectedOffset.z};
  if(view==='valley')await page.locator('#view').click();
  const canvas=page.locator('#world');
  await page.setViewportSize({width:844,height:390});
  await expect.poll(()=>canvas.evaluate(e=>e.width>e.height)).toBe(true);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const position=await canvas.evaluate((e,view)=>{
   const x=view==='classic'?(Math.floor(Math.ceil(e.width/32)/2)+.5)*32:e.width/2+19;
   const y=view==='classic'?(Math.floor(Math.ceil(e.height/32)/2)+1.5)*32:e.height/2+8;
   return {x:x*e.clientWidth/e.width,y:y*e.clientHeight/e.height};
  },view);
  await canvas.click({position});
  await expect(page.locator('#inventory')).toContainText('Earth 1');
  const after=await persistedWorld(page);
  const material=await page.evaluate(async({before,after,target})=>{
   const {voxel}=await import('/packages/world-kernel/index.js');
   return [voxel(before,target),voxel(after,target)];
  },{before,after,target});
  expect(material).toEqual(['dirt',null]);
  const added=Object.keys(after.receipts).filter(id=>!Object.hasOwn(before.receipts,id));
  expect(added).toHaveLength(1);
  expect(JSON.parse(after.receipts[added[0]])).toEqual(['p1','mine',target.x,target.y,target.z,null,before.revision]);
  expect(after.revision).toBe(before.revision+1);
 });
}


test('JW150 first-person committed target matches fixed west-facing spawn fixture',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 await expect(page.locator('#inventory')).toContainText('Earth 0');
 const before=await persistedWorld(page),p=before.entities.p1.position;
 const target={x:p.x-1,y:p.y,z:p.z};
 await page.locator('#explore').click();
 const canvas=page.locator('#world');
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const box=await canvas.boundingBox();
 await canvas.click({position:{x:box.width*.5,y:box.height*485/544}});
 await expect(page.locator('#inventory')).toContainText('Earth 1');
 const after=await persistedWorld(page);
 const added=Object.keys(after.receipts).filter(id=>!Object.hasOwn(before.receipts,id));
 expect(added).toHaveLength(1);
 expect(JSON.parse(after.receipts[added[0]])).toEqual(['p1','mine',target.x,target.y,target.z,null,before.revision]);
 expect(after.revision).toBe(before.revision+1);
});

test('JW150 interrupted accepted command survives page closure and recovers once',async({page,context})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 await expect(page.locator('#inventory')).toContainText('Earth');
 const before=await persistedWorld(page);
 await page.evaluate(()=>{
  const original=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...args){
   if(this.name==='worlds'&&args[1]==='jozef-reborn-world-v2'){
    this.transaction.abort();throw new DOMException('Interrupted finalization','AbortError');
   }
   return original.apply(this,args);
  };
 });
 await page.keyboard.press('ArrowLeft');
 await expect(page.locator('#status')).toContainText('Save failed');
 const id=await page.locator('#world').getAttribute('data-accepted-command');
 expect(id).toMatch(/^[a-f0-9]{32}$/);
 expect((await persistedWorld(page)).revision).toBe(before.revision);
 await page.close();
 const recovered=await context.newPage();
 await recovered.goto('http://127.0.0.1:8080/?frontier=0');
 await expect(recovered.locator('#inventory')).toContainText('Earth');
 const after=await persistedWorld(recovered);
 expect(after.revision).toBe(before.revision+1);
 expect(after.entities.p1.position.x).toBe(before.entities.p1.position.x-1);
 expect(Object.keys(after.receipts).filter(key=>!Object.hasOwn(before.receipts,key))).toEqual([id]);
 await recovered.reload();
 await expect(recovered.locator('#inventory')).toContainText('Earth');
 const again=await persistedWorld(recovered);
 expect(again.revision).toBe(after.revision);
 expect(again.receipts).toEqual(after.receipts);
});


test('JW150 Chromium lifecycle freeze preserves accepted journal across replacement',async({page,context,browserName})=>{
 test.skip(browserName!=='chromium','CDP lifecycle freeze is Chromium-only');
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 await expect(page.locator('#inventory')).toContainText('Earth');
 const before=await persistedWorld(page);
 await page.evaluate(()=>{
  const original=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...args){
   if(this.name==='worlds'&&args[1]==='jozef-reborn-world-v2'){
    this.transaction.abort();throw new DOMException('Interrupted finalization','AbortError');
   }
   return original.apply(this,args);
  };
 });
 await page.keyboard.press('ArrowLeft');
 await expect(page.locator('#status')).toContainText('Save failed');
 const id=await page.locator('#world').getAttribute('data-accepted-command');
 expect(id).toMatch(/^[a-f0-9]{32}$/);
 const cdp=await context.newCDPSession(page);
 await cdp.send('Page.setWebLifecycleState',{state:'frozen'});
 try{
  const replacement=await context.newPage();
  await replacement.goto('http://127.0.0.1:8080/?frontier=0');
  await expect(replacement.locator('#inventory')).toContainText('Earth');
  const recovered=await persistedWorld(replacement);
  expect(recovered.revision).toBe(before.revision+1);
  expect(recovered.entities.p1.position.x).toBe(before.entities.p1.position.x-1);
  expect(Object.keys(recovered.receipts).filter(key=>!Object.hasOwn(before.receipts,key))).toEqual([id]);
  await cdp.send('Page.setWebLifecycleState',{state:'active'});
  await page.close();
  await replacement.reload();
  await expect(replacement.locator('#inventory')).toContainText('Earth');
  const final=await persistedWorld(replacement);
  expect(final.revision).toBe(recovered.revision);
  expect(final.receipts).toEqual(recovered.receipts);
 }finally{if(!page.isClosed())await cdp.send('Page.setWebLifecycleState',{state:'active'});}
});


test('JW150 aborted admission never becomes an accepted command after replacement',async({page,context})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 await expect(page.locator('#inventory')).toContainText('Earth');
 const before=await persistedWorld(page);
 await page.evaluate(()=>{
  const original=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(...args){
   if(this.name==='worlds'&&args[1]==='jozef-reborn-world-v2:pending'){
    this.transaction.abort();throw new DOMException('Interrupted admission','AbortError');
   }
   return original.apply(this,args);
  };
 });
 await page.keyboard.press('ArrowLeft');
 await expect(page.locator('#status')).toContainText('Save failed');
 expect(await page.locator('#world').getAttribute('data-accepted-command')).toBeNull();
 expect((await persistedWorld(page)).receipts).toEqual(before.receipts);
 await page.close();
 const replacement=await context.newPage();
 await replacement.goto('http://127.0.0.1:8080/?frontier=0');
 await expect(replacement.locator('#inventory')).toContainText('Earth');
 const recovered=await persistedWorld(replacement);
 expect(recovered.revision).toBe(before.revision);
 expect(recovered.receipts).toEqual(before.receipts);
 expect(recovered.entities.p1.position).toEqual(before.entities.p1.position);
 await replacement.keyboard.press('ArrowLeft');
 await expect.poll(async()=>(await persistedWorld(replacement)).revision).toBe(before.revision+1);
 const final=await persistedWorld(replacement);
 expect(final.entities.p1.position.x).toBe(before.entities.p1.position.x-1);
 expect(Object.keys(final.receipts).filter(id=>!Object.hasOwn(before.receipts,id))).toHaveLength(1);
});


test('JW150 sustained frame and simulation acceptance budgets',async({page})=>{
 test.setTimeout(60000);
 await page.goto('http://127.0.0.1:8080/?frontier=0&profile=1');
 await expect(page.locator('#inventory')).toContainText('Earth');
 await page.locator('#explore').click();
 const read=async()=>JSON.parse(await page.locator('#profile').textContent());
 await expect.poll(async()=>(await read()).budgets?.frameP95.samples??0,{timeout:40000}).toBeGreaterThanOrEqual(120);
 const report=await read();report.certificationTier=require('./performance-gate.cjs').tier;
 // Retain stage/camera timings and sample counts on passing and failing runs.
 // This separates synchronous drawing cost from browser scheduling evidence.
 const environment=await page.evaluate(()=>({userAgent:navigator.userAgent,
  viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},
  canvas:{width:document.querySelector('#world').width,height:document.querySelector('#world').height}}));
 const reportPath=test.info().outputPath('frame-budget-report.json');
 await require('node:fs/promises').writeFile(reportPath,JSON.stringify({environment,report},null,2));
 await test.info().attach('frame-budget-report',{path:reportPath,contentType:'application/json'});
 require('./performance-gate.cjs').assertFrameGate(report);
 expect(report.failures).toBe(0);
 expect(report.losses).toBe(0);
 expect(report.frame.windowCount).toBeLessThanOrEqual(512);
 expect(report.renderResources.samples).toBeGreaterThan(0);
 expect(report.renderResources.status,JSON.stringify(report.renderResources)).toBe('pass');
 expect(report.renderResources.bytes).toBeGreaterThan(0);
});


test('JW150 contextual construction reflects committed resources and survives orientation',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 await expect(page.locator('#inventory')).toContainText('Earth 0');
 await page.locator('#hud-menu').click();
 await expect(page.locator('#hud-earth')).toBeDisabled();
 await expect(page.locator('#hud-stone')).toBeDisabled();
 await expect(page.locator('#hud-mine')).toHaveAttribute('aria-pressed','true');
 await page.locator('#hud-close').click();
 const canvas=page.locator('#world');
 await canvas.click({position:await canvas.evaluate(e=>({x:(Math.floor(Math.ceil(e.width/32)/2)+.5)*32*e.clientWidth/e.width,y:(Math.floor(Math.ceil(e.height/32)/2)+1.5)*32*e.clientHeight/e.height}))});
 await expect(page.locator('#inventory')).toContainText('Earth 1');
 await page.locator('#hud-menu').click();
 await expect(page.locator('#hud-earth')).toBeEnabled();
 await expect(page.locator('#hud-stone')).toBeDisabled();
 await page.locator('#hud-earth').click();
 await expect(page.locator('#hud-earth')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#hud-build-note')).toContainText('valid adjacent surface');
 await page.setViewportSize({width:844,height:390});
 await expect(page.locator('#hud-earth')).toHaveAttribute('aria-pressed','true');
 await page.locator('#hud-close').click();
 await expect(page.locator('#mode')).toHaveText('Build earth');
 await expect(page.locator('#hud-panel')).toBeHidden();
});
