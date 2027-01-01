import type {ActorId,PhysicalWorld,Material} from '../packages/world-kernel/contracts.js';
import {decodeCommand} from '../packages/world-kernel/commands.js';
import {voxel} from '../packages/world-kernel/index.js';
import type {ChopGesture} from './woodland-gesture.js';
import type {TerrainTool} from './terrain-inventory.js';
export type TerrainGesture=Readonly<{kind:'mine'|'place';material:Material}>;
// Exact single-revision terrain and inventory change only. No animations for
// rejected operations, cached snapshots, speculative shared movement or trade.
export function terrainGesture(before:PhysicalWorld,after:PhysicalWorld,actor:ActorId,action:unknown):TerrainGesture|undefined{
 if(after.revision!==before.revision+1||before.version!==after.version||before.seed!==after.seed||before.generator!==after.generator||!action||typeof action!=='object')return;
 try{
  const command=decodeCommand({...action,actor,id:'presentation',revision:before.revision});
  if(command.type==='collect-stone'){
   if(Object.hasOwn(before.quarried??{},command.rock)||after.quarried?.[command.rock]!==actor||after.players[actor].stone-before.players[actor].stone!==1)return;
   return {kind:'mine',material:'stone'};
  }
  if(command.type!=='mine'&&command.type!=='build')return;
  const old=voxel(before,command.position),next=voxel(after,command.position);
  const material=command.type==='mine'?old:command.material;
  if(!material||(command.type==='mine'?next!==null:old!==null||next!==material))return;
  const delta=after.players[actor][material]-before.players[actor][material];
  if(delta!==(command.type==='mine'?1:-1))return;
  return {kind:command.type==='mine'?'mine':'place',material};
 }catch{return;}
}
export function createHeldTool(root:HTMLElement,reticle:HTMLElement){
 let animation:Animation|undefined;
 let serial=0;
 function cancel(){animation?.cancel();animation=undefined;delete root.dataset['gesture'];delete root.dataset['chopTool'];}
 function present(visible:boolean,tool:TerrainTool,ready:boolean){
  if(root.hidden===visible){root.hidden=!visible;if(!visible)cancel();}
  if(reticle.hidden===visible)reticle.hidden=!visible;
  if(root.dataset['tool']!==tool)root.dataset['tool']=tool;
  if(reticle.dataset['ready']!==String(ready))reticle.dataset['ready']=String(ready);
 }
 function play(gesture:TerrainGesture|ChopGesture,reduced:boolean){
  if(root.hidden)return;
  cancel();
  root.dataset['gesture']=gesture.kind;
  if(gesture.kind==='chop'){delete root.dataset['material'];}
  else root.dataset['material']=gesture.material;
  root.dataset['actionSerial']=String(++serial);
  if(reduced||typeof root.animate!=='function')return;
  // The tiny independent hand surface animates without invalidating the world
  // raster. A newer real action replaces, never queues, a previous swing.
  if(gesture.kind==='chop')root.dataset['chopTool']=gesture.hatchet?'hatchet':'hand';
  const frames=gesture.kind==='chop'?[
   {transform:'translate(-50%,0) rotate(0deg)'},{transform:'translate(-40%,-30%) rotate(38deg)',offset:.38},
   {transform:'translate(-76%,-5%) rotate(-52deg)',offset:.72},{transform:'translate(-50%,0) rotate(0deg)'}
  ]:gesture.kind==='mine'?[
   {transform:'translate(-50%,0) rotate(0deg)'},{transform:'translate(-50%,-17%) rotate(25deg)',offset:.28},
   {transform:'translate(-73%,-6%) rotate(-42deg)',offset:.59},{transform:'translate(-50%,0) rotate(0deg)'}
  ]:[
   {transform:'translate(-50%,0) scale(1)'},{transform:'translate(-64%,-28%) scale(.9)',offset:.48},{transform:'translate(-50%,0) scale(1)'}
  ];
  const active=root.animate(frames,{duration:gesture.kind==='chop'?440:gesture.kind==='mine'?340:260,easing:'ease-in-out'});animation=active;
  active.onfinish=()=>{if(animation===active){animation=undefined;delete root.dataset['gesture'];delete root.dataset['chopTool'];}};
 }
 return {present,play,cancel};
}
