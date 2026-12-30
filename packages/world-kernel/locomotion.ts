// JW400: authoritative fixed-point locomotion. Coordinates are block-centre
// X/Z and foot Y in units of 1/1024 block; velocities are per 50 ms tick.
// Input leases expire deterministically, including journal replay.
import {voxel} from './index.js';
import type {ActorId,Entity,LocomotionState,PhysicalWorld,Position,Command} from './contracts.js';
import {centered,units} from './subcell.js';
import {nextRevision} from './domain.js';

export const UNIT=1024, INPUT_LEASE=6;
const RADIUS=307, HEIGHT=1843, SPEED=230, ACCEL=58, GRAVITY=42, FALL=512, JUMP=330;
const LIMIT=100000, SWEEP=128;
type Fixed=Readonly<{x:number;y:number;z:number}>;
type Box=Readonly<{min:Fixed;max:Fixed}>;
const axes=['x','y','z'] as const;
const fixed=(p:Position):Fixed=>({x:p.x*UNIT+UNIT/2,y:p.y*UNIT,z:p.z*UNIT+UNIT/2});
export const gridPosition=(p:Fixed):Position=>({x:Math.floor(p.x/UNIT),y:Math.floor(p.y/UNIT),z:Math.floor(p.z/UNIT)});
export const visualPosition=(p:Fixed):Position=>({x:p.x/UNIT-.5,y:p.y/UNIT,z:p.z/UNIT-.5});
const box=(p:Fixed):Box=>({min:{x:p.x-RADIUS,y:p.y,z:p.z-RADIUS},max:{x:p.x+RADIUS,y:p.y+HEIGHT,z:p.z+RADIUS}});
const blockBox=(p:Position):Box=>({min:{x:p.x*UNIT,y:p.y*UNIT,z:p.z*UNIT},max:{x:(p.x+1)*UNIT,y:(p.y+1)*UNIT,z:(p.z+1)*UNIT}});
const overlaps=(a:Box,b:Box)=>axes.every(k=>a.min[k]<b.max[k]&&a.max[k]>b.min[k]);
function entityBox(e:Entity):Box{
 if(e.subcell){const u=units(e);return box({x:u.x*4,y:e.position.y*UNIT,z:u.z*4});}
 const b=blockBox(e.position);
 return {...b,max:{...b.max,y:b.min.y+2*UNIT}};
}
export function occupiesBlock(w:PhysicalWorld,actor:ActorId,p:Position):boolean{
 const state=w.locomotion?.[actor];
 return state!==undefined&&overlaps(box(state.position),blockBox(p));
}
export function overlapsLegacyBody(w:PhysicalWorld,actor:ActorId,p:Position,height:number,entities:PhysicalWorld['entities']):boolean{
 const b=blockBox(p),candidate={...b,max:{...b.max,y:b.min.y+height*UNIT}};
 return (['p1','p2'] as const).some(id=>id!==actor&&entities[id]&&w.locomotion?.[id]!==undefined&&overlaps(candidate,box(w.locomotion[id]!.position)));
}
function clearTerrain(w:PhysicalWorld,p:Fixed):boolean{
 const b=box(p),lo=gridPosition(b.min),hi=gridPosition({x:b.max.x-1,y:b.max.y-1,z:b.max.z-1});
 if(axes.some(k=>lo[k]<-LIMIT||hi[k]>LIMIT))return false;
 for(let x=lo.x;x<=hi.x;x++)for(let y=lo.y;y<=hi.y;y++)for(let z=lo.z;z<=hi.z;z++)
  if(voxel(w,{x,y,z})!==null)return false;
 return true;
}
export function clearFixed(w:PhysicalWorld,actor:ActorId,p:Fixed):boolean{
 if(!clearTerrain(w,p))return false;const b=box(p);
 for(const e of Object.values(w.entities)){
  if(e.id===actor||(e.kind!=='player'&&e.kind!=='vehicle'))continue;
  const state=e.id==='p1'||e.id==='p2'?w.locomotion?.[e.id==='p1'?'p1':'p2']:undefined;
  if(overlaps(b,state?box(state.position):entityBox(e)))return false;
 }
 return true;
}
// Bound each advancing probe to 1/8 block, then binary-search the last
// legal fixed unit. A one-cell obstacle cannot be skipped, even at terminal
// velocity. Axis separation retains the tangential component along walls.
function sweep(w:PhysicalWorld,actor:ActorId,p:Fixed,axis:typeof axes[number],delta:number):{position:Fixed;blocked:boolean}{
 let remaining=Math.abs(delta),position=p;const sign=Math.sign(delta);
 while(remaining>0){
  const amount=Math.min(remaining,SWEEP);
  const at=(n:number)=>({...position,[axis]:position[axis]+sign*n});
  if(clearFixed(w,actor,at(amount))){position=at(amount);remaining-=amount;continue;}
  let lo=0,hi=amount;
  while(hi-lo>1){const mid=Math.floor((lo+hi)/2);if(clearFixed(w,actor,at(mid)))lo=mid;else hi=mid;}
  return {position:at(lo),blocked:true};
 }
 return {position,blocked:false};
}
// Version 2 only: walk onto a single-block terrain ledge without jumping.
// Check the complete swept body (including headroom and other players) on
// ascent, traverse and landing. An entity, ceiling or taller wall never
// qualifies as a step. At most one block of elevation per simulation tick.
function walkAxis(w:PhysicalWorld,actor:ActorId,p:Fixed,axis:'x'|'z',delta:number,step:boolean){
 const normal=sweep(w,actor,p,axis,delta);
 if(!step||!normal.blocked||!delta||clearTerrain(w,{...p,y:p.y-1}))return normal;
 const after={...normal.position,[axis]:normal.position[axis]+Math.sign(delta)};
 if(clearTerrain(w,after))return normal; // entity obstruction, not terrain
 const raised=sweep(w,actor,p,'y',UNIT);
 if(raised.blocked)return normal;
 const across=sweep(w,actor,raised.position,axis,delta);
 if(across.blocked)return normal;
 const landing=sweep(w,actor,across.position,'y',-UNIT);
 if(!landing.blocked||landing.position.y<=p.y||clearTerrain(w,{...landing.position,y:landing.position.y-1}))return normal;
 return {position:landing.position,blocked:false};
}
function validIntent(x:unknown,z:unknown):boolean{
 return typeof x==='number'&&typeof z==='number'&&Number.isSafeInteger(x)&&Number.isSafeInteger(z)&&Math.abs(x)<=UNIT&&Math.abs(z)<=UNIT&&x*x+z*z<=UNIT*UNIT;
}
export {validIntent};
function initial(p:Position):LocomotionState{
 return {version:1,position:fixed(p),velocity:{x:0,y:0,z:0},inputX:0,inputZ:0,expires:0,jump:false};
}
export function validateLocomotion(w:PhysicalWorld):void{
 const states=w.locomotion;
 if(states===undefined)return;
 if(!states||Object.getPrototypeOf(states)!==Object.prototype||Object.keys(states).some(id=>id!=='p1'&&id!=='p2'))throw Error('Invalid locomotion directory');
 for(const id of ['p1','p2'] as const){
  const s=states[id];if(s===undefined){if(Object.hasOwn(states,id))throw Error('Invalid locomotion state');continue;}
  if(!s||Object.getPrototypeOf(s)!==Object.prototype||Object.keys(s).sort().join(',')!=='expires,inputX,inputZ,jump,position,velocity,version'||(s.version!==1&&s.version!==2)||
   !validIntent(s.inputX,s.inputZ)||typeof s.jump!=='boolean'||!Number.isSafeInteger(s.expires)||s.expires<0||s.expires-w.clock>INPUT_LEASE)throw Error('Invalid locomotion state');
  for(const v of [s.position,s.velocity])if(!v||Object.getPrototypeOf(v)!==Object.prototype||Object.keys(v).sort().join(',')!=='x,y,z'||axes.some(k=>!Number.isSafeInteger(v[k])))throw Error('Invalid locomotion vector');
  if(axes.some(k=>Math.abs(s.position[k])>(LIMIT+1)*UNIT)||s.velocity.x*s.velocity.x+s.velocity.z*s.velocity.z>SPEED*SPEED||s.velocity.y< -FALL||s.velocity.y>JUMP||
     axes.some(k=>gridPosition(s.position)[k]!==w.entities[id].position[k])||w.entities[id].subcell!==undefined||!clearFixed(w,id,s.position))throw Error('Invalid locomotion body');
 }
}
export function drive(w:PhysicalWorld,c:Extract<Command,{type:'drive'}>):PhysicalWorld{
 if(!c||!['p1','p2'].includes(c.actor)||typeof c.id!=='string'||! /^[a-zA-Z0-9_-]{1,80}$/.test(c.id)||!validIntent(c.x,c.z)||typeof c.jump!=='boolean'||(c.step!==undefined&&c.step!==true))throw Error('Invalid locomotion intent');
 const fp=JSON.stringify(['drive',c.actor,c.x,c.z,c.jump,...(c.step===true?[2]:[]),c.revision]);
 if(Object.hasOwn(w.receipts,c.id)){if(w.receipts[c.id]!==fp)throw Error('Command ID conflict');return w;}
 if(c.revision!==w.revision||w.clock>Number.MAX_SAFE_INTEGER-INPUT_LEASE)throw Error('Invalid revision or lease');
 const e=w.entities[c.actor],u=units(e);
 const old=w.locomotion?.[c.actor]??initial(e.position);
 const origin=e.subcell?{...old,position:{x:u.x*4,y:e.position.y*UNIT,z:u.z*4}}:old;
 if(!clearFixed(w,c.actor,origin.position))throw Error('Blocked locomotion body');
 const state:LocomotionState={...origin,version:c.step===true?2:old.version,inputX:c.x,inputZ:c.z,jump:c.jump,expires:w.clock+INPUT_LEASE};
 return {...w,revision:nextRevision(w.revision),receipts:{...w.receipts,[c.id]:fp},locomotion:{...w.locomotion,[c.actor]:state},...(e.subcell?{entities:{...w.entities,[c.actor]:centered(e,e.position)}}:{})};
}
const approach=(n:number,target:number)=>n+Math.max(-ACCEL,Math.min(ACCEL,target-n));
export function stepLocomotion(w:PhysicalWorld):PhysicalWorld{
 if(!w.locomotion)return w;
 let state=w;
 for(const actor of ['p1','p2'] as const){
  const s=state.locomotion?.[actor];if(!s)continue;
  const active=state.clock<=s.expires;
  const inputX=active?s.inputX:0,inputZ=active?s.inputZ:0;
  const targetX=Math.trunc(inputX*SPEED/UNIT),targetZ=Math.trunc(inputZ*SPEED/UNIT);
  let vx=approach(s.velocity.x,targetX),vz=approach(s.velocity.z,targetZ);
  // A direction reversal cannot transiently exceed the radial speed limit.
  const length=Math.ceil(Math.sqrt(vx*vx+vz*vz));if(length>SPEED){vx=Math.trunc(vx*SPEED/length);vz=Math.trunc(vz*SPEED/length);}
  const grounded=!clearFixed(state,actor,{...s.position,y:s.position.y-1});
  let vy=active&&s.jump&&grounded?JUMP:Math.max(-FALL,s.velocity.y-GRAVITY);
  const vertical=sweep(state,actor,s.position,'y',vy);if(vertical.blocked)vy=0;
  // Alternate horizontal priority by tick to eliminate persistent axis bias.
  const first=state.clock%2===0?'x':'z',second=first==='x'?'z':'x';
  const allowStep=s.version===2&&grounded&&vy===0;
  const a=walkAxis(state,actor,vertical.position,first,first==='x'?vx:vz,allowStep);
  const b=walkAxis(state,actor,a.position,second,second==='x'?vx:vz,allowStep&&a.position.y===vertical.position.y);
  if((first==='x'?a:b).blocked)vx=0;
  if((first==='z'?a:b).blocked)vz=0;
  const position=b.position,next:LocomotionState={...s,position,velocity:{x:vx,y:vy,z:vz},inputX,inputZ,jump:false};
  state={...state,locomotion:{...state.locomotion,[actor]:next},entities:{...state.entities,[actor]:{...state.entities[actor],position:gridPosition(position)}}};
 }
 return state;
}
// Legacy moves are explicit transitions; never leave a stale continuous pose.
export function withoutLocomotion(w:PhysicalWorld,actor:ActorId):PhysicalWorld{
 if(!w.locomotion?.[actor])return w;
 const {locomotion,...rest}=w;const next={...locomotion};delete next[actor];
 return Object.keys(next).length?{...rest,locomotion:next}:rest;
}
// Interaction freshness uses the real sub-block origin, not its grid cell.
export function interactionOrigin(w:PhysicalWorld,actor:ActorId):Position{
 const state=w.locomotion?.[actor];
 return state?visualPosition(state.position):w.entities[actor].position;
}
