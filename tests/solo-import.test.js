import test from 'node:test';
import assert from 'node:assert/strict';
import {openSession,replaceCheckpoint,readImportBackup} from '../.typed-build/packages/persistence/indexed.js';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {restore} from '../.typed-build/packages/runtime/snapshot.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';

// Serialized transaction fixture. Writes are staged in a private map until
// completion; abort never publishes them. Real IndexedDB covered in browser.
class MemoryDB {
 data=new Map();
 beforeWrite;
 transaction(name,mode){
  assert.equal(name,'worlds');
  const requests=[];
  let working,aborted=false;
  const tx={
   objectStore:()=>({
    get(key){const req={};requests.push([key,req]);return req;},
    put(value,key){assert.equal(mode,'readwrite');working.set(key,value);},
    delete(key){assert.equal(mode,'readwrite');working.delete(key);}
   }),
   abort(){aborted=true;}
  };
  queueMicrotask(()=>{
   if(mode==='readwrite'&&this.beforeWrite){const hook=this.beforeWrite;this.beforeWrite=undefined;hook(this.data);}
   working=new Map(this.data);
   for(const [key,req] of requests){req.result=working.get(key);req.onsuccess?.();if(aborted)break;}
   if(aborted)tx.onabort?.();
   else {if(mode==='readwrite')this.data=working;tx.oncomplete?.();}
  });
  return tx;
 }
}
const key='world';
function world(generator=1){return new Runtime(createPhysicalWorld(17,generator)).save();}
function move(raw,id){
 const r=new Runtime(restore(raw));r.start();
 const input={id,type:'move',actor:'p1',revision:r.revision,dx:1,dz:0};
 r.dispatch(input);return {input,raw:r.save()};
}
test('import preserves displaced checkpoint through reopen and later saves, and advances the journal sequence',async()=>{
 const db=new MemoryDB(),initial=world(),session=await openSession(db,key,()=>initial);
 assert.equal(await readImportBackup(db,key),null);
 const later=move(initial,'later');await session.commit(later.raw,later.input);
 const sequence=db.data.get(key+':sequence');
 await replaceCheckpoint(db,key,initial,1);
 assert.equal(db.data.get(key+':sequence'),sequence+1);
 assert.equal(await readImportBackup(db,key),later.raw);
 const reopened=await openSession(db,key,()=>{throw Error('unexpected initialization');});
 assert.equal(new Runtime(reopened.world).save(),initial);
 const next=move(initial,'new');await reopened.commit(next.raw,next.input);
 assert.equal(await readImportBackup(db,key),later.raw);
 const again=await openSession(db,key,()=>initial);
 assert.equal(new Runtime(again.world).save(),next.raw);
});
test('wrong geography leaves all records intact in either direction',async()=>{
 for(const g of [1,2]){
  const db=new MemoryDB();await openSession(db,key,()=>world(g));
  const before=new Map(db.data);
  await assert.rejects(replaceCheckpoint(db,key,world(3-g),g),/Different Valley geography/);
  assert.deepEqual(db.data,before);
 }
});
test('pending durable queue and corrupt journal are never discarded by import',async()=>{
 const db=new MemoryDB(),initial=world();await openSession(db,key,()=>initial);
 db.data.set(key+':pending','durable suffix');
 let before=new Map(db.data);
 await assert.rejects(replaceCheckpoint(db,key,initial,1),/Save pending/);
 assert.deepEqual(db.data,before);
 db.data.delete(key+':pending');db.data.set(key+':journal','bad checksum');
 before=new Map(db.data);
 await assert.rejects(replaceCheckpoint(db,key,initial,1));
 assert.deepEqual(db.data,before);
});
test('a concurrent staging transaction wins against import compare-and-swap',async()=>{
 const db=new MemoryDB(),initial=world();await openSession(db,key,()=>initial);
 const before=new Map(db.data);
 db.beforeWrite=records=>records.set(key+':pending','concurrent durable suffix');
 await assert.rejects(replaceCheckpoint(db,key,initial,1),/World changed in another session/);
 before.set(key+':pending','concurrent durable suffix');
 assert.deepEqual(db.data,before);
});
test('even identical import invalidates the old session writer',async()=>{
 const db=new MemoryDB(),initial=world(),stale=await openSession(db,key,()=>initial);
 await replaceCheckpoint(db,key,initial,1);
 const before=new Map(db.data),next=move(initial,'stale');
 await assert.rejects(stale.commit(next.raw,next.input),/World changed in another session/);
 assert.deepEqual(db.data,before);
});

