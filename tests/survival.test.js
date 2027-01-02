import test from 'node:test';
import assert from 'node:assert/strict';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {canonicalSurvival,survivalPosition,forageTicks,milkTicks,foodStock,localSurvival,nourishment,canEat,berryNourishmentTicks,rationNourishmentTicks,canBreed,canFeed,canTame,kidId,breedingBarley,breedingTicks,kidGrowthTicks} from '../.typed-build/packages/world-kernel/survival.js';
import {site} from '../.typed-build/packages/world-kernel/founding.js';
import {plot,canHarvestBarley,ripeBarleyProgress,grow} from '../.typed-build/packages/world-kernel/settlement.js';
import {writeEdit} from '../.typed-build/packages/world-kernel/spatial.js';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {encode,restore} from '../.typed-build/packages/runtime/snapshot.js';
import {replay,event} from '../.typed-build/packages/runtime/replay.js';
import {playerCommand} from '../.typed-build/server/actions.js';
import {survey,createTrailTracker} from '../.typed-build/game/trail-map.js';
import {gameplayFeedback} from '../.typed-build/game/journey.js';
import {createSurvivalProjection} from '../.typed-build/game/survival-projection.js';
import {survivalMesh} from '../.typed-build/game/frontier-assets.js';
import {createSurvivalNearby,fieldSurvival,kitchenSurvival,createFieldSurvival} from '../.typed-build/game/survival-hud.js';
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

test('JW519 ripe crop can be reaped once by a nearby player and the actual barley feeds the herd',()=>{
 const w=goatFarm(),goat=node(w,2),r=run(at(w,plot(w.seed,'field'))),select=createFieldSurvival();
 const origin=r.snapshot(),crop=origin.settlement.harvests;
 assert.equal(canHarvestBarley(origin,'p1'),false);
 advance(r,ripeBarleyProgress-1);
 assert.notEqual(select(r.presentationSnapshot(),'p1')?.intent.type,'harvest-barley');
 advance(r,1);const before=r.snapshot(),raw=r.save(),start=r.tick;
 assert.equal(canHarvestBarley(before,'p1'),true);assert.equal(canHarvestBarley(before,'p2'),false);
 const action=select(r.presentationSnapshot(),'p1');assert.deepEqual(action.intent,{type:'harvest-barley',crop});
 // A normal growing tick with the same ready crop must not enumerate field
 // nodes or replace a held action; only a threshold/stock transition does.
 const view=r.presentationSnapshot();assert.equal(select({...view,clock:view.clock+1,settlement:{...view.settlement,progress:view.settlement.progress+1}},'p1'),action);
 assert.throws(()=>act(r,{type:'harvest-barley',crop:crop+1}),/Crop not ripe/);
 const c=act(r,action.intent),after=r.snapshot();
 assert.equal(after.clock,before.clock);assert.equal(after.settlement.progress,0);
 assert.equal(after.settlement.grain,before.settlement.grain+1);assert.equal(after.settlement.harvests,crop+1);
 assert.deepEqual(after.settlement,grow(before,160-ripeBarleyProgress).settlement);
 assert.deepEqual(after.survival,before.survival);assert.equal(gameplayFeedback(before,after,'p1'),'Barley harvested · +1 shared barley');
 assert.equal(r.dispatch(c),after.revision);assert.throws(()=>act(r,{type:'harvest-barley',crop:crop+1}),/Crop not ripe/);
 assert.equal(replay(raw,[event(start,c)]),r.save());assert.equal(restore(r.save()).settlement.harvests,crop+1);
 const kitchen=run(at(after,plot(w.seed,'cottage'))),feed=createFieldSurvival()(kitchen.presentationSnapshot(),'p1');
 assert.deepEqual(feed.intent,{type:'feed-goat',node:goat.id});act(kitchen,feed.intent);
 assert.equal(kitchen.snapshot().settlement.grain,after.settlement.grain-1);
 assert.equal(kitchen.snapshot().survival.feeds,before.survival.feeds+1);
 advance(kitchen,milkTicks);assert.equal(foodStock(kitchen.snapshot().survival,'p1').milk,1);
 assert.equal(kitchen.snapshot().settlement.harvests,kitchen.snapshot().settlement.grain+kitchen.snapshot().survival.feeds);
});

test('JW519 automatic harvest, stale crop identity, full storage and legacy/shared admission',()=>{
 const w=farm(),r=run(at(w,plot(w.seed,'field')));advance(r,ripeBarleyProgress);
 const old=r.snapshot().settlement.harvests;advance(r,160-ripeBarleyProgress);
 assert.equal(r.snapshot().settlement.harvests,old+1);
 const raw=r.save();assert.throws(()=>act(r,{type:'harvest-barley',crop:old}),/Crop not ripe/);assert.equal(r.save(),raw);
 advance(r,ripeBarleyProgress);assert.throws(()=>act(r,{type:'harvest-barley',crop:old}),/Crop not ripe/);
 assert.throws(()=>act(r,{type:'harvest-barley',crop:-1}),/Invalid barley crop/);
 const far=run(at(r.snapshot(),base().entities.p1.position));assert.throws(()=>act(far,{type:'harvest-barley',crop:old+1}),/out of reach/);
 const full=grow(r.snapshot(),1e6);assert.equal(full.settlement.grain,24);assert.equal(canHarvestBarley(full,'p1'),false);
 assert.throws(()=>act(run(full),{type:'harvest-barley',crop:full.settlement.harvests}),/storage full/);
 assert.throws(()=>act(run(createPhysicalWorld(17)),{type:'harvest-barley',crop:0}),/Rolling/);
 assert.throws(()=>playerCommand({type:'harvest-barley',crop:0},'p1',1,0),/not admitted/);
});

test('JW519 early crop completion preserves the existing mill allocation and conservation',async()=>{
 const {landmark}=await import('../.typed-build/packages/world-kernel/valley.js');
 let r=run(at(farm(),site(17)));advance(r,320);act(r,{type:'settle',plan:'feast'});act(r,{type:'trade',offer:'invite'});
 r=run(at(r.snapshot(),landmark(17,'mill')));act(r,{type:'mill'});
 r=run(at(r.snapshot(),plot(17,'field')));advance(r,ripeBarleyProgress);const before=r.snapshot();
 const c=act(r,{type:'harvest-barley',crop:before.settlement.harvests}),after=r.snapshot();
 assert.equal(after.settlement.harvests,before.settlement.harvests+1);
 assert.equal(after.settlement.grain,before.settlement.grain);
 assert.equal(after.settlement.mill.flour,before.settlement.mill.flour+1);
 assert.equal(gameplayFeedback(before,after,'p1'),'Barley milled · +1 shared flour');
 assert.deepEqual(after.settlement,grow(before,160-ripeBarleyProgress).settlement);
 assert.equal(r.dispatch(c),after.revision);assert.deepEqual(restore(r.save()).settlement,after.settlement);
});

