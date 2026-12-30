import {interactionOrigin} from '../packages/world-kernel/locomotion.js';
import type {ActorId,Material,PhysicalWorld,Position} from '../packages/world-kernel/contracts.js';
import {placementReadiness} from '../packages/runtime/terrain-preflight.js';
import type {TerrainTool} from './terrain-inventory.js';
import type {PlacementOutline} from './placement-outline.js';

type Selection=Readonly<{actor:ActorId;revision:number;origin:Position;position:Position;material:Material}>;
const equal=(a:Position,b:Position)=>a.x===b.x&&a.y===b.y&&a.z===b.z;
export function placementSelection(w:PhysicalWorld,actor:ActorId,position:Position,material:Material):Selection{
 return {actor,revision:w.revision,origin:{...interactionOrigin(w,actor)},position:{...position},material};
}
export function placementCurrent(s:Selection,w:PhysicalWorld,actor:ActorId,tool:TerrainTool){
 return s.actor===actor&&s.revision===w.revision&&s.material===tool&&equal(s.origin,interactionOrigin(w,actor));
}
export function createPlacementReview(root:HTMLElement,confirm:()=>void){
 function require<T extends HTMLElement>(selector:string):T{
  const node=root.querySelector<T>(selector);if(!node)throw Error('Missing placement element '+selector);return node;
 }
 const marker=require('#placement-marker'),panel=require('#placement-review'),
  label=require('#placement-label'),button=require<HTMLButtonElement>('#placement-confirm'),
  cancel=require<HTMLButtonElement>('#placement-cancel'),wire=require('#placement-outline');
 const lines=Array.from({length:12},()=>{const line=document.createElement('span');line.hidden=true;wire.append(line);return line;});
 let selected:Selection|undefined;
 function clear(){
  if(!selected)return;
  selected=undefined;marker.hidden=true;wire.hidden=true;panel.hidden=true;button.disabled=true;
 }
 button.onclick=confirm;cancel.onclick=clear;
 return {
  clear,
  select(w:PhysicalWorld,actor:ActorId,position:Position,material:Material,x:number,y:number,outline?:PlacementOutline){
   clear();
   if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>1||y<0||y>1)return;
   selected=placementSelection(w,actor,position,material);
   const readiness=placementReadiness(w,actor,position,material);
   const state=readiness.ready?'ready':'blocked';
   marker.dataset['state']=state;panel.dataset['state']=state;wire.dataset['state']=state;
   wire.hidden=!outline;panel.dataset['shape']=outline?'wireframe':'marker';
   if(outline){
    for(let i=0;i<lines.length;i++){
     const line=lines[i];if(!line)continue;const edge=outline.edges[i];line.hidden=!edge;if(!edge)continue;
     const dx=edge.to.x-edge.from.x,dy=edge.to.y-edge.from.y;
     line.style.left=edge.from.x/outline.width*100+'%';line.style.top=edge.from.y/outline.height*100+'%';
     line.style.width=Math.hypot(dx,dy)/outline.width*100+'%';line.style.transform='rotate('+Math.atan2(dy,dx)+'rad)';
    }
   }
   marker.style.left=x*100+'%';marker.style.top=y*100+'%';
   label.textContent=(material==='dirt'?'Earth':'Stone')+' · '+(readiness.ready?'Ready to place':readiness.reason);
   button.disabled=!readiness.ready;marker.hidden=false;panel.hidden=false;
  },
  refresh(w:PhysicalWorld,actor:ActorId,tool:TerrainTool,moving:boolean){
   if(selected&&(moving||!placementCurrent(selected,w,actor,tool)))clear();
  },
  take(w:PhysicalWorld,actor:ActorId,tool:TerrainTool){
   const s=selected;clear();
   if(!s||!placementCurrent(s,w,actor,tool))return;
   if(!placementReadiness(w,actor,s.position,s.material).ready)return;
   return {type:'build',position:s.position,material:s.material} as const;
  }
 };
}
