import {UNIT} from '../packages/world-kernel/locomotion.js';
export type DriveVector=Readonly<{x:number;z:number}>;
export function driveVector(x:number,z:number):DriveVector{
 if(!Number.isFinite(x)||!Number.isFinite(z))return {x:0,z:0};
 const scale=UNIT/Math.max(1,Math.hypot(x,z));
 return {x:Math.trunc(x*scale),z:Math.trunc(z*scale)};
}
// Renew a 300 ms simulation lease at most every 100 ms for changing
// direction, or 200 ms for steady movement. A neutral release is immediate.
export function driveCadence(){
 let last:DriveVector={x:0,z:0},at=-Infinity,lastActiveAt=-Infinity,armed=false;
 return {
  disarmOnNextFrame(){armed=true;last={x:1,z:0};},
  due(next:DriveVector,now:number,jump:boolean){
   const active=!!(next.x||next.z),changed=next.x!==last.x||next.z!==last.z;
   // Release does not consume the next active renewal slot. Rapid taps
   // still cannot exceed the bounded active command cadence.
   return jump||(!active&&(armed||changed))||active&&(changed?now-lastActiveAt>=100:now-at>=200);
  },
  accepted(next:DriveVector,now:number){last=next;at=now;armed=!!(next.x||next.z);if(armed)lastActiveAt=now;}
 };
}

// Default new motion for ordinary mobile solo GPU play after the isolated
// JW401 browser certificate. Diagnostic graphics links stay fixed unless
// explicitly opted in; shared v2 must not admit the new drive protocol.
export function preferContinuousLocomotion(query:string|null,frontierQuery:string|null,shared:boolean,mobile:boolean):boolean{
 if(shared||query==='0'||frontierQuery==='0')return false;
 if(query==='1')return true;
 return query===null&&frontierQuery===null&&mobile;
}

// The same screen-space drive vector for held keyboard chords as the radial
// joystick. Ownership is presentation-only; the world still accepts drive
// commands through the existing durable gateway. A cancelled key must be
// released and pressed again, not revived by OS autorepeat.
const driveKeys:Readonly<Record<string,readonly [number,number]>>={
 ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],
 KeyA:[-1,0],KeyD:[1,0],KeyW:[0,-1],KeyS:[0,1]
};
export function keyboardDrive(){
 const held=new Set<string>();
 function vector(){
  let x=0,y=0;
  for(const key of held){const d=driveKeys[key]!;x+=d[0];y+=d[1];}
  const length=Math.max(1,Math.hypot(x,y));return {x:x/length,y:y/length};
 }
 return {
  handles(code:string){return Object.hasOwn(driveKeys,code);},
  press(code:string,repeat:boolean){if(Object.hasOwn(driveKeys,code)&&!repeat)held.add(code);return vector();},
  release(code:string){const changed=held.delete(code);return changed?vector():undefined;},
  clear(){held.clear();},
  get active(){return held.size>0;}
 };
}
