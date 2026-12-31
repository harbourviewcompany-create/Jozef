import test from 'node:test';
import assert from 'node:assert/strict';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {encode,restore} from '../.typed-build/packages/runtime/snapshot.js';
import {event,replay} from '../.typed-build/packages/runtime/replay.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {canonicalTree,treeSlots,treeCellRandom,nearestHarvestTree,REGROW_TICKS,hasHatchet,canCraftHatchet} from '../.typed-build/packages/world-kernel/woodland.js';
import {generatedElevation} from '../.typed-build/packages/world-kernel/geography.js';
import {resolveJournalSelection} from '../.typed-build/game/chapter-journal.js';
import {gameplayFeedback} from '../.typed-build/game/journey.js';
import {adventureCharacterMesh} from '../.typed-build/game/frontier-assets.js';
import {playerCommand} from '../.typed-build/server/actions.js';
function fixture(){
 const w=createPhysicalWorld(17,2),tree=treeSlots(treeCellRandom(w.seed,1,1),1,1).find(t=>canonicalTree(w.seed,t.id));
 const x=Math.floor(tree.x),z=Math.floor(tree.z),y=generatedElevation(w.seed,x,z,2)+1;
 const positioned={...w,entities:{...w.entities,p1:{...w.entities.p1,position:{x,y,z}}}};
 assert.equal(nearestHarvestTree(positioned,'p1'),tree.id);
 const r=new Runtime(positioned);r.start();
 return {r,tree,x,y,z};
}
const craft={type:'craft-hatchet',id:'hatchet',actor:'p1',revision:2};
function resources(){
 const {r,tree,x,y,z}=fixture();
 r.dispatch({type:'harvest-renewable',id:'wood',actor:'p1',tree:tree.id,revision:0});
 r.dispatch({type:'mine',id:'stone',actor:'p1',position:{x,y:y-4,z},revision:1});
 for(let i=0;i<REGROW_TICKS;i++)r.advance(50);
 return {r,tree};
}
test('JW442 stone hatchet recipe charges exact resources, persists once, gives double wood and retains historical replay',()=>{
 const {r,tree}=resources(),before=r.snapshot(),base=r.save();
 assert.equal(canCraftHatchet(before,'p1'),true);assert.equal(canCraftHatchet(before,'p2'),false);
 assert.deepEqual(resolveJournalSelection(before,'p1',{actor:'p1',id:'hatchet'}),{type:'craft-hatchet'});
 assert.equal(resolveJournalSelection(before,'p2',{actor:'p1',id:'hatchet'}),undefined);
 r.dispatch(craft);const made=r.snapshot();
 assert.equal(made.woodland.wood.p1,0);assert.equal(made.players.p1.stone,0);
 assert.equal(hasHatchet(made,'p1'),true);assert.equal(hasHatchet(made,'p2'),false);
 assert.equal(gameplayFeedback(before,made,'p1'),'Stone hatchet crafted!');
 assert.equal(r.dispatch(craft),3);assert.throws(()=>r.dispatch({...craft,id:'twice',revision:3}),/Need 1 wood/);
 assert.equal(r.save(),replay(base,[event(REGROW_TICKS,craft)]));
 assert.deepEqual(new Runtime(restore(r.save())).snapshot(),made);
 const chop={type:'chop-hatchet',id:'chop',actor:'p1',tree:tree.id,revision:3};
 r.dispatch(chop);const chopped=r.snapshot();
 assert.equal(chopped.woodland.wood.p1,2);assert.equal(chopped.woodland.hatchets.p1,1);
 assert.equal(gameplayFeedback(made,chopped,'p1'),'+2 wood');assert.equal(r.dispatch(chop),4);
 assert.equal(r.save(),replay(base,[event(REGROW_TICKS,craft),event(REGROW_TICKS,chop)]));
 assert.equal(r.presentationSnapshot().woodland.hatchets.p1,1);assert.ok(Object.isFrozen(r.presentationSnapshot().woodland.hatchets));
 const corrupt=structuredClone(chopped);corrupt.woodland.hatchets.p1=999;assert.throws(()=>encode(corrupt),/Invalid wood inventory/);
});
test('JW442 unavailable recipe, missing tool and shared protocol refuse mutation; old hand harvest remains one wood',()=>{
 const {r,tree}=fixture();assert.throws(()=>r.dispatch({...craft,revision:0}),/Need 1 wood/);
 assert.throws(()=>r.dispatch({type:'chop-hatchet',id:'fake',actor:'p1',tree:tree.id,revision:0}),/Craft a stone hatchet/);
 const old=r.snapshot();r.dispatch({type:'harvest-renewable',id:'wood',actor:'p1',tree:tree.id,revision:0});
 assert.equal(gameplayFeedback(old,r.snapshot(),'p1'),'+1 wood');assert.equal(r.snapshot().woodland.hatchets,undefined);
 assert.throws(()=>playerCommand({type:'craft-hatchet'},'p1',1,0),/not admitted/);
 assert.throws(()=>playerCommand({type:'chop-hatchet',tree:tree.id},'p1',1,0),/not admitted/);
});
test('JW442 visible Adventure hatchet keeps planted foot and bounded deterministic geometry at all stride phases',()=>{
 for(const daddy of [true,false])for(let i=-18;i<=18;i++){
  const bare=adventureCharacterMesh(daddy,i/12),held=adventureCharacterMesh(daddy,i/12,true);
  assert.equal(held.positions.length-bare.positions.length,36*9);
  assert.ok(held.positions.length/9<=1500);assert.deepEqual(held,adventureCharacterMesh(daddy,i/12,true));
  let low=Infinity;for(let j=1;j<held.positions.length;j+=3)low=Math.min(low,held.positions[j]);
  assert.ok(Math.abs(low)<1e-6);
 }
});

