import {Runtime} from './index.js';
import {restore} from './snapshot.js';
import {decodeCommand} from '../world-kernel/commands.js';

export type Event = Readonly<{clock:number;command:ReturnType<typeof decodeCommand>|null}>;
export const segmentLimit=32;
export const tickLimit=12000;

export function event(clock:number,input:unknown):Event{
 if(!Number.isSafeInteger(clock)||clock<0)throw Error('Invalid event clock');
 return {clock,command:input===null?null:decodeCommand(input)};
}

export function replay(base:string,events:readonly Event[]):string{
 if(!Array.isArray(events)||events.length>segmentLimit)throw Error('Invalid journal length');
 const runtime=new Runtime(restore(base));
 runtime.start();
 const start=runtime.tick;
 for(const entry of events){
  const step=event(entry.clock,entry.command);
  if(step.clock<runtime.tick||step.clock-start>tickLimit)throw Error('Invalid journal chronology');
  while(runtime.tick<step.clock)runtime.advance(Math.min(5,step.clock-runtime.tick)*50);
  if(step.command!==null){
   if(step.command.revision!==runtime.snapshot().revision)throw Error('Invalid journal revision');
   runtime.dispatch(step.command);
  }
 }
 return runtime.save();
}
