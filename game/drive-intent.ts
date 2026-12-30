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
 let last:DriveVector={x:0,z:0},at=-Infinity,armed=false;
 return {
  disarmOnNextFrame(){armed=true;last={x:1,z:0};},
  due(next:DriveVector,now:number,jump:boolean){
   const active=!!(next.x||next.z),changed=next.x!==last.x||next.z!==last.z;
   return jump||(!active&&(armed||changed))||active&&(changed?now-at>=100:now-at>=200);
  },
  accepted(next:DriveVector,now:number){last=next;at=now;armed=!!(next.x||next.z);}
 };
}