test('a corrupted recovery copy is never exported as a verified save',async()=>{
 const db=new MemoryDB(),initial=world();await openSession(db,key,()=>initial);
 await replaceCheckpoint(db,key,initial,1);
 db.data.set(key+':import-previous',JSON.stringify([initial,'bad digest']));
 await assert.rejects(readImportBackup(db,key),/checksum mismatch/);
});

test('combined survival journal imports a real harvested world, rejects forged food, and replays regrowth',async()=>{
 const {canonicalSurvival,survivalPosition,foodStock,forageTicks}=await import('../.typed-build/packages/world-kernel/survival.js');
 const base=createPhysicalWorld(17,2),berry=canonicalSurvival(base.seed,'1,1,0'),position=survivalPosition(base,berry);
 const starting={...base,entities:{...base.entities,p1:{...base.entities.p1,position}}};
 const runtime=new Runtime(starting);runtime.start();const initial=runtime.save();
 const input={id:'berry-import',actor:'p1',revision:runtime.revision,type:'forage',node:berry.id};runtime.dispatch(input);
 const harvested=runtime.save(),db=new MemoryDB();
 await openSession(db,key,()=>initial);
 await replaceCheckpoint(db,key,harvested,2);
 assert.equal(await readImportBackup(db,key),initial);
 const session=await openSession(db,key,()=>initial);
 assert.equal(foodStock(session.world.survival,'p1').berries,1);
 const tampered=JSON.parse(harvested);tampered.survival.stock.p1.meals++;
 const before=new Map(db.data);
 await assert.rejects(replaceCheckpoint(db,key,JSON.stringify(tampered),2));
 assert.deepEqual(db.data,before);
 const resumed=new Runtime(session.world);resumed.start();
 for(let i=0;i<forageTicks;i+=5)resumed.advance(Math.min(5,forageTicks-i)*50);
 await session.commit(resumed.save(),null);
 const restored=await openSession(db,key,()=>initial);
 assert.equal(new Runtime(restored.world).save(),resumed.save());
 assert.equal(restored.world.survival.nextRegrowth,null);
 assert.equal(await readImportBackup(db,key),initial);
});

test('nourishment v2 survives import, durable journal replay and a later verified recovery export',async()=>{
 const {canonicalSurvival,survivalPosition,foodStock,nourishment,berryNourishmentTicks}=await import('../.typed-build/packages/world-kernel/survival.js');
 const base=createPhysicalWorld(17,2),berry=canonicalSurvival(base.seed,'1,1,0'),position=survivalPosition(base,berry);
 const starting={...base,entities:{...base.entities,p1:{...base.entities.p1,position}}};
 const r=new Runtime(starting);r.start();const initial=r.save(),db=new MemoryDB();
 const session=await openSession(db,key,()=>initial);
 const forage={id:'berry-nutrition',type:'forage',actor:'p1',revision:r.revision,node:berry.id};r.dispatch(forage);
 await session.commit(r.save(),forage);
 const v1=r.save(),eat={id:'eat-nutrition',type:'eat-food',actor:'p1',revision:r.revision,food:'berries'};r.dispatch(eat);
 await session.commit(r.save(),eat);
 const v2=r.save(),verified=await openSession(db,key,()=>initial);
 assert.equal(new Runtime(verified.world).save(),v2);
 // Import the displaced v1 checkpoint; its v2 successor remains downloadable.
 await replaceCheckpoint(db,key,v1,2);
 assert.equal(await readImportBackup(db,key),v2);
 assert.equal(new Runtime((await openSession(db,key,()=>initial)).world).save(),v1);
 await replaceCheckpoint(db,key,v2,2);
 const imported=await openSession(db,key,()=>initial),resumed=new Runtime(imported.world);resumed.start();
 assert.equal(foodStock(imported.world.survival,'p1').berries,0);
 assert.equal(nourishment(imported.world,'p1').remaining,berryNourishmentTicks);
 for(let i=0;i<berryNourishmentTicks;i+=5)resumed.advance(Math.min(5,berryNourishmentTicks-i)*50);
 await imported.commit(resumed.save(),null);
 const final=await openSession(db,key,()=>initial);
 assert.equal(new Runtime(final.world).save(),resumed.save());
 assert.equal(nourishment(final.world,'p1').remaining,0);
 assert.equal(await readImportBackup(db,key),v1);
});