// Establish a real two-goat farm through admitted forage/cook/tame actions.
function nurseryFixture(){
 let w=goatFarm();
 w=harvest(harvest(w,0,2),1,2);let r=run(at(w,plot(w.seed,'cottage')));act(r,{type:'cook-food',recipe:'trail'});w=r.snapshot();
 const goat=canonicalSurvival(w.seed,'2,1,2');r=run(at(w,survivalPosition(w,goat)));act(r,{type:'tame-goat',node:goat.id});
 w=harvest(harvest(r.snapshot(),0,3),1,3);r=run(at(w,plot(w.seed,'cottage')));act(r,{type:'cook-food',recipe:'trail'});advance(r,160);
 return r.snapshot();
}
test('nursery reserves the third herd slot, spends real barley once, and births a grounded young goat at its canonical deadline',()=>{
 const w=nurseryFixture(),r=run(w),base=r.save(),start=r.tick,projection=createSurvivalProjection();
 assert.equal(w.survival.version,1);assert.equal(foodStock(w.survival,'p1').rations,1);assert.equal(canBreed(w,'p1'),true);assert.equal(kitchenSurvival(w,'p1').breed.type,'breed-goats');
 const oldView=projection(w,'p1'),c=act(r,{type:'breed-goats'}),expecting=r.snapshot();
 assert.equal(r.dispatch(c),expecting.revision);assert.equal(expecting.survival.version,3);assert.equal(expecting.survival.breeding.bornAt,start+breedingTicks);
 assert.equal(expecting.settlement.grain,w.settlement.grain-breedingBarley);assert.equal(foodStock(expecting.survival,'p1').rations,1);
 assert.equal(foodStock(expecting.survival,'p1').goats,2);assert.equal(canBreed(expecting,'p1'),false);assert.throws(()=>act(r,{type:'breed-goats'}),/two resting goats/);
 assert.equal(gameplayFeedback(w,expecting,'p1'),'Goat nursery started · kid in 20s');
 const wild=canonicalSurvival(w.seed,'3,1,2');assert.equal(canTame(at(expecting,survivalPosition(w,wild)),'p1',wild),false);
 for(const id of Object.keys(expecting.survival.herd))assert.equal(canFeed(expecting,'p1',id),false);
 assert.equal(kitchenSurvival(expecting,'p1').herdStatus,'Nursery · kid arrives in 20s of active play');
 assert.ok(!oldView.some(f=>f.kind==='Kid'));assert.ok(Object.isFrozen(r.presentationSnapshot().survival.breeding));
 advance(r,breedingTicks-1);assert.equal(r.snapshot().survival.herd[kidId],undefined);
 const before=r.save(),resumed=run(restore(before));advance(r,1);advance(resumed,1);assert.equal(resumed.save(),r.save());
 const born=r.snapshot(),kid=born.survival.herd[kidId];assert.equal(kid.owner,'p1');assert.equal(born.survival.breeding.stage,'kid');assert.equal(foodStock(born.survival,'p1').rations,1);
 assert.equal(foodStock(born.survival,'p1').goats,3);assert.equal(canFeed(born,'p1',kidId),false);assert.throws(()=>act(r,{type:'feed-goat',node:kidId}),/resting goat/);
 assert.equal(replay(base,[event(start,c),event(start+breedingTicks,null)]),r.save());
 assert.ok(projection(born,'p1').some(f=>f.kind==='Kid'&&f.id.endsWith(kidId)));assert.ok(projection(born,'p1').length<=4);
});
test('young goat matures exactly once, can produce milk only as adult, and preserves nutrition and grain conservation',()=>{
 const w=nurseryFixture(),r=run(w);act(r,{type:'eat-food',food:'ration'});const nourished=r.snapshot();assert.equal(nourished.survival.version,2);
 const raw=r.save(),start=r.tick,c=act(r,{type:'breed-goats'});assert.deepEqual(r.snapshot().survival.nutrition,nourished.survival.nutrition);
 advance(r,breedingTicks+kidGrowthTicks-1);assert.equal(r.snapshot().survival.breeding.stage,'kid');assert.equal(canFeed(r.snapshot(),'p1',kidId),false);
 const checkpoint=r.save(),copy=run(restore(checkpoint));advance(r,1);advance(copy,1);assert.equal(copy.save(),r.save());
 const adult=r.snapshot();assert.equal(adult.survival.breeding.stage,'adult');assert.equal(canFeed(adult,'p1',kidId),true);
 assert.ok(createSurvivalProjection()(adult,'p1').some(f=>f.kind==='Goat'&&f.id.endsWith(kidId)));
 assert.equal(kitchenSurvival(adult,'p1').herdStatus,'Herd complete · three adult goats');
 const feed=act(r,{type:'feed-goat',node:kidId});advance(r,milkTicks);const fed=r.snapshot();
 assert.equal(foodStock(fed.survival,'p1').milk,1);assert.equal(fed.settlement.harvests,fed.settlement.grain+fed.survival.feeds+breedingBarley);
 assert.equal(replay(raw,[event(start,c),event(start+breedingTicks+kidGrowthTicks,feed),event(r.tick,null)]),r.save());
 const adultMesh=survivalMesh('Goat'),kidMesh=survivalMesh('Kid');assert.deepEqual(adultMesh.normals,kidMesh.normals);assert.deepEqual(adultMesh.colors,kidMesh.colors);
 assert.equal(adultMesh.positions.length,kidMesh.positions.length);assert.ok(kidMesh.positions.every((v,i)=>Math.abs(v-adultMesh.positions[i]*.62)<1e-6));
});
test('nursery rejects insufficient supplies, forgery, distant actions, shared admission and invalid offspring identity',()=>{
 const w=nurseryFixture(),far=at(w,{...w.entities.p1.position,x:w.entities.p1.position.x+15});assert.throws(()=>act(run(far),{type:'breed-goats'}),/two resting goats/);
 const hungry=run(w);act(hungry,{type:'feed-goat',node:Object.keys(w.survival.herd)[0]});assert.throws(()=>act(hungry,{type:'breed-goats'}),/two resting goats/);
 assert.throws(()=>act(run(w),{type:'forage',node:kidId}),/Invalid survival node/);
 assert.throws(()=>playerCommand({type:'breed-goats'},'p1',1,0),/not admitted/);
 const r=run(w);act(r,{type:'breed-goats'});const raw=r.save();
 for(const mutate of [
  s=>s.survival.breeding.parentB=s.survival.breeding.parentA,
  s=>s.survival.breeding.bornAt++,
  s=>s.survival.breeding.stage='adult',
  s=>s.survival.herd[kidId]={owner:'p1',ready:null},
  s=>s.survival.herd[s.survival.breeding.parentA].ready=s.clock+1,
  s=>s.settlement.grain++,
  s=>s.survival.breeding.owner='invalid'
 ]){const s=JSON.parse(raw);mutate(s);assert.throws(()=>encode(s));}
 advance(r,breedingTicks);const born=r.save();for(const mutate of [
  s=>s.survival.herd[kidId].owner='p2',s=>s.survival.herd[kidId].ready=s.clock+1,s=>delete s.survival.herd[kidId],s=>s.survival.stock.p1.meals++
 ]){const s=JSON.parse(born);mutate(s);assert.throws(()=>encode(s));}
});

