// Stable, detached terrain identities for presentation only. Never expose an
// authoritative reducer object to a renderer, and never compare serialized worlds.
import type {World,PhysicalWorld,ChunkEdits,ChunkDirectory,FlatEdits} from '../world-kernel/contracts.js';
type State=World|PhysicalWorld;
export class PresentationSnapshots {
 private readonly chunks=new WeakMap<ChunkEdits,ChunkEdits>();
 private readonly directories=new WeakMap<ChunkDirectory,ChunkDirectory>();
 private readonly flat=new WeakMap<FlatEdits,FlatEdits>();
 copy(state:State):State {
  if(state.version===1){
   const {edits,...fields}=state;
   let copy=this.flat.get(edits);
   if(!copy){copy=Object.freeze({...edits});this.flat.set(edits,copy);}
   return {...structuredClone(fields),edits:copy};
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
  return {...structuredClone(fields),chunks:copy};
 }
}
