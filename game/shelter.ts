import {voxel,validateTerrainIntent} from '../packages/world-kernel/index.js';
import {interactionOrigin} from '../packages/world-kernel/locomotion.js';
import {placementReadiness,assertTerrainProtection} from '../packages/runtime/terrain-preflight.js';
import type {ActorId,PhysicalWorld,Position,Material} from '../packages/world-kernel/contracts.js';

export function shelterSite(w:PhysicalWorld,actor:ActorId){
 const p=interactionOrigin(w,actor);
 return {x:Math.round(p.x),y:Math.round(p.y)-1,z:Math.round(p.z)};
}
export function shelterPlan(base:Position){
 const parts:{position:Position;kind:string}[]=[];
 for(let y=0;y<=3;y++)for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++){
  if((y===1||y===2)&&x===0&&z>=0)continue;
  parts.push({position:{x:base.x+x,y:base.y+y,z:base.z+z},kind:y===0?'Foundation':y===3?'Roof':'Wall'});
 }
 // Span the centre only after the surrounding roof has support.
 const centre=parts.splice(parts.length-5,1)[0]!;
 parts.push(centre);
 return parts;
}
export function shelterStep(w:PhysicalWorld,actor:ActorId,base:Position,material:Material){
 const parts=shelterPlan(base);
 const blocked=(label:string)=>({label,position:undefined});
 try{
  for(const y of [1,2])for(const z of [0,1])
   if(voxel(w,{...base,y:base.y+y,z:base.z+z}))return blocked(z?'Clear the south doorway':'Clear the room');
  for(const [i,{position:p,kind}] of parts.entries()){
   const below=voxel(w,{...p,y:p.y-1});
   if(kind==='Foundation'&&!below)return blocked('Fill gaps below the foundation');
   if(voxel(w,p))continue;
   const label=kind+' · '+i+'/'+parts.length;
   if(!below&&kind!=='Roof')return blocked('Repair support below');
   if(!w.players[actor][material])return blocked('Gather '+(material==='dirt'?'earth':'stone'));
   const ready=placementReadiness(w,actor,p,material);
   if(!ready.ready)return blocked(label+' · '+ready.reason);
   return {label:'Build '+label+' · 1 '+(material==='dirt'?'earth':'stone'),position:p};
  }
  return blocked('Shelter complete · south entrance');
 }catch{return blocked('Choose a site inside the valley');}
}

export function doorwayCut(w:PhysicalWorld,actor:ActorId,base:Position){
 for(const y of [2,1]){
  const position={...base,y:base.y+y,z:base.z+1};
  try{
   if(!voxel(w,position))continue;
   assertTerrainProtection(w,position);
   validateTerrainIntent(w,{type:'mine',actor,position});
   return position;
  }catch{return;}
 }
 return undefined;
}