test('mushrooms are distinct renewable plants with a bounded mesh, personal ledger, map and replay',()=>{
 const w=base(),m=node(w,3),fixture=at(w,survivalPosition(w,m)),r=run(fixture),raw=r.save(),projection=createSurvivalProjection();
 assert.equal(m.kind,'Mushrooms');assert.ok(survey(fixture,'p1').some(p=>p.id===m.id&&p.kind==='Mushrooms'));
 assert.equal(fieldSurvival(fixture,'p1',createSurvivalNearby()(fixture,'p1'),m.id).label,'Pick mushrooms +1');
 assert.ok(projection(fixture,'p1').some(f=>f.kind==='Mushrooms'&&f.id.endsWith(':'+m.id)));
 assert.throws(()=>act(r,{type:'forage',node:m.id},'p2'),/reach/);
 const c=act(r,{type:'forage',node:m.id}),picked=r.snapshot();
 assert.equal(picked.survival.version,4);assert.equal(picked.survival.pantry.p1.mushroomsPicked,1);
 assert.equal(picked.survival.pantry.p2.mushroomsPicked,0);assert.equal(foodStock(picked.survival,'p1').rations,0);
 assert.equal(gameplayFeedback(fixture,picked,'p1'),'+1 mushrooms');
 assert.equal(r.dispatch(c),picked.revision);assert.throws(()=>act(r,{type:'forage',node:m.id}),/unavailable/);
 assert.ok(!projection(picked,'p1').some(f=>f.id.endsWith(':'+m.id)));
 assert.ok(Object.isFrozen(r.presentationSnapshot().survival.pantry.p1));
 assert.equal(replay(raw,[event(0,c)]),r.save());
 const mesh=survivalMesh('Mushrooms');assert.ok(mesh.positions.length>0&&mesh.positions.length/9<=200);assert.ok(mesh.positions.every(Number.isFinite));assert.equal(mesh.positions.length,mesh.normals.length);
 advance(r,forageTicks);assert.ok(projection(r.snapshot(),'p1').some(f=>f.id.endsWith(':'+m.id)));
 assert.equal(replay(raw,[event(0,c),event(forageTicks,null)]),r.save());
});

test('mushroom stew converts one personal mushroom and one shared barley into a usable ration',()=>{
 const w=harvest(farm(),3),r=run(at(w,plot(w.seed,'cottage'))),raw=r.save(),start=r.tick;
 assert.deepEqual(kitchenSurvival(r.snapshot(),'p1').stew,{type:'cook-food',recipe:'stew'});
 assert.equal(kitchenSurvival(r.snapshot(),'p2').stew,undefined);
 assert.throws(()=>act(run(w),{type:'cook-food',recipe:'stew'}),/cottage kitchen/);
 const c=act(r,{type:'cook-food',recipe:'stew'}),after=r.snapshot();
 assert.equal(after.settlement.grain,w.settlement.grain-1);assert.equal(after.survival.pantry.p1.stews,1);
 assert.equal(foodStock(after.survival,'p1').rations,1);assert.equal(foodStock(after.survival,'p2').rations,0);
 assert.equal(gameplayFeedback(w,after,'p1'),'Mushroom stew prepared · +1 ration');
 assert.equal(r.dispatch(c),after.revision);assert.throws(()=>act(r,{type:'cook-food',recipe:'stew'}),/cottage kitchen/);
 assert.equal(replay(raw,[event(start,c)]),r.save());assert.equal(encode(restore(r.save())),r.save());
 const forged=r.save();
 for(const mutate of [s=>s.survival.pantry.p1.stews++,s=>s.settlement.grain++,s=>s.survival.pantry.p1.mushroomsPicked=0,s=>s.survival.pantry.p2.extra=1,s=>s.survival.version=3]){
  const snap=JSON.parse(forged);mutate(snap);assert.throws(()=>encode(snap));
 }
 act(r,{type:'eat-food',food:'ration'});assert.equal(r.snapshot().survival.version,4);assert.equal(nourishment(r.snapshot(),'p1').remaining,rationNourishmentTicks);assert.equal(foodStock(r.snapshot().survival,'p1').rations,0);
 assert.throws(()=>playerCommand({type:'cook-food',recipe:'stew'},'p1',1,0),/not admitted/);
});

test('mushrooms and goat breeding interoperate across both upgrade orders and active growth',()=>{
 for(const first of ['mushrooms','breed']){
  let w=nurseryFixture(),r=run(w);
  if(first==='breed'){act(r,{type:'breed-goats'});w=r.snapshot();}
  w=harvest(w,3);r=run(at(w,plot(w.seed,'cottage')));
  if(first==='mushrooms'){assert.equal(r.snapshot().survival.breeding,null);act(r,{type:'breed-goats'});}
  assert.equal(r.snapshot().survival.version,4);assert.equal(r.snapshot().survival.pantry.p1.mushroomsPicked,1);
  assert.equal(r.snapshot().survival.breeding.stage,'expecting');
  advance(r,breedingTicks);assert.equal(r.snapshot().survival.breeding.stage,'kid');
  assert.ok(createSurvivalProjection()(r.snapshot(),'p1').some(f=>f.kind==='Kid'));
  const raw=r.save(),copy=run(restore(raw));advance(r,kidGrowthTicks);advance(copy,kidGrowthTicks);assert.equal(copy.save(),r.save());
  assert.equal(r.snapshot().survival.breeding.stage,'adult');assert.equal(r.snapshot().survival.pantry.p1.mushroomsPicked,1);
  act(r,{type:'cook-food',recipe:'stew'});assert.equal(r.snapshot().survival.breeding.stage,'adult');assert.equal(r.snapshot().settlement.harvests,r.snapshot().settlement.grain+r.snapshot().survival.feeds+breedingBarley+1);
 }
});

test('JW526 root garden plants one gathered root, visibly grows, and harvests three into the existing crafting inventory',async()=>{
 const {rootGardenPosition,rootGardenReady,canPlantRoots,canHarvestRoots,gardenTicks,gardenYield}=await import('../.typed-build/packages/world-kernel/survival.js');
 const w=harvest(farm(),1),pos=rootGardenPosition(w,'p1'),r=run(at(w,pos)),raw=r.save(),start=r.tick,projection=createSurvivalProjection(),field=createFieldSurvival();
 assert.equal(w.survival.version,1);assert.equal(canPlantRoots(r.snapshot(),'p1'),true);
 assert.equal(field(r.snapshot(),'p1').label,'Plant garden · 1 root');
 const before=r.snapshot(),c=act(r,{type:'plant-roots',crop:0}),planted=r.snapshot();
 assert.equal(planted.survival.version,5);assert.equal(foodStock(planted.survival,'p1').roots,0);assert.equal(foodStock(planted.survival,'p2').roots,0);
 assert.equal(planted.survival.gardens.p1.plantedAt,start);assert.equal(planted.survival.gardens.p2.plantedAt,null);
 assert.deepEqual(planted.settlement,before.settlement);
 assert.equal(r.dispatch(c),planted.revision);assert.throws(()=>r.dispatch({...c,crop:1}),/conflict/);
 assert.throws(()=>act(r,{type:'plant-roots',crop:0}),/garden unavailable/);
 assert.throws(()=>act(r,{type:'harvest-roots',crop:0}),/not ripe/);
 assert.equal(gameplayFeedback(before,planted,'p1'),'Garden planted · roots in 20s');
 const snap=r.presentationSnapshot();assert.ok(Object.isFrozen(snap.survival.gardens.p1));
 const sprouts=projection(snap,'p1');assert.ok(sprouts.some(x=>x.id==='survival:RootSprouts:garden:p1'));assert.ok(sprouts.length<=4);
 advance(r,gardenTicks-1);assert.equal(rootGardenReady(r.snapshot(),'p1'),false);assert.equal(canHarvestRoots(r.snapshot(),'p1'),false);
 const save=r.save(),copy=run(restore(save));advance(r,1);advance(copy,1);assert.equal(copy.save(),r.save());
 assert.equal(rootGardenReady(r.snapshot(),'p1'),true);
 assert.ok(projection(r.presentationSnapshot(),'p1').some(x=>x.id==='survival:Roots:garden:p1'));
 // Cached selector changes at the active-tick boundary, not on each display frame.
 assert.equal(kitchenSurvival(r.snapshot(),'p1').gardenLabel,'Harvest garden · +3 roots');
 const ripe=r.snapshot(),harvested=act(r,{type:'harvest-roots',crop:0}),after=r.snapshot();
 assert.equal(foodStock(after.survival,'p1').roots,gardenYield);
 assert.equal(after.survival.stock.p1.rootsPicked,1);assert.equal(after.survival.gardens.p1.harvests,1);assert.equal(after.survival.gardens.p1.plantedAt,null);
 assert.deepEqual(after.settlement,ripe.settlement);
 assert.equal(gameplayFeedback(ripe,after,'p1'),'Garden harvested · +3 roots');
 assert.equal(r.dispatch(harvested),after.revision);assert.throws(()=>act(r,{type:'harvest-roots',crop:0}),/garden unavailable/);
 assert.equal(replay(raw,[event(start,c),event(start+gardenTicks,harvested)]),r.save());
 assert.ok(!projection(r.snapshot(),'p1').some(x=>x.id.endsWith(':garden:p1')));
 const mesh=survivalMesh('RootSprouts');assert.ok(mesh.positions.length>0&&mesh.positions.length/9<=200);
 const berry=harvest(after,0);const kitchen=run(at(berry,plot(w.seed,'cottage')));act(kitchen,{type:'cook-food',recipe:'trail'});
 assert.equal(foodStock(kitchen.snapshot().survival,'p1').roots,2);assert.equal(foodStock(kitchen.snapshot().survival,'p1').rations,1);
});

