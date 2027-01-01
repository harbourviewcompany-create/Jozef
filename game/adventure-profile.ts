import {WALK_UNIT,validWalkVector} from '../packages/world-kernel/subcell.js';
import {MOVE_INTERVAL} from './steering.js';

// The phone-tested Valley reference supplies interaction proportions and
// hysteresis, not another world authority. Select this profile explicitly until
// its integrated native-device preview has been accepted.
export function adventureLaunch(query:string){return new URLSearchParams(query).get('play')==='valley';}
// The natural terrain trial must be explicitly requested by a solo Adventure
// launch. Compatibility links and the established default must remain unchanged.
export function adventureTerrain(query:string,shared:boolean):'voxel'|'surface'{
 const p=new URLSearchParams(query);
 return !shared&&p.get('play')==='valley'&&p.get('terrain')==='surface'&&p.get('frontier')!=='0'?'surface':'voxel';
}
// Explicit new-world preview only; never relabel a historical save.
export function rollingValleyLaunch(query:string,shared:boolean):boolean{
 return adventureTerrain(query,shared)==='surface'&&new URLSearchParams(query).get('geography')==='rolling';
}
export function joystickTravel(padWidth:number,padHeight:number,thumbWidth:number,thumbHeight:number){
 const radius=(Math.min(padWidth,padHeight)-Math.max(thumbWidth,thumbHeight))/2-4;
 return Number.isFinite(radius)?Math.max(1,Math.min(96,radius)):24;
}
export type WalkPresentation=Readonly<{duration:number;heading:number}>;
export function committedWalkPresentation(duration:number,x:number,z:number):WalkPresentation|undefined{
 if(!Number.isFinite(duration)||duration<MOVE_INTERVAL||duration>540||!Number.isFinite(x)||!Number.isFinite(z)||Math.hypot(x,z)<1e-9)return;
 return {duration,heading:Math.atan2(x,z)};
}

const caps=[720,640,540] as const;
/** Bounded adaptive backing resolution, not a gate or a second render loop.
 * Observe only adjacent active gameplay frames; the existing diagnostics still
 * records ALL frames. Changes are rare and use the existing GPU resize owner. */
export function adventureResolution(){
 let tier=0,pressure=0,headroom=0,cooldown=0,previous:number|undefined;
 return {
  get cap(){return caps[tier]!;},
  reset(){previous=undefined;pressure=headroom=0;},
  observe(now:number,active:boolean){
   const elapsed=previous===undefined?0:now-previous;
   previous=active&&Number.isFinite(now)?now:undefined;
   if(!active||!Number.isFinite(elapsed)||elapsed<=0||elapsed>250){pressure=headroom=0;return false;}
   if(cooldown>0){cooldown--;return false;}
   if(elapsed>34){pressure++;headroom=0;}else{pressure=Math.max(0,pressure-1);headroom=elapsed<=19?headroom+1:0;}
   if(pressure>=16&&tier<caps.length-1){tier++;pressure=headroom=0;cooldown=48;return true;}
   if(headroom>=240&&tier>0){tier--;pressure=headroom=0;cooldown=120;return true;}
   return false;
  },
 };
}

// The pressure is speed, rather than a delay between whole cells. Fixed
// cadence plus bounded integer displacement preserves true analog direction.
export function analogWalkVector(x:number,z:number,strength:number){
 const length=Math.hypot(x,z);
 if(!Number.isFinite(length)||length===0||!Number.isFinite(strength)||strength<=0)return;
 const speed=Math.min(1,strength)*WALK_UNIT;
 const dx=Math.trunc(x/length*speed),dz=Math.trunc(z/length*speed);
 return validWalkVector(dx,dz)?{dx,dz}:undefined;
}

// Only the packaged solo entry opts in. In-app browsers/authentication may
// append tracking or transport parameters. Those are not world selections.
// Explicit compatibility/diagnostic engine choices and shared routes retain
// their exact query; never relabel or migrate a historical save.
export function launchQuery(path:string,search:string,rollingRoot:boolean){
 if(!rollingRoot||(path!=='/'&&path!=='/index.html'))return search;
 const query=new URLSearchParams(search);
 if(['play','terrain','geography','frontier','locomotion','schedule'].some(key=>query.has(key)))return search;
 query.set('play','valley');query.set('terrain','surface');query.set('geography','rolling');
 return '?'+query.toString();
}
