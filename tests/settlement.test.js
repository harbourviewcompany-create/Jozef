import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {restore} from '../.typed-build/packages/runtime/snapshot.js';
import {replay,event} from '../.typed-build/packages/runtime/replay.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {grow} from '../.typed-build/packages/world-kernel/settlement.js';
import {registry} from '../.typed-build/packages/world-kernel/content.js';
import {initialize,openAuthority,backup,recover} from '../.typed-build/server/world.js';
import {classicView,terrainView} from '../.typed-build/packages/presentation/projection.js';

function settle(act){
 for(const y of [0,-1,-3])act({type:'mine',position:{x:1,y,z:0}});
 for(let i=0;i<4;i++)act({type:'move',dx:-1,dz:0});
 act({type:'found'});act({type:'light'});
 for(const [x,y] of [[-3,0],[-3,-1],[-3,-2],[-4,-3]])act({type:'mine',position:{x,y,z:0}});
 act({type:'settle',plan:'cottage'});
 act({type:'settle',plan:'field'});
}
test('barley, housing and bread survive journal replay and share both views',()=>{
 const r=new Runtime(createPhysicalWorld(17)),base=r.save(),journal=[];r.start();
 function act(action){
  const revision=r.snapshot().revision;
  const c={...action,actor:'p1',revision,id:'r'+revision};
  r.dispatch(c);journal.push(event(r.tick,c));
  assert.equal(r.dispatch(c),revision+1);
 }
 assert.throws(()=>act({type:'settle',plan:'field'}));
 settle(act);
 const w=r.snapshot();
 assert.equal(w.players.p1.dirt,0);
 assert.equal(w.players.p1.stone,0);
 assert.equal(w.entities.rowan.kind,'citizen');
 for(const view of [classicView(w,'p1'),terrainView(w,'p1')])assert.equal(view.entities.filter(e=>e.id==='rowan').length,1);
 assert.throws(()=>act({type:'settle',plan:'feast'}));
 for(let i=0;i<96;i++)r.advance(250);
 assert.deepEqual(r.snapshot().settlement,grow(w,480).settlement);
 assert.equal(r.snapshot().settlement.grain,3);
 act({type:'settle',plan:'feast'});
 assert.equal(r.snapshot().settlement.grain,0);
 assert.throws(()=>act({type:'settle',plan:'feast'}));
 assert.equal(replay(base,journal),r.save());
 const forged=r.snapshot();forged.settlement.grain++;
 assert.throws(()=>restore(JSON.stringify(forged)));
 const lost=r.snapshot();delete lost.entities.rowan;
 assert.throws(()=>restore(JSON.stringify(lost)));
 assert.equal(grow(w,1e9).settlement.grain,24);
});
test('a host pulse produces food without player requests and backup restores the farmer',t=>{
 const dir=mkdtempSync(join(tmpdir(),'rowan-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const db=join(dir,'world'),world=initialize(db);
 let ms=0,revision=0;
 const host=openAuthority(db,()=>ms,()=>ms);
 settle(action=>{
  const request={action,version:2,world,expectedActor:'p1',sequence:revision+1,revision};
  assert.equal(host.sync('p1',request).result,'accepted');
  assert.equal(host.sync('p1',request).result,'duplicate');revision++;
 });
 for(let i=0;i<16;i++){ms+=500;host.pulse();}
 backup(db,db+'.archive');host.close();
 recover(db+'.archive',db+'.restored',world);
 const next=openAuthority(db+'.restored',()=>ms,()=>ms);
 const w=JSON.parse(next.sync('p2').raw);
 assert.equal(w.settlement.grain,1);
 assert.equal(w.clock,160);
 assert.equal(w.entities.rowan.kind,'citizen');
 next.close();
 ms+=16000;
 for(let i=0;i<2;i++){
  const again=openAuthority(db+'.restored',()=>ms,()=>ms);
  const resumed=JSON.parse(again.sync('p1').raw);
  assert.equal(resumed.settlement.grain,3);
  assert.equal(resumed.clock,160);
  again.close();
 }
});
test('registry rejects unknown, cyclic, duplicate and unsafe costs',()=>{
 const item={id:'house',version:1,label:'Home',cost:{dirt:1,stone:0,grain:0},requires:null};
 for(const definitions of [[item,item],[{...item,requires:'other'}],[{...item,requires:'house'}],[{...item,cost:{...item.cost,dirt:-1}}]])assert.throws(()=>registry(definitions));
});

test('daily, weekly and monthly retention never rotate out the first harvest',async t=>{
 const {rotate}=await import('../.typed-build/server/rotation.js');
 const {readFileSync,readdirSync}=await import('node:fs');
 const dir=mkdtempSync(join(tmpdir(),'history-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const db=join(dir,'world'),world=initialize(db);
 let ms=0,rev=0;
 const a=openAuthority(db,()=>ms,()=>ms);
 function act(action){
  assert.equal(a.sync('p1',{world,version:2,expectedActor:'p1',action,sequence:rev+1,revision:rev++}).result,'accepted');
 }
 settle(act);
 for(let i=0;i<24;i++){ms+=1000;a.pulse();}
 act({type:'settle',plan:'feast'});
 rotate(db,dir,Date.UTC(2020,0,1));
 const history=join(dir,'history',world),first=join(history,'milestones','first-harvest.valley');
 const bytes=readFileSync(first);
 ms+=1000;a.pulse();a.close();
 for(let i=1;i<=26;i++)rotate(db,dir,Date.UTC(2020,i,1));
 for(const [name,count] of [['daily',14],['weekly',8],['monthly',24]])assert.equal(readdirSync(join(history,name)).length,count);
 assert.deepEqual(readFileSync(first),bytes);
 recover(first,db+'.restored',world);
 const b=openAuthority(db+'.restored',()=>ms,()=>ms);
 assert.equal(JSON.parse(b.sync('p2').raw).settlement.plan,'feast');b.close();
});