test('JW526 garden checks crop identity, owner, original ground, capacity, active time, legacy compatibility and forged history',async()=>{
 const {rootGardenPosition,gardenTicks,canHarvestRoots,plantCapacity}=await import('../.typed-build/packages/world-kernel/survival.js');
 const w=harvest(farm(),1),pos=rootGardenPosition(w,'p1'),other=rootGardenPosition(w,'p2');
 const legacy=run(w).save();assert.equal(encode(restore(legacy)),legacy);assert.equal(restore(legacy).survival.version,1);
 assert.throws(()=>act(run(w),{type:'plant-roots',crop:0}),/out of reach/);
 assert.throws(()=>act(run(at(w,other,'p2')),{type:'plant-roots',crop:0},'p2'),/garden unavailable/);
 assert.throws(()=>act(run(at(w,pos)),{type:'plant-roots',crop:1}),/garden unavailable/);
 assert.throws(()=>act(run(at(w,pos)),{type:'plant-roots',crop:-1}),/Invalid root crop/);
 assert.throws(()=>act(run(at({...w,chunks:writeEdit(w.chunks,{...pos,y:pos.y-1},null)},pos)),{type:'plant-roots',crop:0}),/garden unavailable/);
 const r=run(at(w,pos));act(r,{type:'plant-roots',crop:0});r.suspend();r.advance(gardenTicks*50);r.start();
 assert.equal(r.snapshot().survival.gardens.p1.plantedAt,r.tick);
 const planted=r.save();
 for(const mutate of [
  s=>s.survival.gardens.p1.plantedAt=s.clock+1,
  s=>s.survival.gardens.p1.plantedAt=-1,
  s=>s.survival.gardens.p1.harvests=1,
  s=>s.survival.stock.p1.rootsPicked=0,
  s=>s.survival.gardens.p2.harvests=1,
  s=>s.survival.gardens.p1.extra=1,
  s=>delete s.survival.gardens.p2,
  s=>s.survival.version=4
 ]){const s=JSON.parse(planted);mutate(s);assert.throws(()=>encode(s));}
 advance(r,gardenTicks);const ripe=r.snapshot();
 const blocked=at({...ripe,chunks:writeEdit(ripe.chunks,pos,'stone')},pos);assert.equal(canHarvestRoots(blocked,'p1'),false);
 assert.throws(()=>act(run(blocked),{type:'harvest-roots',crop:0}),/garden unavailable/);
 const full={...ripe,survival:{...ripe.survival,stock:{...ripe.survival.stock,p1:{...ripe.survival.stock.p1,rootsPicked:plantCapacity+1}}}};
 assert.equal(canHarvestRoots(full,'p1'),false);
 act(r,{type:'harvest-roots',crop:0});act(r,{type:'plant-roots',crop:1});
 assert.equal(foodStock(r.snapshot().survival,'p1').roots,2);
 assert.throws(()=>act(r,{type:'harvest-roots',crop:0}),/garden unavailable/);
 for(const type of ['plant-roots','harvest-roots'])assert.throws(()=>playerCommand({type,crop:0},'p1',1,0),/not admitted/);
});

test('JW526 gardens preserve existing version four mushroom and goat nursery data across both upgrade orders',async()=>{
 const {rootGardenPosition,gardenTicks,mushroomStock}=await import('../.typed-build/packages/world-kernel/survival.js');
 for(const order of ['mushroom','garden']){
  let w=harvest(nurseryFixture(),1,4);
  if(order==='mushroom')w=harvest(w,3);
  let r=run(at(w,rootGardenPosition(w,'p1')));act(r,{type:'plant-roots',crop:0});
  if(order==='garden')r=run(harvest(r.snapshot(),3));
  assert.equal(r.snapshot().survival.version,5);assert.equal(mushroomStock(r.snapshot().survival,'p1'),1);
  assert.ok(r.snapshot().survival.gardens.p1.plantedAt!==null);
  r=run(at(r.snapshot(),plot(w.seed,'cottage')));advance(r,160);act(r,{type:'breed-goats'});act(r,{type:'cook-food',recipe:'stew'});
  assert.equal(r.snapshot().survival.version,5);assert.equal(r.snapshot().survival.pantry.p1.stews,1);assert.equal(r.snapshot().survival.breeding.stage,'expecting');
  act(r,{type:'eat-food',food:'ration'});advance(r,gardenTicks);r=run(at(r.snapshot(),rootGardenPosition(w,'p1')));
  assert.equal(r.snapshot().survival.breeding.stage,'kid');act(r,{type:'harvest-roots',crop:0});
  assert.equal(r.snapshot().survival.gardens.p1.harvests,1);assert.equal(r.snapshot().survival.version,5);
  assert.equal(encode(restore(r.save())),r.save());
 }
});

