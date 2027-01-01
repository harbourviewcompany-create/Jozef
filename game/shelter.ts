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
// Only a finished, supported shell can use the lower entrance as a
// removable barrier. The roof prevents stepping over the closed block.
export function campEntrance(w:PhysicalWorld,base:Position){
 const position={...base,y:base.y+1,z:base.z+1};
 try{
  if(voxel(w,{...position,y:base.y+2})||voxel(w,{...base,y:base.y+1})||voxel(w,{...base,y:base.y+2}))return;
  for(const {position:p,kind} of shelterPlan(base)){
   if(!voxel(w,p)||(kind==='Foundation'&&!voxel(w,{...p,y:p.y-1})))return;
  }
  return {position,material:voxel(w,position)};
 }catch{return;}
}
export function gateAction(w:PhysicalWorld,actor:ActorId,base:Position,tool:Material|'mine'){
 const entrance=campEntrance(w,base);
 if(!entrance)return;
 const {position,material}=entrance;
 const blocked=(label:string)=>({label,position:undefined});
 if(material){
  if(tool!=='mine')return blocked('Gate closed · select Mine to open');
  try{
   assertTerrainProtection(w,position);
   validateTerrainIntent(w,{type:'mine',actor,position});
   return {label:'Open gate · recover '+(material==='dirt'?'earth':'stone'),position};
  }catch{return blocked('Cannot open gate here');}
 }
 if(tool==='mine')return blocked('Gate open · select Earth or Stone to close');
 const name=tool==='dirt'?'earth':'stone';
 if(!w.players[actor][tool])return blocked('Gather '+name+' to close gate');
 const check=placementReadiness(w,actor,position,tool);
 if(!check.ready)return blocked(check.reason==='Occupied position'?'Step out of the doorway':check.reason);
 return {label:'Close gate · 1 '+name,position};
}
export function shelterStep(w:PhysicalWorld,actor:ActorId,base:Position,material:Material){
 const parts=shelterPlan(base);
 const blocked=(label:string)=>({label,position:undefined});
 try{
  for(const y of [1,2])for(const z of [0,1])
   if(voxel(w,{...base,y:base.y+y,z:base.z+z}))return blocked(z?'Clear the south doorway':'Clear the room');
  // Work in one horizontal layer at a time. The original fixed-order
  // first missing part could disable the whole plan at the opposite side of
  // the camp even when another part of that same layer was within reach.
  // Retain the original order among eligible parts, never skip an unfinished
  // layer, and keep the centre roof span last.
  const origin=interactionOrigin(w,actor);
  const name=material==='dirt'?'earth':'stone';
  // A foundation defect must be corrected before any further course.
  for(const {position:p,kind} of parts){
   if(kind!=='Foundation')break;
   if(!voxel(w,{...p,y:p.y-1}))return blocked('Fill gaps below the foundation');
  }
  let layer=base.y,missing=false,reason='Out of reach',label='Foundation';
  for(const {position:p,kind} of parts){
   if(p.y!==layer){
    if(missing)return blocked(label+' · '+reason);
    layer=p.y;
    label=kind==='Wall'?'Wall · '+(layer===base.y+1?'lower':'upper')+' course':kind;
   }
   if(voxel(w,p))continue;
   const earlierMissing=missing;
   missing=true;
   if(!w.players[actor][material])return blocked('Gather '+name);
   // The original plan lists the centre roof tile last. Do not offer it
   // while any earlier tile in that same layer is missing.
   if(kind==='Roof'&&p.x===base.x&&p.z===base.z&&earlierMissing)continue;
   // Skip known out-of-reach candidates without allocating exceptions in
   // canonical preflight. Admission still revalidates the selected part.
   if(Math.abs(origin.x-p.x)+Math.abs(origin.y-p.y)+Math.abs(origin.z-p.z)>4)continue;
   if(kind!=='Foundation'&&!voxel(w,{...p,y:p.y-1})){
    if(kind!=='Roof'){reason='Repair support below';continue;}
    const supported=[-1,1].some(dx=>voxel(w,{...p,x:p.x+dx})&&voxel(w,{...p,x:p.x+dx,y:p.y-1}));
    if(!supported){reason='Build adjacent roof first';continue;}
   }
   const ready=placementReadiness(w,actor,p,material);
   if(!ready.ready){reason=ready.reason;continue;}
   return {label:'Build '+label+' · 1 '+name,position:p};
  }
  if(missing)return blocked(label+' · '+reason);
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

// A local bookmark only. Occupancy and progress always come from current terrain.
export function readSite(raw:string|null):Position|undefined{
 if(!raw||raw.length>128)return;
 try{
  const {x,y,z}=JSON.parse(raw);
  if([x,y,z].every(Number.isSafeInteger)&&Math.max(Math.abs(x),Math.abs(z))<100000&&Math.abs(y)<100000)return {x,y,z};
 }catch{/* Ignore broken device preferences. */}
 return;
}
export function campReport(w:PhysicalWorld,base:Position){
 const filled={Foundation:0,Wall:0,Roof:0};
 try{
  for(const {position,kind} of shelterPlan(base)){
   if(voxel(w,position))filled[kind as keyof typeof filled]++;
  }
  const entrance=campEntrance(w,base);
  const status=entrance?'':shelterStep(w,'p1',base,'dirt').label;
  return [entrance?'Camp ready · south gate '+(entrance.material?'closed':'open'):'Camp in progress',
   'Floor '+filled.Foundation+'/9 · Walls '+filled.Wall+'/14 · Roof '+filled.Roof+'/9',
   /^(Clear|Fill|Repair|Choose)/.test(status)?status:''].filter(Boolean).join(' — ');
 }catch{return 'Choose a site inside the valley';}
}
