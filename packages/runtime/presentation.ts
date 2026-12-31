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
 private readonly quarry=new WeakMap<NonNullable<PhysicalWorld['quarried']>,NonNullable<PhysicalWorld['quarried']>>();
 private detachedQuarry(state:State){
  if(!('entities' in state)||!state.quarried)return {};
  let copy=this.quarry.get(state.quarried);
  if(!copy){copy=Object.freeze({...state.quarried});this.quarry.set(state.quarried,copy);}
  return {quarried:copy};
 }
 private readonly flat=new WeakMap<FlatEdits,FlatEdits>();
 copy(state:State):State {
  if(state.version===1){
   const {edits,...fields}=state;
   let copy=this.flat.get(edits);
   if(!copy){copy=Object.freeze({...edits});this.flat.set(edits,copy);}
   return {...structuredClone(fields),...this.detachedWoodland(state),...this.detachedQuarry(state),edits:copy};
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
  return {...structuredClone(fields),...this.detachedWoodland(state),...this.detachedQuarry(state),chunks:copy};
 }
}