test('JW527 tame a wild chicken with a root, produce eggs on active ticks, and cook a ration using the real farm economy',async()=>{
 const {chicken,eggStock,eggTicks,canTameChicken,canFeedChicken,rootGardenPosition,gardenTicks}=await import('../.typed-build/packages/world-kernel/survival.js');
 let w=harvest(harvest(farm(),0),1),r=run(at(w,rootGardenPosition(w,'p1')));
 act(r,{type:'plant-roots',crop:0});advance(r,gardenTicks);act(r,{type:'harvest-roots',crop:0});w=r.snapshot();
 const n=node(w,4),p=survivalPosition(w,n),r2=run(at(w,p)),old=r2.save();
 assert.equal(n.kind,'Chicken');assert.equal(canTameChicken(r2.snapshot(),'p1',n),true);
 assert.equal(fieldSurvival(r2.snapshot(),'p1',localSurvival(r2.snapshot(),'p1',6),n.id).label,'Tame chicken · 1 root');
 assert.throws(()=>act(r2,{type:'forage',node:n.id}),/Plant unavailable/);
 const tame=act(r2,{type:'tame-chicken',node:n.id}); const tamed=r2.snapshot();
 assert.equal(tamed.survival.version,6);assert.equal(tamed.survival.gardens.p1.harvests,1);
 assert.equal(foodStock(tamed.survival,'p1').roots,2);assert.equal(chicken(tamed.survival,'p2'),null);
 assert.equal(r2.dispatch(tame),tamed.revision);assert.equal(replay(old,[event(tamed.clock,tame)]),r2.save());
 assert.throws(()=>act(r2,{type:'tame-chicken',node:n.id}),/nearby wild chicken/);
 assert.equal(localSurvival(tamed,'p1',6).some(x=>x.id===n.id),false);
 const home=plot(w.seed,'cottage'),k=run(at(tamed,home));
 assert.ok(createSurvivalProjection()(k.snapshot(),'p1').some(x=>x.id==='survival:Chicken:home:'+n.id));
 assert.equal(kitchenSurvival(k.snapshot(),'p1').feedChicken.node,n.id);assert.equal(canFeedChicken(k.snapshot(),'p2',n.id),false);
 const before=k.snapshot();act(k,{type:'feed-chicken',node:n.id});
 assert.equal(k.snapshot().settlement.grain,before.settlement.grain-1);assert.equal(eggStock(k.snapshot().survival,'p1'),0);
 assert.throws(()=>act(k,{type:'feed-chicken',node:n.id}),/resting chicken/);
 assert.throws(()=>act(k,{type:'cook-food',recipe:'egg'}),/Bring ingredients/);
 advance(k,eggTicks-1);assert.equal(eggStock(k.snapshot().survival,'p1'),0);
 const raw=k.save(),copy=run(restore(raw));advance(k,1);advance(copy,1);
 assert.equal(copy.save(),k.save());assert.equal(eggStock(k.snapshot().survival,'p1'),1);assert.equal(eggStock(k.snapshot().survival,'p2'),0);
 const fed=k.snapshot();act(k,{type:'cook-food',recipe:'egg'});
 assert.equal(eggStock(k.snapshot().survival,'p1'),0);assert.equal(foodStock(k.snapshot().survival,'p1').berries,0);assert.equal(foodStock(k.snapshot().survival,'p1').rations,1);
 assert.equal(gameplayFeedback(fed,k.snapshot(),'p1'),'Egg meal prepared · +1 ration');
 assert.equal(k.snapshot().settlement.harvests,k.snapshot().settlement.grain+k.snapshot().survival.poultry.p1.feeds);
 assert.ok(Object.isFrozen(k.presentationSnapshot().survival.poultry.p1));
 assert.equal(encode(restore(k.save())),k.save());
 const mesh=survivalMesh('Chicken');assert.ok(mesh.positions.length>0&&mesh.positions.length/9<=200);assert.ok(mesh.positions.every(Number.isFinite));
});

test('JW527 chicken identity, ownership, replay, forged egg and feed ledgers, and historical version compatibility',async()=>{
 const {chicken,eggStock,canTameChicken}=await import('../.typed-build/packages/world-kernel/survival.js');
 let w=harvest(farm(),1),n=node(w,4),p=survivalPosition(w,n),r=run(at(at(w,p),p,'p2'));
 // A second player cannot spend the first player's root, and a bird is not a plant.
 assert.throws(()=>act(r,{type:'tame-chicken',node:n.id},'p2'),/one root/);
 assert.equal(canTameChicken(w,'p1',n),false);
 const legacy=r.save();assert.equal(encode(restore(legacy)),legacy);assert.equal(restore(legacy).survival.version,1);
 act(r,{type:'tame-chicken',node:n.id});r=run(at(r.snapshot(),plot(w.seed,'cottage')));act(r,{type:'feed-chicken',node:n.id});
 const raw=r.save();
 for(const mutate of [
  s=>s.survival.poultry.p1.id=node(w,0).id,
  s=>s.survival.poultry.p2={...s.survival.poultry.p1},
  s=>s.survival.poultry.p1.eggMeals=1,
  s=>s.survival.poultry.p1.ready=s.clock,
  s=>s.survival.poultry.p1.feeds=200,
  s=>s.survival.poultry.p1.feeds=0,
  s=>s.survival.stock.p1.rootsPicked=0,
  s=>s.settlement.grain++,
  s=>delete s.survival.poultry.p2,
  s=>s.survival.poultry.p1=null
 ]){const s=JSON.parse(raw);mutate(s);assert.throws(()=>encode(s));}
 assert.equal(chicken(r.snapshot().survival,'p2'),null);assert.equal(eggStock(r.snapshot().survival,'p1'),0);
 for(const type of ['tame-chicken','feed-chicken'])assert.throws(()=>playerCommand({type,node:n.id},'p1',1,0),/not admitted/);
 assert.throws(()=>playerCommand({type:'cook-food',recipe:'egg'},'p1',1,0),/not admitted/);
});

test('JW528 living pasture uses canonical time and the same moving position for feed admission and both projections',async()=>{
 const {domesticAnimal,atDomesticAnimal,atKitchen}=await import('../.typed-build/packages/world-kernel/survival.js');
 const {pastureRoute}=await import('../.typed-build/packages/world-kernel/pasture.js');
 const w=goatFarm(),id=node(w,2).id,route=pastureRoute(w,-1);
 assert.ok(route.end.z>route.start.z,'default Rolling Valley needs a real walkable goat route');
 const initial=run(at(w,route.end)),projection=createSurvivalProjection(),select=createFieldSurvival();
 const poses=new Set();let grazing=false;
 for(let i=0;i<120;i++){
  const s=initial.presentationSnapshot(),a=domesticAnimal(s,id),f=projection(s,'p1').find(q=>q.id==='survival:Goat:home:'+id);
  assert.deepEqual(f.position,a.position);assert.ok(projection(s,'p1').length<=4);
  assert.ok(a.position.z>=route.start.z&&a.position.z<=route.end.z);assert.equal(a.position.y,route.start.y);
  poses.add(a.position.z);grazing||=a.activity==='grazing';advance(initial,1);
 }
 assert.ok(poses.size>=20&&grazing,'goat traverses actual safe ground, not an animated stationary prop');
 assert.deepEqual(initial.snapshot().survival,w.survival,'movement does not mutate herd ledgers');
 assert.equal(initial.snapshot().revision,w.revision);
 // The player occupies a pasture cell outside the kitchen but close enough
 // throughout the one-block route. One real harvested barley feeds the goat.
 const k=initial.snapshot();assert.equal(atKitchen(k,'p1'),false);
 assert.equal(atDomesticAnimal(k,'p1',id),true);assert.equal(select(k,'p1').intent.node,id);
 const pre=domesticAnimal(k,id).position,raw=initial.save(),c=act(initial,{type:'feed-goat',node:id}),fed=initial.snapshot();
 assert.equal(fed.settlement.grain,k.settlement.grain-1);
 assert.equal(domesticAnimal(fed,id).activity,'resting');assert.deepEqual(domesticAnimal(fed,id).position,pre);
 assert.equal(initial.dispatch(c),fed.revision);
 assert.throws(()=>act(initial,{type:'feed-goat',node:id}),/resting goat/);
 const stationary=projection(initial.presentationSnapshot(),'p1');
 advance(initial,1);assert.equal(projection(initial.presentationSnapshot(),'p1'),stationary);
 advance(initial,milkTicks-2);assert.deepEqual(domesticAnimal(initial.snapshot(),id).position,pre);
 const mid=initial.save(),restored=run(restore(mid));
 advance(initial,1);advance(restored,1);
 assert.equal(restored.save(),initial.save());assert.deepEqual(domesticAnimal(initial.snapshot(),id),domesticAnimal(restored.snapshot(),id));
 assert.deepEqual(domesticAnimal(initial.snapshot(),id).position,pre,'no jump on delivery');
 assert.equal(foodStock(initial.snapshot().survival,'p1').milk,1);
 assert.equal(replay(raw,[event(k.clock,c),event(k.clock+milkTicks,null)]),initial.save());
});

