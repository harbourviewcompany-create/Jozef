import test from 'node:test';
import assert from 'node:assert/strict';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {canonicalSurvival,survivalPosition,forageTicks,milkTicks,foodStock,localSurvival,nourishment,canEat,berryNourishmentTicks,rationNourishmentTicks} from '../.typed-build/packages/world-kernel/survival.js';
import {site} from '../.typed-build/packages/world-kernel/founding.js';
import {plot} from '../.typed-build/packages/world-kernel/settlement.js';
import {writeEdit} from '../.typed-build/packages/world-kernel/spatial.js';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {encode,restore} from '../.typed-build/packages/runtime/snapshot.js';
import {replay,event} from '../.typed-build/packages/runtime/replay.js';
import {playerCommand} from '../.typed-build/server/actions.js';
import {survey,createTrailTracker} from '../.typed-build/game/trail-map.js';
import {gameplayFeedback} from '../.typed-build/game/journey.js';
import {createSurvivalProjection} from '../.typed-build/game/survival-projection.js';
import {survivalMesh} from '../.typed-build/game/frontier-assets.js';
import {createSurvivalNearby,fieldSurvival,kitchenSurvival} from '../.typed-build/game/survival-hud.js';
const base=()=>createPhysicalWorld(17,2);
const node=(w,i)=>canonicalSurvival(w.seed,'1,1,'+i);
const at=(w,p,actor='p1')=>({...w,entities:{...w.entities,[actor]:{...w.entities[actor],position:p}}});
function run(w){const r=new Runtime(w);r.start();return r;}
function act(r,action,actor='p1'){const c={...action,actor,id:'survive'+r.revision,revision:r.revision};r.dispatchPrepared(c);return c;}
function advance(r,n){while(n>0){const k=Math.min(n,5);r.advance(k*50);n-=k;}}
function harvest(w,i,cell=1){const n=canonicalSurvival(w.seed,cell+",1,"+i),r=run(at(w,survivalPosition(w,n)));act(r,{type:'forage',node:n.id});return r.snapshot();}
function farm(){
 const w=base(),r=run(at({...w,players:{...w.players,p1:{dirt:5,stone:3}}},site(w.seed)));
 act(r,{type:'found'});act(r,{type:'light'});act(r,{type:'settle',plan:'cottage'});act(r,{type:'settle',plan:'field'});advance(r,160);
 return r.snapshot();
}
function goatFarm(){
 let w=harvest(harvest(farm(),0),1);let r=run(at(w,plot(w.seed,'cottage')));act(r,{type:'cook-food',recipe:'trail'});w=r.snapshot();
 const goat=node(w,2);r=run(at(w,survivalPosition(w,goat)));act(r,{type:'tame-goat',node:goat.id});return r.snapshot();
}
test('renewable wild plants are actor-owned, terrain-rooted, replayable and route-aware',()=>{
 const w=base(),n=node(w,0),fixture=at(w,survivalPosition(w,n)),r=run(fixture),raw=r.save(),tracker=createTrailTracker(),pin=survey(fixture,'p1').find(p=>p.kind==='Berries');
 assert.equal(pin.id,n.id);assert.equal(fieldSurvival(fixture,'p1',createSurvivalNearby()(fixture,'p1'),n.id).intent.node,n.id);
 const c=act(r,{type:'forage',node:n.id});assert.equal(r.dispatch(c),1);assert.equal(foodStock(r.snapshot().survival,'p1').berries,1);assert.equal(foodStock(r.snapshot().survival,'p2').berries,0);
 assert.throws(()=>r.dispatch({...c,node:node(w,1).id}),/conflict/);assert.throws(()=>act(r,{type:'forage',node:n.id}),/unavailable/);
 assert.notEqual(tracker(r.snapshot(),'p1',pin)?.id,n.id);assert.equal(replay(raw,[event(0,c)]),r.save());
 const view=r.presentationSnapshot();assert.ok(Object.isFrozen(view.survival.stock.p1));advance(r,forageTicks-1);assert.equal(r.presentationSnapshot().survival,view.survival);
 const saved=r.save();advance(r,1);const resumed=run(restore(saved));advance(resumed,1);assert.equal(resumed.save(),r.save());assert.equal(r.snapshot().survival.nextRegrowth,null);
 assert.equal(replay(raw,[event(0,c),event(forageTicks,null)]),r.save());act(r,{type:'forage',node:n.id});assert.equal(foodStock(r.snapshot().survival,'p1').berries,2);
});
test('reject forged, unsupported, distant, legacy and unnegotiated survival actions',()=>{
 const w=base(),n=node(w,0),p=survivalPosition(w,n),action={type:'forage',node:n.id};
 assert.throws(()=>act(run(w),action),/reach/);assert.throws(()=>act(run(createPhysicalWorld(17)),action),/Rolling/);
 assert.throws(()=>act(run(at(w,p)),{...action,node:'01,1,0'}),/Invalid survival node/);
 assert.throws(()=>act(run(at({...w,chunks:writeEdit(w.chunks,{...p,y:p.y-1},null)},p)),action),/unavailable/);
 for(const a of [action,{type:'cook-food',recipe:'trail'},{type:'tame-goat',node:node(w,2).id},{type:'feed-goat',node:node(w,2).id}])assert.throws(()=>playerCommand(a,'p1',1,0),/not admitted/);
 assert.equal(encode(restore(encode(w))),encode(w));assert.equal(restore(encode(w)).survival,undefined);
});
test('cottage cooking and domestication consume canonical supplies; barley feeds shared herd and produces milk only after active time',()=>{
 const w=goatFarm(),goat=node(w,2),r=run(at(w,plot(w.seed,'cottage'))),raw=r.save(),start=r.tick;
 assert.deepEqual(foodStock(w.survival,'p1'),{berries:0,roots:0,rations:0,milk:0,goats:1});assert.equal(w.survival.herd[goat.id].owner,'p1');
 assert.equal(survey(at(w,survivalPosition(w,goat)),'p1').some(p=>p.kind==='Goat'&&p.id===goat.id),false);
 assert.throws(()=>act(run(at(w,survivalPosition(w,goat))),{type:'feed-goat',node:goat.id}),/cottage/);
 assert.equal(kitchenSurvival(r.snapshot(),'p1').feed.node,goat.id);
 const c=act(r,{type:'feed-goat',node:goat.id});assert.equal(r.snapshot().settlement.grain,w.settlement.grain-1);assert.equal(r.snapshot().survival.feeds,1);
 assert.equal(r.dispatch(c),r.revision);assert.throws(()=>act(r,{type:'feed-goat',node:goat.id}),/resting/);
 advance(r,milkTicks-1);assert.equal(foodStock(r.snapshot().survival,'p2').milk,0);
 const saved=r.save(),restored=run(restore(saved));advance(r,1);advance(restored,1);assert.equal(restored.save(),r.save());assert.equal(foodStock(r.snapshot().survival,'p2').milk,1);
 assert.equal(replay(raw,[event(start,c),event(start+milkTicks,null)]),r.save());
 const harvestState=harvest(r.snapshot(),0,2),kitchen=run(at(harvestState,plot(w.seed,'cottage')));act(kitchen,{type:'cook-food',recipe:'milk'});
 assert.equal(foodStock(kitchen.snapshot().survival,'p1').rations,1);assert.equal(foodStock(kitchen.snapshot().survival,'p2').milk,0);
 assert.equal(kitchen.snapshot().settlement.harvests,kitchen.snapshot().settlement.grain+kitchen.snapshot().survival.feeds);
});
test('snapshot rejects corrupted food balances, invalid species, deadlines and fabricated barley consumption',()=>{
 const w=goatFarm(),r=run(at(w,plot(w.seed,'cottage')));act(r,{type:'feed-goat',node:node(w,2).id});const raw=r.save();
 for(const corrupt of [s=>s.survival.stock.p1.meals++,s=>s.survival.herd[node(w,2).id].ready=s.clock,s=>s.survival.feeds++,s=>s.survival.nextRegrowth=0,s=>s.settlement.grain++,s=>s.survival.herd['1,1,0']={owner:'p1',ready:null}]){
  const s=JSON.parse(raw);corrupt(s);assert.throws(()=>encode(s));
 }
});
test('bounded visible original survival assets disappear with canonical collection; projection identity remains stable',()=>{
 const w=base(),n=node(w,0),f=at(w,survivalPosition(w,n)),p=createSurvivalProjection(),before=p(f,'p1');
 assert.ok(before.some(q=>q.id.endsWith(':'+n.id)));assert.ok(before.length<=4);assert.equal(p({...f,clock:1},'p1'),before);
 const r=run(f);act(r,{type:'forage',node:n.id});assert.ok(!p(r.snapshot(),'p1').some(q=>q.id.endsWith(':'+n.id)));
 for(const kind of ['Berries','Roots','Goat']){const mesh=survivalMesh(kind);assert.ok(mesh.positions.length>0&&mesh.positions.length/9<=200);assert.equal(mesh.positions.length,mesh.normals.length);assert.equal(mesh.positions.length,mesh.colors.length);assert.ok(mesh.positions.every(Number.isFinite));}
 assert.throws(()=>localSurvival(w,'p1',1e6),/radius/);
});
test('goat bait is personal, taming is single-use, and repeat feeding consumes a new harvested barley',()=>{
 let w=harvest(harvest(farm(),0),1),k=run(at(w,plot(w.seed,'cottage')));act(k,{type:'cook-food',recipe:'trail'});w=k.snapshot();
 const goat=node(w,2),position=survivalPosition(w,goat),r=run(at(at(w,position),position,'p2'));
 assert.throws(()=>act(r,{type:'tame-goat',node:goat.id},'p2'),/ration/);
 const c=act(r,{type:'tame-goat',node:goat.id});assert.equal(r.dispatch(c),r.revision);assert.throws(()=>act(r,{type:'tame-goat',node:goat.id}),/nearby wild goat/);
 assert.equal(foodStock(r.snapshot().survival,'p1').rations,0);
 const kitchen=run(at(r.snapshot(),plot(w.seed,'cottage')));act(kitchen,{type:'feed-goat',node:goat.id});advance(kitchen,milkTicks);const before=kitchen.snapshot();
 act(kitchen,{type:'feed-goat',node:goat.id});assert.equal(kitchen.snapshot().settlement.grain,before.settlement.grain-1);assert.equal(kitchen.snapshot().survival.feeds,2);
});

