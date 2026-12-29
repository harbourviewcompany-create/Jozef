import type {Runtime} from '../packages/runtime/index.js';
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

// Capture the exact detached reducer state synchronously after a successful
// prepared save, before another command or simulation tick can run. It is not
// published until the matching raw string is durably finalized. If allocation
// or capture fails, retain the already validated raw checkpoint as fallback.
export function capturePendingPresentation(runtime:Pick<Runtime,'presentationSnapshot'>):PhysicalWorld|undefined{
 try{const snapshot=runtime.presentationSnapshot();return 'entities' in snapshot?snapshot:undefined;}catch{return undefined;}
}