test('JW528 real terrain commands alter pasture connectivity, remove blocked animal reach, and restore movement without changing ownership',async()=>{
 const {pastureRoute}=await import('../.typed-build/packages/world-kernel/pasture.js');
 const {domesticAnimal,atDomesticAnimal,atKitchen}=await import('../.typed-build/packages/world-kernel/survival.js');
 const w=goatFarm(),id=node(w,2).id,route=pastureRoute(w,-1),p={...route.start,x:route.start.x-1};
 const r=run(at(w,p)),original=r.save(),start=r.tick;
 const end=route.end,root={...end,y:end.y-1};
 const mined=act(r,{type:'mine',position:root}),changed=r.snapshot();
 assert.notEqual(pastureRoute(changed,-1),route);assert.notEqual(pastureRoute(changed,-1)?.end.z,end.z,'hole cuts the old route');
 assert.equal(changed.survival.herd[id].owner,'p1');
 const replaced=act(r,{type:'build',position:root,material:'dirt'}),restored=r.snapshot();
 assert.deepEqual(pastureRoute(restored,-1),route);assert.deepEqual(domesticAnimal(restored,id),domesticAnimal(w,id));
 assert.equal(replay(original,[event(start,mined),event(start,replaced)]),r.save());
 // A building can obstruct the same column. This is an actual committed
 // mine-then-place, not a second terrain representation.
 const dig=act(r,{type:'mine',position:root});const build=act(r,{type:'build',position:end,material:'dirt'});
 assert.ok(dig&&build);assert.notEqual(pastureRoute(r.snapshot(),-1)?.end.z,end.z);
 const clear=act(r,{type:'mine',position:end});act(r,{type:'build',position:root,material:'dirt'});
 assert.ok(clear);assert.deepEqual(pastureRoute(r.snapshot(),-1),route);
 // Block the primary lane: relocate to a clear reserve without losing ownership.
 let chunks=r.snapshot().chunks;
 for(let z=2;z<=5;z++){const {generatedElevation}=await import('../.typed-build/packages/world-kernel/geography.js');chunks=writeEdit(chunks,{x:route.start.x,y:generatedElevation(w.seed,route.start.x,z,2)+1,z},'stone');}
 const alternate={...r.snapshot(),chunks},reserve=pastureRoute(alternate,-1);
 assert.ok(reserve&&reserve.start.z>=6&&reserve.end.z<=8);
 assert.deepEqual(alternate.survival,w.survival);
 const reopen=run(at(alternate,p)),blockedSave=reopen.save();
 const unblocked=act(reopen,{type:'mine',position:route.start});
 assert.equal(pastureRoute(reopen.snapshot(),-1).start.z,route.start.z);
 assert.deepEqual(reopen.snapshot().survival,alternate.survival);
 assert.equal(replay(blockedSave,[event(alternate.clock,unblocked)]),reopen.save());
 const near=at(alternate,reserve.end);
 assert.equal(atKitchen(near,'p1'),false);assert.equal(atDomesticAnimal(near,'p1',id),true);
 assert.equal(canFeed(near,'p1',id),true);
 assert.deepEqual(createSurvivalProjection()(near,'p1','domestic:'+id)[0].position,domesticAnimal(near,id).position);
 const feedRuntime=run(near),raw=feedRuntime.save(),feed=act(feedRuntime,{type:'feed-goat',node:id});
 advance(feedRuntime,milkTicks);
 assert.equal(replay(raw,[event(near.clock,feed),event(near.clock+milkTicks,null)]),feedRuntime.save());
 assert.equal(foodStock(restore(feedRuntime.save()).survival,'p1').milk,1);
 // Block the refuge overhead as well. There is no valid direct interaction
 // with a nonexistent pose, but the historic kitchen command still works.
 const {generatedElevation}=await import('../.typed-build/packages/world-kernel/geography.js');
 for(let z=6;z<=8;z++)chunks=writeEdit(chunks,{x:route.start.x,y:generatedElevation(w.seed,route.start.x,z,2)+2,z},'stone');
 const blocked=at({...r.snapshot(),chunks},p);
 assert.equal(pastureRoute(blocked,-1),null);assert.equal(domesticAnimal(blocked,id),null);
 assert.equal(atKitchen(blocked,'p1'),false);assert.equal(atDomesticAnimal(blocked,'p1',id),false);
 assert.equal(canFeed(blocked,'p1',id),false);
 assert.equal(canFeed(at(blocked,plot(w.seed,'cottage')),'p1',id),true,'historical cottage commands retain admission');
 assert.equal(createSurvivalProjection()(blocked,'p1').some(x=>x.id==='survival:Goat:home:'+id),false);
});

test('JW528 chicken pasture feeding uses personal ownership and egg completion resumes deterministic movement',async()=>{
 const {domesticAnimal,canFeedChicken,atKitchen,eggTicks,eggStock,atDomesticAnimal}=await import('../.typed-build/packages/world-kernel/survival.js');
 const {pastureRoute}=await import('../.typed-build/packages/world-kernel/pasture.js');
 let w=harvest(farm(),1),n=node(w,4),r=run(at(w,survivalPosition(w,n)));
 act(r,{type:'tame-chicken',node:n.id});w=r.snapshot();
 const route=pastureRoute(w,-2);assert.ok(route.end.z>route.start.z);
 const p=route.end;{
  const k=run(at(at(w,p),p,'p2'));
  assert.equal(atKitchen(k.snapshot(),'p1'),false);
  assert.equal(atDomesticAnimal(k.snapshot(),'p1',n.id),true);
  assert.equal(canFeedChicken(k.snapshot(),'p2',n.id),false);
  assert.equal(createFieldSurvival()(k.snapshot(),'p1').intent.type,'feed-chicken');
  const pos=domesticAnimal(k.snapshot(),n.id).position;act(k,{type:'feed-chicken',node:n.id});
  advance(k,eggTicks-1);assert.deepEqual(domesticAnimal(k.snapshot(),n.id).position,pos);
  advance(k,1);assert.equal(eggStock(k.snapshot().survival,'p1'),1);
  assert.deepEqual(domesticAnimal(k.snapshot(),n.id).position,pos);
  assert.equal(encode(restore(k.save())),k.save());
 }
});

