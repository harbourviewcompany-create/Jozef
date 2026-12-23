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
import {initialize,openAuthority,backup,recover,verifiedRecord} from '../.typed-build/server/world.js';
import {playerCommand} from '../.typed-build/server/actions.js';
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

test('Mira conserves shared stock, rejects invalid trades and survives replay',()=>{
 const r=new Runtime(createPhysicalWorld(17)),base=r.save(),journal=[];r.start();
 function act(action){
  const revision=r.snapshot().revision;
  const c={...action,actor:'p1',revision,id:'m'+revision};
  r.dispatch(c);journal.push(event(r.tick,c));
  assert.equal(r.dispatch(c),revision+1);
 }
 const trade=offer=>act({type:'trade',offer});
 assert.throws(()=>trade('invite'));
 settle(act);
 for(let i=0;i<160;i++)r.advance(250);
 act({type:'settle',plan:'feast'});
 trade('invite');
 assert.throws(()=>trade('invite'));
 assert.throws(()=>trade('buy'));
 for(let i=0;i<8;i++)act({type:'move',dx:-1,dz:0});
 assert.throws(()=>trade('sell'));
 trade('buy');
 const w=r.snapshot();
 assert.equal(w.settlement.grain,0);
 assert.equal(w.entities.mira.kind,'citizen');
 assert.equal(w.players.p1.stone,1);
 assert.equal(w.settlement.market.stone,3);
 assert.throws(()=>trade('buy'));
 const malformed=structuredClone(w);
 malformed.settlement.market.grain++;
 assert.throws(()=>restore(JSON.stringify(malformed)),/market/);
 trade('sell');
 assert.equal(r.snapshot().players.p1.stone,0);
 assert.equal(r.snapshot().settlement.grain,2);
 assert.deepEqual(restore(replay(base,journal)),r.snapshot());
});

