import type {Voxel} from './contracts.js';
export const GENERATOR_VERSION=1;
function hash(seed:number,x:number,z:number):number{let h=(seed|0)^Math.imul(x,374761393)^Math.imul(z,668265263);h=Math.imul(h^(h>>>13),1274126177);return (h^(h>>>16))>>>0;}
function noise(seed:number,x:number,z:number,scale:number):number{const a=Math.floor(x/scale),b=Math.floor(z/scale),u=x-a*scale,v=z-b*scale;const h=(i:number,j:number)=>hash(seed,i,j)%256;return Math.floor((h(a,b)*(scale-u)*(scale-v)+h(a+1,b)*u*(scale-v)+h(a,b+1)*(scale-u)*v+h(a+1,b+1)*u*v)/(scale*scale));}
export function elevation(seed:number,x:number,z:number):number{if(![seed,x,z].every(Number.isSafeInteger)||Math.abs(x)>100000||Math.abs(z)>100000)throw Error('Invalid geography');return Math.floor(noise(seed,x,z,128)/16)+Math.floor(noise(seed+1,x,z,24)/48)-8;}
// Shared material rule for scalar and bounded column queries.
export function materialAtElevation(h:number,y:number):Voxel{return y>h?null:y>=h-2?'dirt':'stone';}
export function generatedVoxel(seed:number,x:number,y:number,z:number):Voxel{if(!Number.isSafeInteger(y)||Math.abs(y)>100000)throw Error('Invalid height');return materialAtElevation(elevation(seed,x,z),y);}