test('JW529 track a specific moving domestic animal and select its canonical feed without substituting a different animal',async()=>{
 const {domesticAnimal,atKitchen,atDomesticAnimal,eggTicks,canFeedChicken}=await import('../.typed-build/packages/world-kernel/survival.js');
 const {domesticPrefix}=await import('../.typed-build/game/domestic-target.js');
 const {pastureRoute}=await import('../.typed-build/packages/world-kernel/pasture.js');
 const {generatedElevation}=await import('../.typed-build/packages/world-kernel/geography.js');
 let w=harvest(goatFarm(),1,2),bird=node(w,4),goat=node(w,2);
 let r=run(at(w,survivalPosition(w,bird)));act(r,{type:'tame-chicken',node:bird.id});w=r.snapshot();
 const route=pastureRoute(w,-2),id=domesticPrefix+bird.id,goatId=domesticPrefix+goat.id;
 const home=plot(w.seed,'cottage'),track=createTrailTracker(),select=createFieldSurvival();
 w=at(w,route.end);r=run(w);
 const pins=survey(w,'p1'),pin=pins.find(p=>p.id===id),gp=pins.find(p=>p.id===goatId);
 assert.equal(pin.kind,'Farm chicken');assert.equal(gp.kind,'Herd goat');
 assert.equal(pins.some(p=>p.id===bird.id),false,'wild identity is not also marked');
 assert.equal(survey(w,'p2').some(p=>p.id===id),false);
 assert.equal(track(w,'p2',pin),undefined);
 const poses=new Set();
 for(let i=0;i<100;i++){
  const current=r.presentationSnapshot(),target=track(current,'p1',pin),actual=domesticAnimal(current,bird.id);
  assert.equal(target.id,id);assert.equal(target.x,actual.position.x);assert.equal(target.z,actual.position.z);
  poses.add(target.z);advance(r,1);
 }
 assert.ok(poses.size>10,'bearing tracks the moving figure, not its old map location');
 // Both actions are valid at the cottage. Tracking the chicken must win over
 // the old herd-first priority, and resting chicken must not retarget the goat.
 const before=at(r.snapshot(),home),f=select(before,'p1',id),g=select(before,'p1',goatId);
 assert.equal(f.intent.type,'feed-chicken');assert.equal(f.intent.node,bird.id);
 assert.equal(g.intent.type,'feed-goat');assert.equal(g.intent.node,goat.id);
 assert.equal(select(before,'p1').intent.node,goat.id);
 r=run(before);const c=act(r,f.intent),fed=r.snapshot();
 assert.equal(fed.settlement.grain,before.settlement.grain-1);
 assert.equal(fed.survival.herd[goat.id].ready,null);
 assert.equal(fed.survival.poultry.p1.feeds,1);assert.notEqual(select(fed,'p1',id)?.intent.type,'feed-goat');
 assert.equal(r.dispatch(c),fed.revision);
 let chunks=fed.chunks;
 for(let z=3;z<=5;z++)chunks=writeEdit(chunks,{x:route.start.x,y:generatedElevation(w.seed,route.start.x,z,2)+1,z},'stone');
 const alternate={...fed,chunks},reserve=pastureRoute(alternate,-2),newPin=track(alternate,'p1',pin);
 assert.ok(reserve&&reserve.start.z>=6);assert.equal(newPin.id,id);
 assert.equal(newPin.z,domesticAnimal(alternate,bird.id).position.z);
 for(let z=6;z<=8;z++)chunks=writeEdit(chunks,{x:route.start.x,y:generatedElevation(w.seed,route.start.x,z,2)+1,z},'stone');
 const blocked={...fed,chunks};assert.equal(track(blocked,'p1',pin),undefined,'fully obstructed animal is not silently replaced by a wild or other owned target');
 assert.equal(survey(blocked,'p1').some(p=>p.id===id),false);
 assert.equal(atKitchen(w,'p1'),false);assert.equal(atDomesticAnimal(w,'p1',bird.id),true);assert.equal(canFeedChicken(w,'p1',bird.id),true);
 assert.equal(select(w,'p1',id).intent.node,bird.id);
 assert.equal(select(w,'p1').intent.node,bird.id,'closest reachable animal wins when untracked');
 advance(r,eggTicks);assert.equal(restore(r.save()).survival.poultry.p1.ready,null);
});

test('JW530 tracked owned livestock retains its figure under a saturated mixed-farm budget',async()=>{
 const {domesticAnimal,rootGardenPosition}=await import('../.typed-build/packages/world-kernel/survival.js');
 const {domesticPrefix}=await import('../.typed-build/game/domestic-target.js');
 let w=nurseryFixture(),r=run(w);act(r,{type:'breed-goats'});advance(r,breedingTicks+kidGrowthTicks);
 w=harvest(harvest(r.snapshot(),1,4),1,5);
 const bird=node(w,4);r=run(at(w,survivalPosition(w,bird)));act(r,{type:'tame-chicken',node:bird.id});
 w=r.snapshot();r=run(at(w,rootGardenPosition(w,'p1')));act(r,{type:'plant-roots',crop:0});w=r.snapshot();
 const projection=createSurvivalProjection(),ordinary=projection(w,'p1');
 const ids=[...Object.keys(w.survival.herd),bird.id],contains=(figures,id)=>figures.some(f=>f.id.endsWith(':home:'+id));
 assert.equal(ordinary.length,4);assert.ok(ordinary.some(f=>f.kind==='RootSprouts'));
 const omitted=ids.find(id=>!contains(ordinary,id));assert.ok(omitted,'fixture actually exceeds the local figure budget');
 const tracked=projection(w,'p1',domesticPrefix+omitted);
 assert.equal(tracked.length,4);assert.ok(contains(tracked.slice(0,1),omitted),'selected animal survives even a one-slot GPU remainder');
 assert.deepEqual(tracked[0].position,domesticAnimal(w,omitted).position);
 assert.equal(projection(w,'p1',domesticPrefix+omitted),tracked,'stationary frames reuse references');
 assert.deepEqual(projection(w,'p1',domesticPrefix+'forged'),ordinary);
 assert.deepEqual(projection(w,'p1'),ordinary);
 const peer=at(w,w.entities.p1.position,'p2'),peerOrdinary=projection(peer,'p2');
 assert.equal(projection(peer,'p2',domesticPrefix+bird.id),peerOrdinary,'other player cannot prioritize a private chicken');
});

test('JW531 resident husbandry consumes a delivered barley only after the builder assigns care, preserves bread reserve and replays away from home',async()=>{
 const w=goatFarm(),home=plot(w.seed,'cottage'),r=run(at(w,home)),before=r.snapshot();
 const cmd=act(r,{type:'set-herd-care',enabled:true});
 assert.equal(r.dispatch(cmd),r.revision);assert.equal(r.snapshot().settlement.herdCare.enabled,true);
 assert.equal(r.snapshot().settlement.grain,before.settlement.grain);
 assert.throws(()=>act(r,{type:'set-herd-care',enabled:true}),/already/);
 const assigned=r.snapshot(),away=run(at(assigned,base().entities.p1.position)),raw=away.save(),start=away.tick;
 const until=160-assigned.settlement.progress;
 advance(away,until+(3-assigned.settlement.grain)*160-1);
 assert.equal(away.snapshot().settlement.herdCare.fed,0);
 advance(away,1);
 const fed=away.snapshot(),id=node(w,2).id;
 assert.equal(fed.settlement.herdCare.fed,1);assert.equal(fed.settlement.grain,3);
 assert.equal(fed.survival.feeds,1);assert.equal(fed.survival.herd[id].ready,fed.clock+milkTicks);
 assert.equal(fed.settlement.harvests,fed.settlement.grain+fed.survival.feeds);
 assert.equal(fed.revision,assigned.revision);assert.deepEqual(fed.entities.rowan.position,home);
 assert.equal(replay(raw,[event(away.tick,null)]),away.save());
 const mid=run(restore(away.save()));advance(away,milkTicks);advance(mid,milkTicks);
 assert.equal(mid.save(),away.save());assert.equal(foodStock(away.snapshot().survival,'p1').milk,1);
 assert.equal(away.snapshot().settlement.herdCare.fed,1,'resting goat was not fed again');
 advance(away,80);assert.equal(away.snapshot().settlement.herdCare.fed,2,'the next eligible real delivery starts another milk cycle');
});

