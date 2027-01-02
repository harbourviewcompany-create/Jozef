// Stable, detached terrain identities for presentation only. Never expose an
// authoritative reducer object to a renderer, and never compare serialized worlds.
import type {World,PhysicalWorld,ChunkEdits,ChunkDirectory,FlatEdits} from '../world-kernel/contracts.js';
type State=World|PhysicalWorld;
export class PresentationSnapshots {
 private readonly chunks=new WeakMap<ChunkEdits,ChunkEdits>();
 private readonly directories=new WeakMap<ChunkDirectory,ChunkDirectory>();
 private readonly woodland=new WeakMap<NonNullable<PhysicalWorld['woodland']>,NonNullable<PhysicalWorld['woodland']>>();
 private detachedWoodland(state:State){
  if(!('entities' in state)||!state.woodland)return {};
  const woodland=state.woodland;
  let copy=this.woodland.get(woodland);
  if(!copy){const common={harvested:Object.freeze({...woodland.harvested}),wood:Object.freeze({...woodland.wood})};copy=woodland.version===1?Object.freeze({version:1,...common}):Object.freeze({version:2,...common,regrowAt:Object.freeze({...woodland.regrowAt}),nextRegrowth:woodland.nextRegrowth,...(woodland.hatchets?{hatchets:Object.freeze({...woodland.hatchets})}:{})});this.woodland.set(woodland,copy);}
  return {woodland:copy};
 }
 private readonly survival=new WeakMap<NonNullable<PhysicalWorld['survival']>,NonNullable<PhysicalWorld['survival']>>();
 private detachedSurvival(state:State){
  if(!('entities' in state)||!state.survival)return {};
  const s=state.survival;let copy=this.survival.get(s);
  if(!copy){
   const common={stock:Object.freeze({p1:Object.freeze({...s.stock.p1}),p2:Object.freeze({...s.stock.p2})}),regrowAt:Object.freeze({...s.regrowAt}),herd:Object.freeze(Object.fromEntries(Object.entries(s.herd).map(([id,g])=>[id,Object.freeze({...g})])))};
   if(s.version===1)copy=Object.freeze({...s,...common});
   else{
    const nutrition=Object.freeze({p1:Object.freeze({...s.nutrition.p1}),p2:Object.freeze({...s.nutrition.p2})});
    if(s.version===2)copy=Object.freeze({...s,...common,nutrition});
    else if(s.version===3)copy=Object.freeze({...s,...common,nutrition,breeding:Object.freeze({...s.breeding})});
    else copy=Object.freeze({...s,...common,nutrition,breeding:s.breeding?Object.freeze({...s.breeding}):null,pantry:Object.freeze({p1:Object.freeze({...s.pantry.p1}),p2:Object.freeze({...s.pantry.p2})}),...((s.version===5||s.version===6)?{gardens:Object.freeze({p1:Object.freeze({...s.gardens.p1}),p2:Object.freeze({...s.gardens.p2})})}:{}),...(s.version===6?{poultry:Object.freeze({p1:s.poultry.p1?Object.freeze({...s.poultry.p1}):null,p2:s.poultry.p2?Object.freeze({...s.poultry.p2}):null})}:{})});
   }
   this.survival.set(s,copy);
  }
  return {survival:copy};
 }
 private readonly quarry=new WeakMap<NonNullable<PhysicalWorld['quarried']>,NonNullable<PhysicalWorld['quarried']>>();
 private detachedQuarry(state:State){
  if(!('entities' in state)||!state.quarried)return {};
  let copy=this.quarry.get(state.quarried);
  if(!copy){copy=Object.freeze({...state.quarried});this.quarry.set(state.quarried,copy);}
  return {quarried:copy};
 }
 private readonly flat=new WeakMap<FlatEdits,FlatEdits>();
 copy(state:State):State {
  // The detached ledgers below were previously cloned a second time in
  // structuredClone(fields), then discarded. The directories can contain
  // thousands of entries. Remove all three before the general clone.
  const ledgers={...this.detachedSurvival(state),...this.detachedWoodland(state),...this.detachedQuarry(state)};
  if('entities' in state){
   const {survival:_,woodland:__,quarried:___,...rest}=state;state=rest;
  }
  if(state.version===1){
   const {edits,...fields}=state;
   let copy=this.flat.get(edits);
   if(!copy){copy=Object.freeze({...edits});this.flat.set(edits,copy);}
   return {...structuredClone(fields),...ledgers,edits:copy};
  }
  const {chunks,...fields}=state;
  let copy=this.directories.get(chunks);
  if(!copy){
   const entries:Record<string,ChunkEdits>={};
   for(const [key,chunk] of Object.entries(chunks)){
    if(!chunk)continue;
    let detached=this.chunks.get(chunk);
    if(!detached){detached=Object.freeze({...chunk});this.chunks.set(chunk,detached);}
    entries[key]=detached;
   }
   copy=Object.freeze(entries);
   this.directories.set(chunks,copy);
  }
  return {...structuredClone(fields),...ledgers,chunks:copy};
 }
}