test('portable berries use personal stock, preserve the v1 replay, and expire only on active canonical ticks',()=>{
 let w=harvest(harvest(base(),0),0,2);const old=encode(w);
 assert.equal(w.survival.version,1);assert.equal(encode(restore(old)),old);
 // Eating requires no cottage or field, and works away from the plant.
 w=at(w,base().entities.p1.position);const r=run(w),raw=r.save();
 assert.equal(foodStock(w.survival,'p1').berries,2);assert.equal(canEat(w,'p2','berries'),false);
 assert.throws(()=>act(r,{type:'eat-food',food:'berries'},'p2'),/No food/);
 const meal=act(r,{type:'eat-food',food:'berries'}),fed=r.snapshot();
 assert.equal(fed.survival.version,2);assert.equal(foodStock(fed.survival,'p1').berries,1);
 assert.deepEqual(nourishment(fed,'p1'),{started:true,remaining:berryNourishmentTicks});
 assert.deepEqual(nourishment(fed,'p2'),{started:false,remaining:0});
 assert.deepEqual(fed.entities,w.entities);assert.deepEqual(fed.players,w.players);
 assert.equal(gameplayFeedback(w,fed,'p1'),'Berries eaten · nourished');
 assert.equal(r.dispatch(meal),fed.revision);assert.equal(replay(raw,[event(r.tick,meal)]),r.save());
 assert.throws(()=>act(r,{type:'eat-food',food:'berries'}),/still nourished/);
 const view=r.presentationSnapshot();assert.ok(Object.isFrozen(view.survival.nutrition.p1));
 advance(r,berryNourishmentTicks-1);assert.equal(nourishment(r.snapshot(),'p1').remaining,1);
 const beforeExpiry=r.save(),copy=run(restore(beforeExpiry));assert.equal(copy.save(),beforeExpiry);
 advance(r,1);advance(copy,1);assert.equal(copy.save(),r.save());
 assert.equal(nourishment(r.snapshot(),'p1').remaining,0);assert.equal(kitchenSurvival(r.snapshot(),'p1').nutrition,'Ready for another meal · no penalties');
 act(r,{type:'eat-food',food:'berries'});assert.equal(foodStock(r.snapshot().survival,'p1').berries,0);
 assert.throws(()=>act(r,{type:'eat-food',food:'berries'}),/No food/);
});
test('a cooked ration nourishes longer, is consumed once and cannot also tame a goat',()=>{
 let w=harvest(harvest(farm(),0),1),r=run(at(w,plot(w.seed,'cottage')));
 act(r,{type:'cook-food',recipe:'trail'});w=r.snapshot();
 const raw=r.save(),start=r.tick,c=act(r,{type:'eat-food',food:'ration'}),fed=r.snapshot();
 assert.equal(foodStock(fed.survival,'p1').rations,0);
 assert.equal(nourishment(fed,'p1').remaining,rationNourishmentTicks);
 assert.equal(gameplayFeedback(w,fed,'p1'),'Ration eaten · nourished');
 assert.equal(r.dispatch(c),fed.revision);
 assert.equal(replay(raw,[event(start,c)]),r.save());
 const goat=node(w,2);assert.throws(()=>act(run(at(fed,survivalPosition(fed,goat))),{type:'tame-goat',node:goat.id}),/ration/);
 // Existing cooking and husbandry may continue after a v2 meal.
 w=harvest(harvest(fed,0,2),1,2);r=run(at(w,plot(w.seed,'cottage')));
 act(r,{type:'cook-food',recipe:'trail'});
 assert.equal(foodStock(r.snapshot().survival,'p1').rations,1);
 const taming=run(at(r.snapshot(),survivalPosition(r.snapshot(),goat)));act(taming,{type:'tame-goat',node:goat.id});
 assert.equal(foodStock(taming.snapshot().survival,'p1').rations,0);
 const kitchen=run(at(taming.snapshot(),plot(w.seed,'cottage')));act(kitchen,{type:'feed-goat',node:goat.id});
 advance(kitchen,milkTicks);assert.equal(foodStock(kitchen.snapshot().survival,'p1').milk,1);
 assert.equal(kitchen.snapshot().survival.nutrition.p1.rationsEaten,1);
});
test('nourishment validation refuses forged counters, impossible clocks, invalid food and unsupported protocol',()=>{
 const r=run(harvest(base(),0));act(r,{type:'eat-food',food:'berries'});
 const raw=r.save();for(const mutate of [
  s=>s.survival.nutrition.p1.berriesEaten++,
  s=>s.survival.nutrition.p1.rationsEaten++,
  s=>s.survival.nutrition.p1.fedUntil=s.clock+berryNourishmentTicks+1,
  s=>s.survival.nutrition.p1.lastFood='ration',
  s=>s.survival.nutrition.p2.fedUntil=0,
  s=>{s.survival.nutrition.p1={berriesEaten:0,rationsEaten:0,fedUntil:null,lastFood:null};},
  s=>{s.survival.version=1;},
 ]){const snap=JSON.parse(raw);mutate(snap);assert.throws(()=>encode(snap));}
 assert.throws(()=>act(r,{type:'eat-food',food:'unknown'}),/Invalid portable food/);
 assert.throws(()=>act(run(createPhysicalWorld(17)),{type:'eat-food',food:'berries'}),/Rolling/);
 assert.throws(()=>playerCommand({type:'eat-food',food:'ration'},'p1',1,0),/not admitted/);
});
