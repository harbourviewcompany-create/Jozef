import type {PhysicalWorld} from '../packages/world-kernel/contracts.js';

// One borrowed detached, already-observed simulation snapshot for the first
// pending save. No speculative command result may enter here. As soon as any
// durable publication arrives, return to the normal committed authority.
export function pendingPresentation(){
 let prior:PhysicalWorld|undefined;
 return {
  begin(pending:number,revision:number,observed:PhysicalWorld|undefined){
   if(pending===0)prior=observed?.revision===revision?observed:undefined;
  },
  retire(){prior=undefined;},
  select(committed:PhysicalWorld|undefined){return prior??committed;},
 };
}