test('JW442-A only committed harvests produce bounded chopping poses, never a rejected or mismatched action',async()=>{
 const {woodlandGesture,chopPhase,chopAngle,CHOP_MS}=await import('../.typed-build/game/woodland-gesture.js');
 const {r,tree}=resources();const before=r.snapshot();r.dispatch(craft);const equipped=r.snapshot();
 const chop={type:'chop-hatchet',id:'chop-animation',actor:'p1',tree:tree.id,revision:3};
 r.dispatch(chop);const after=r.snapshot();
 assert.deepEqual(woodlandGesture(equipped,after,'p1',chop),{kind:'chop',hatchet:true});
 assert.equal(woodlandGesture(equipped,equipped,'p1',chop),undefined);
 assert.equal(woodlandGesture(equipped,after,'p2',chop),undefined);
 assert.equal(woodlandGesture(equipped,after,'p1',{...chop,tree:'not-a-tree'}),undefined);
 assert.equal(woodlandGesture(before,equipped,'p1',craft),undefined);
 const hand=fixture(),handBefore=hand.r.snapshot(),harvest={type:'harvest-renewable',id:'hand-animation',actor:'p1',tree:hand.tree.id,revision:0};
 hand.r.dispatch(harvest);assert.deepEqual(woodlandGesture(handBefore,hand.r.snapshot(),'p1',harvest),{kind:'chop',hatchet:false});
 assert.equal(chopPhase(-1),0);assert.equal(chopPhase(NaN),0);assert.equal(chopPhase(CHOP_MS),0);
 assert.equal(chopAngle(100),0);
 for(let phase=0;phase<8;phase++){
  assert.equal(chopPhase(CHOP_MS*phase/8),phase);
  for(const daddy of [true,false])for(const hatchet of [true,false])for(const gait of [-1,0,1]){
   const idle=adventureCharacterMesh(daddy,gait,hatchet),strike=adventureCharacterMesh(daddy,gait,hatchet,phase);
   assert.equal(strike.positions.length,idle.positions.length);
   if(phase===0)assert.deepEqual(strike,idle);
   else assert.notDeepEqual(strike.positions,idle.positions);
   // First 2 leg/boot meshes and lower bound stay unchanged: action is an arm-only articulation.
   assert.deepEqual(strike.positions.slice(0,1080),idle.positions.slice(0,1080));
   let low=Infinity;for(let i=1;i<strike.positions.length;i+=3)low=Math.min(low,strike.positions[i]);
   assert.ok(Math.abs(low)<1e-6);
  }
 }
});
