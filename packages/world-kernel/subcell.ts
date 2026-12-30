import type {Entity,Position,Subcell} from './contracts.js';

// Fixed-point displacement in 1/256-block units. No fractional voxel keys,
// floating authoritative integration, or second world position authority.
export const WALK_UNIT=256, WALK_RADIUS=64;
export function validWalkVector(dx:unknown,dz:unknown){
 return typeof dx==='number'&&typeof dz==='number'&&Number.isSafeInteger(dx)&&Number.isSafeInteger(dz)&&dx*dx+dz*dz>0&&dx*dx+dz*dz<=WALK_UNIT*WALK_UNIT;
}
export function validSubcell(value:unknown):value is Subcell{
 if(!value||typeof value!=='object'||Object.getPrototypeOf(value)!==Object.prototype)return false;
 const q=value as Record<string,unknown>,x=q['x'],z=q['z'];
 return Object.keys(q).length===2&&typeof x==='number'&&typeof z==='number'&&Number.isSafeInteger(x)&&Number.isSafeInteger(z)&&x>=-128&&x<128&&z>=-128&&z<128&&(x!==0||z!==0);
}
export function units(e:Pick<Entity,'position'|'subcell'>):Subcell{
 return {x:e.position.x*WALK_UNIT+128+(e.subcell?.x??0),z:e.position.z*WALK_UNIT+128+(e.subcell?.z??0)};
}
export function walkPosition(e:Pick<Entity,'position'|'subcell'>):Position{
 return e.subcell?{x:e.position.x+e.subcell.x/WALK_UNIT,y:e.position.y,z:e.position.z+e.subcell.z/WALK_UNIT}:e.position;
}
export function atUnits(e:Entity,x:number,y:number,z:number):Entity{
 const cx=Math.floor(x/WALK_UNIT),cz=Math.floor(z/WALK_UNIT),subcell={x:x-cx*WALK_UNIT-128,z:z-cz*WALK_UNIT-128};
 const {subcell:_old,...rest}=e;
 return {...rest,position:{x:cx,y,z:cz},...(subcell.x||subcell.z?{subcell}:{})};
}
export function centered(e:Entity,position:Position):Entity{
 const {subcell:_old,...rest}=e;return {...rest,position};
}
// Half-open footprint: touching a cell boundary is permitted, overlapping is
// not. A swept rectangle encloses every intermediate fixed-point footprint.
export function footprint(a:Subcell,b:Subcell=a){
 return {minX:Math.floor((Math.min(a.x,b.x)-WALK_RADIUS)/WALK_UNIT),maxX:Math.floor((Math.max(a.x,b.x)+WALK_RADIUS-1)/WALK_UNIT),minZ:Math.floor((Math.min(a.z,b.z)-WALK_RADIUS)/WALK_UNIT),maxZ:Math.floor((Math.max(a.z,b.z)+WALK_RADIUS-1)/WALK_UNIT)};
}
export function validSubcellAt(x:number,z:number,value:unknown):value is Subcell{
 if(!Number.isSafeInteger(x)||!Number.isSafeInteger(z)||!validSubcell(value))return false;
 const box=footprint({x:x*WALK_UNIT+128+value.x,z:z*WALK_UNIT+128+value.z});
 return box.minX>=-100000&&box.maxX<=100000&&box.minZ>=-100000&&box.maxZ<=100000;
}
export function occupiesColumn(e:Entity,x:number,z:number){
 if(!e.subcell)return e.position.x===x&&e.position.z===z;
 const box=footprint(units(e));
 return x>=box.minX&&x<=box.maxX&&z>=box.minZ&&z<=box.maxZ;
}