test('JW531 resident care is opt-in, builder-only, pausable and cannot duplicate manual harvest or use obstructed animals',async()=>{
 const {pastureRoute}=await import('../.typed-build/packages/world-kernel/pasture.js');
 const {generatedElevation}=await import('../.typed-build/packages/world-kernel/geography.js');
 const w=goatFarm(),home=plot(w.seed,'cottage'),field=plot(w.seed,'field'),id=node(w,2).id;
 const original=run(at(w,home));advance(original,640);assert.equal(original.snapshot().settlement.herdCare,undefined);assert.equal(original.snapshot().survival.feeds,0);
 const r=run(at(at(original.snapshot(),home),home,'p2'));assert.throws(()=>act(r,{type:'set-herd-care',enabled:true},'p2'),/builder/);
 assert.throws(()=>act(run(at(w,base().entities.p1.position)),{type:'set-herd-care',enabled:true}),/cottage/);
 assert.throws(()=>playerCommand({type:'set-herd-care',enabled:true},'p1',1,0),/not admitted/);
 const raw=r.save(),start=r.tick,enable=act(r,{type:'set-herd-care',enabled:true});
 assert.equal(gameplayFeedback(original.snapshot(),r.snapshot(),'p1'),'Rowan assigned to herd care');
 assert.equal(replay(raw,[event(start,enable)]),r.save());
 // A manual early reap produces one shared crop without scheduling a second
 // hidden debit; the next natural delivery may tend the herd.
 let manual=run(at(r.snapshot(),field));advance(manual,120);act(manual,{type:'harvest-barley',crop:manual.snapshot().settlement.harvests});
 assert.equal(manual.snapshot().settlement.herdCare.fed,0);
 const before=manual.snapshot();manual.suspend();manual.advance(20000);manual.start();assert.deepEqual(manual.snapshot(),before);
 advance(manual,160);assert.equal(manual.residentHerdFeeds(),1);assert.equal(gameplayFeedback(before,manual.snapshot(),'p1'),'Rowan fed the herd · milk in 12s');
 const persisted=manual.save();assert.equal(encode(restore(persisted)),persisted);
 for(const mutate of [
  s=>s.settlement.herdCare.fed++,
  s=>s.settlement.herdCare.lastFed=s.clock+1,
  s=>s.settlement.herdCare.changes++,
  s=>s.settlement.herdCare.started=s.clock+1,
  s=>delete s.settlement.herdCare.lastFed
 ]){const corrupt=JSON.parse(persisted);mutate(corrupt);assert.throws(()=>encode(corrupt));}
 const paused=run(at(manual.snapshot(),home));act(paused,{type:'set-herd-care',enabled:false});advance(paused,640);assert.equal(paused.residentHerdFeeds(),1);
 assert.equal(paused.snapshot().survival.herd[id].ready,null);assert.equal(paused.snapshot().settlement.herdCare.enabled,false);
 // A player may pause and resume without losing the historical debit count.
 act(paused,{type:'set-herd-care',enabled:true});const resumed=paused.snapshot(),lane=pastureRoute(resumed,-1);
 let chunks=resumed.chunks;for(let z=2;z<=8;z++)chunks=writeEdit(chunks,{x:lane.start.x,y:generatedElevation(w.seed,lane.start.x,z,2)+1,z},'stone');
 const obstructed=run({...resumed,chunks});advance(obstructed,160);assert.equal(obstructed.residentHerdFeeds(),1);assert.equal(obstructed.snapshot().survival.herd[id].ready,null);
 // The assignment survives the chapter upgrade; spending bread grain cannot
 // accidentally discard care history.
 const feast=run(at(paused.snapshot(),site(w.seed)));act(feast,{type:'settle',plan:'feast'});
 assert.deepEqual(feast.snapshot().settlement.herdCare,resumed.settlement.herdCare);
});

test('JW531 Rowan shares the manual goat ledger, skips a goat already fed by the player and stops at the milk storage cap',async()=>{
 const {foodCapacity}=await import('../.typed-build/packages/world-kernel/survival.js');
 const fixture=nurseryFixture(),r=run(at(fixture,plot(fixture.seed,'cottage')));
 advance(r,480);const ids=Object.keys(r.snapshot().survival.herd).sort();assert.equal(ids.length,2);
 act(r,{type:'set-herd-care',enabled:true});act(r,{type:'feed-goat',node:ids[0]});
 advance(r,160);const fed=r.snapshot();
 assert.equal(fed.settlement.herdCare.fed,1);assert.equal(fed.survival.feeds,2);
 assert.equal(fed.survival.herd[ids[0]].ready,fed.clock+milkTicks-160);
 assert.equal(fed.survival.herd[ids[1]].ready,fed.clock+milkTicks);
 advance(r,5000);const capped=r.snapshot();
 assert.equal(foodStock(capped.survival,'p1').milk,foodCapacity);
 assert.equal(capped.survival.feeds,foodCapacity);
 assert.equal(capped.settlement.herdCare.fed,foodCapacity-1);
 assert.equal(capped.settlement.harvests,capped.settlement.grain+capped.survival.feeds);
 assert.equal(encode(restore(r.save())),r.save());
 advance(r,640);assert.equal(r.residentHerdFeeds(),foodCapacity-1);
});

test('JW532 early wildlife encounters explain real prerequisites without granting rewards, and guide to forage',async()=>{
 const {wildlifeEncounter,findFood}=await import('../.typed-build/game/survival-hud.js');
 const w=base(),goat=node(w,2),bird=node(w,4),near=at(w,survivalPosition(w,goat));
 const encounter=wildlifeEncounter(near,'p1',localSurvival(near,'p1',6));
 assert.equal(encounter.node.id,goat.id);
 assert.match(encounter.hint,/barley field.*ration/i);
 assert.equal(fieldSurvival(near,'p1',[goat]),undefined,'no free taming in the opening chapter');
 assert.equal(wildlifeEncounter(w,'p1',[goat]),undefined,'distant wildlife must not imply reach');
 const birdWorld=at(w,survivalPosition(w,bird));
 assert.match(wildlifeEncounter(birdWorld,'p1',[bird]).hint,/barley field.*root/i);
 const damaged={...near,chunks:writeEdit(near.chunks,{...survivalPosition(w,goat),y:survivalPosition(w,goat).y-1},null)};
 assert.equal(wildlifeEncounter(damaged,'p1',[goat]),undefined,'unsupported animal cannot be tracked as a live encounter');
 const food=findFood(w,'p1');assert.ok(food);assert.ok(['Berries','Roots','Mushrooms'].includes(food.kind));
 assert.ok(localSurvival(w,'p1',24).some(n=>n.id===food.id));
 assert.equal(findFood(createPhysicalWorld(17),'p1'),undefined);
 let grown=harvest(harvest(farm(),0),1),r=run(at(grown,plot(grown.seed,'cottage')));
 act(r,{type:'cook-food',recipe:'trail'});grown=at(r.snapshot(),survivalPosition(w,goat));
 assert.equal(wildlifeEncounter(grown,'p1',[goat]),undefined,'eligible wildlife uses the actual tame command');
 assert.equal(fieldSurvival(grown,'p1',[goat]).intent.type,'tame-goat');
});

test('JW532 improved animal silhouettes stay grounded and within the owned species budget',()=>{
 for(const kind of ['Goat','Kid','Chicken']){
  const mesh=survivalMesh(kind);
  assert.ok(mesh.positions.length/9<=200);
  assert.equal(mesh.positions.length,mesh.normals.length);assert.equal(mesh.positions.length,mesh.colors.length);
  assert.ok(mesh.positions.every(Number.isFinite));
  const ys=Array.from(mesh.positions).filter((_,i)=>i%3===1);
  assert.equal(Math.min(...ys),0);assert.ok(Math.max(...ys)<=1.1);
  assert.ok(Array.from(mesh.colors).some(c=>c<.15),'distinct dark eye detail exists');
 }
});