test('authority controls trade price and recognizes the original buyer after recovery',t=>{
 const dir=mkdtempSync(join(tmpdir(),'market-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const file=join(dir,'world'),world=initialize(file);
 let ms=0,revision=0;
 const host=openAuthority(file,()=>ms,()=>ms);
 function request(action){
  return {version:2,world,expectedActor:'p1',revision,sequence:revision+1,action};
 }
 function act(action){
  const input=request(action);
  assert.equal(host.sync('p1',input).result,'accepted');
  revision++;
  return input;
 }
 settle(act);
 for(let i=0;i<40;i++){ms+=1000;host.pulse();}
 act({type:'settle',plan:'feast'});
 act({type:'trade',offer:'invite'});
 for(let i=0;i<8;i++)act({type:'move',dx:-1,dz:0});
 assert.equal(host.sync('p1',request({type:'trade',offer:'buy',price:0})).result,'invalid');
 const buy=act({type:'trade',offer:'buy'});
 const other={...buy,expectedActor:'p2',sequence:1};
 assert.equal(host.sync('p2',other).result,'conflict');
 backup(file,file+'.archive');host.close();
 recover(file+'.archive',file+'.copy',world);
 const next=openAuthority(file+'.copy',()=>ms,()=>ms);
 const reply=next.sync('p1',buy);
 assert.equal(reply.result,'duplicate');
 const w=JSON.parse(reply.raw);
 assert.equal(w.players.p1.stone,1);
 assert.equal(w.settlement.market.stone,3);
 assert.equal(w.settlement.grain,0);
 next.close();
});

test('mill, opening picnic and timed goal survive replay, long horizons and retries',()=>{
 const r=new Runtime(createPhysicalWorld(17)),base=r.save(),journal=[];r.start();
 function act(action){
  const revision=r.snapshot().revision;
  const c={...action,actor:'p1',revision,id:'v'+revision};
  r.dispatch(c);journal.push(event(r.tick,c));
  assert.equal(r.dispatch(c),revision+1);
 }
 function advance(ticks){for(let i=0;i<ticks;i+=5)r.advance(Math.min(ticks-i,5)*50);}
 settle(act);advance(800);
 act({type:'settle',plan:'feast'});
 act({type:'trade',offer:'invite'});
 const west=()=>act({type:'move',dx:-1,dz:0});
 for(let i=0;i<8;i++)west();
 act({type:'trade',offer:'buy'});
 west();west();
 act({type:'mill'});
 assert.equal(r.snapshot().players.p1.stone,0);
 assert.throws(()=>act({type:'pitch'}));
 const start=r.snapshot();
 advance(320);
 assert.equal(r.snapshot().settlement.mill.flour,2);
 for(let i=0;i<3;i++)west();
 act({type:'pitch'});
 assert.equal(r.snapshot().settlement.mill.flour,0);
 assert.throws(()=>act({type:'pitch'}));
 advance(18);
 act({type:'kick'});
 assert.throws(()=>act({type:'kick'}));
 assert.deepEqual(restore(replay(replay(base,journal.slice(0,32)),journal.slice(32))),r.snapshot());
 advance(25);act({type:'kick'});
 const saved=restore(r.save());
 assert.equal(saved.settlement.mill.pitch.scores.p1.attempts,2);
 assert.equal(saved.settlement.mill.pitch.scores.p1.goals,1);
 saved.settlement.mill.pitch.scores.p1.goals=3;
 assert.throws(()=>restore(JSON.stringify(saved)),/score/);
 const century=100*365*86400*20;
 const direct=grow(start,century);
 let annual=start;
 for(let i=0;i<100;i++)annual=grow(annual,century/100);
 assert.deepEqual(direct,annual);
 assert.equal(direct.settlement.grain,24);
 assert.equal(direct.settlement.mill.flour,4);
 let detail=start;
 for(let i=0;i<5000;i++)detail=grow(detail,1);
 assert.deepEqual(detail,direct);
});

test('simultaneous kicks survive host restart, compaction and a million simulated ticks',t=>{
 const dir=mkdtempSync(join(tmpdir(),'pitch-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const file=join(dir,'world'),world=initialize(file);
 let ms=0,revision=0;
 const sequence={p1:0,p2:0};
 const host=openAuthority(file,()=>ms,()=>ms);
 function act(action,actor='p1',base=revision){
  const intent={action,world,version:2,sequence:++sequence[actor],expectedActor:actor,revision:base};
  const result=host.sync(actor,intent);
  assert.equal(result.result,'accepted',JSON.stringify(intent));
  revision++;
  return intent;
 }
 function advance(seconds){for(let i=0;i<seconds;i++){ms+=1000;host.pulse();}}
 const west={type:'move',dx:-1,dz:0};
 settle(act);advance(40);
 act({type:'settle',plan:'feast'});act({type:'trade',offer:'invite'});
 for(let i=0;i<8;i++)act(west);
 act({type:'trade',offer:'buy'});
 for(let i=0;i<4;i++)act(west);
 act({type:'mill'});advance(16);act(west);act({type:'pitch'});act(west);
 act({type:'home'},'p2');
 for(let i=0;i<11;i++)act(west,'p2');
 let latest;
 for(let i=0;i<64;i++){
  advance(1);
  const base=revision;
  act({type:'kick'},'p1',base);
  latest=act({type:'kick'},'p2',base);
 }
 backup(file,file+'.archive');host.close();
 recover(file+'.archive',file+'.copy',world);
 const copy=openAuthority(file+'.copy',()=>ms,()=>ms);
 const reply=copy.sync('p2',latest);
 assert.equal(reply.result,'duplicate');
 copy.close();
 const before=restore(reply.raw);
 const r=new Runtime(before);r.start();
 for(let i=0;i<200000;i++)r.advance(250);
 const after=restore(r.save());
 assert.equal(after.clock-before.clock,1000000);
 assert.equal(after.settlement.mill.pitch.scores.p1.attempts,64);
 assert.deepEqual(after.settlement.mill.pitch.scores.p2,after.settlement.mill.pitch.scores.p1);
 assert.ok(after.settlement.mill.pitch.scores.p1.goals>0);
 assert.deepEqual(after.settlement,grow(before,1000000).settlement);
 assert.ok(Object.keys(after.receipts).length<=128);
});

test('replay reproduces terrain, inventory, construction and offline harvest at a known restart time',t=>{
 const dir=mkdtempSync(join(tmpdir(),'valley-farm-replay-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const db=join(dir,'world'),id=initialize(db);
 const genesis=join(dir,'genesis'),archive=join(dir,'before-restart');
 backup(db,genesis);
 const host=openAuthority(db,()=>0,()=>1000);
 let revision=0;
 try{
  settle(action=>{
   const input={version:2,world:id,expectedActor:'p1',sequence:revision+1,revision,action};
   assert.equal(host.sync('p1',input).result,'accepted');
   revision++;
  });
  backup(db,archive);
 }finally{host.close();}
 const before=verifiedRecord(archive,id);
 const replayed=new Runtime(verifiedRecord(genesis,id).raw);
 replayed.start();
 for(const entry of before.events){
  const [,rev,tick,actor,sequence,action]=JSON.parse(entry);
  while(replayed.tick<tick)replayed.advance(50);
  replayed.dispatch(playerCommand(action,actor,sequence,rev-1));
 }
 assert.deepEqual(restore(replayed.save()),before.raw);
 const restartTime=17000;
 const expected=grow(replayed.snapshot(),Math.floor((restartTime-before.farmAt)/50));
 assert.equal(expected.settlement.grain,2);
 const dest=join(dir,'restored');
 recover(archive,dest,id);
 for(let i=0;i<2;i++){
  const resumed=openAuthority(dest,()=>0,()=>restartTime);
  try{assert.deepEqual(JSON.parse(resumed.sync('p2').raw),expected);}
  finally{resumed.close();}
 }
});

