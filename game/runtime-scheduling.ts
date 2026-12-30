// JW422: task ownership, not another world or wall-clock authority.
// Timer callbacks may be delayed by the browser; Runtime.advance owns fixed
// ticks and its existing catch-up cap. Never synthesize extra display frames.
export function elapsedClock(){
 let previous:number|undefined;
 return {
  reset(){previous=undefined;},
  sample(now:number,active:boolean){
   if(!Number.isFinite(now)||!active){previous=undefined;return 0;}
   const elapsed=previous===undefined||now<previous?0:now-previous;
   previous=now;return elapsed;
  }
 };
}
type TimerPort={schedule:(delay:number,work:()=>void)=>number;cancel:(handle:number)=>void};
export function separateRuntimeTasks(port:TimerPort,simulation:()=>void,checkpoint:()=>void){
 let running=false,epoch=0,sim:number|undefined,save:number|undefined;
 function scheduleSimulation(generation:number){
  sim=port.schedule(25,()=>{if(!running||generation!==epoch)return;sim=undefined;simulation();if(running&&generation===epoch)scheduleSimulation(generation);});
 }
 function scheduleCheckpoint(generation:number){
  save=port.schedule(100,()=>{if(!running||generation!==epoch)return;save=undefined;checkpoint();if(running&&generation===epoch)scheduleCheckpoint(generation);});
 }
 return {
  start(){if(running)return;running=true;const generation=++epoch;scheduleSimulation(generation);scheduleCheckpoint(generation);},
  stop(){if(!running)return;running=false;epoch++;if(sim!==undefined)port.cancel(sim);if(save!==undefined)port.cancel(save);sim=save=undefined;}
 };
}
