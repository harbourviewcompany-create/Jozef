import type {Voxel,TerrainGenerator} from './contracts.js';
export const GENERATOR_VERSION=1;
export const ROLLING_GENERATOR_VERSION=2;
function hash(seed:number,x:number,z:number):number{let h=(seed|0)^Math.imul(x,374761393)^Math.imul(z,668265263);h=Math.imul(h^(h>>>13),1274126177);return (h^(h>>>16))>>>0;}
function noise(seed:number,x:number,z:number,scale:number):number{const a=Math.floor(x/scale),b=Math.floor(z/scale),u=x-a*scale,v=z-b*scale;const h=(i:number,j:number)=>hash(seed,i,j)%256;return Math.floor((h(a,b)*(scale-u)*(scale-v)+h(a+1,b)*u*(scale-v)+h(a,b+1)*(scale-u)*v+h(a+1,b+1)*u*v)/(scale*scale));}
export function elevation(seed:number,x:number,z:number):number{if(![seed,x,z].every(Number.isSafeInteger)||Math.abs(x)>100000||Math.abs(z)>100000)throw Error('Invalid geography');return Math.floor(noise(seed,x,z,128)/16)+Math.floor(noise(seed+1,x,z,24)/48)-8;}
// JW440: integer smoothstep interpolation with bounded, reproducible
// arithmetic. A seeded broad basin and asymmetric hills replace fine-scale
// height noise outside the authored settlement corridor.
const SCALE=1024;
function smooth(n:number,d:number):number{
 const t=Math.max(0,Math.min(SCALE,Math.floor(n*SCALE/d)));
 return Math.floor(t*t*(3*SCALE-2*t)/(SCALE*SCALE));
}
const mix=(a:number,b:number,t:number)=>Math.floor((a*(SCALE-t)+b*t)/SCALE);
function smoothNoise(seed:number,x:number,z:number,scale:number):number{
 const a=Math.floor(x/scale),b=Math.floor(z/scale),u=smooth(x-a*scale,scale),v=smooth(z-b*scale,scale);
 const h=(i:number,j:number)=>(hash(seed,i,j)%256)*SCALE;
 return mix(mix(h(a,b),h(a+1,b),u),mix(h(a,b+1),h(a+1,b+1),u),v);
}
export function generatedElevation(seed:number,x:number,z:number,generator:TerrainGenerator=1):number{
 const legacy=elevation(seed,x,z);
 if(generator===1)return legacy;
 if(generator!==2)throw Error('Unsupported generator');
 // Canonical chapter, market, farm, mill and pitch sites occupy z=0.
 // Keep their road and adjacent support exactly as before; introduce relief
 // progressively rather than breaking authored positions or adding a seam.
 const transition=smooth(Math.abs(z)-2,28);
 if(!transition)return legacy;
 const basinAxis=Math.floor((smoothNoise(seed^0x31f4,x,0,112)-128*SCALE)/12);
 const flank=smooth(Math.abs(z*SCALE-basinAxis)-5*SCALE,36*SCALE);
 const uplands=Math.floor((smoothNoise(seed^0x46ab,x,z,72)-128*SCALE)/20)+Math.floor((smoothNoise(seed^0x9e37,x,z,32)-128*SCALE)/48);
 const target=Math.floor((smoothNoise(seed^0x5197,x,z,144)-128*SCALE)/32)+uplands+flank*9-3*SCALE;
 // Quantize only once after blending, so coincident component thresholds
 // cannot create an artificial multi-block wall in the rolling terrain.
 return Math.floor(mix(legacy*SCALE,target,transition)/SCALE);
}
// Shared material rule for scalar and bounded column queries.
export function materialAtElevation(h:number,y:number):Voxel{return y>h?null:y>=h-2?'dirt':'stone';}
export function generatedVoxel(seed:number,x:number,y:number,z:number,generator:TerrainGenerator=1):Voxel{if(!Number.isSafeInteger(y)||Math.abs(y)>100000)throw Error('Invalid height');return materialAtElevation(generatedElevation(seed,x,z,generator),y);}
