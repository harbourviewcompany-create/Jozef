import type {Position,Voxel,ChunkDirectory,FlatEdits} from './contracts.js';
export const CHUNK_SIZE=16;
export function address(p:Position):{chunk:string;index:number}{
 const {x,y,z}=p;
 if(![x,y,z].every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=100000))throw Error('Invalid position');
 const cx=Math.floor(x/16),cy=Math.floor(y/16),cz=Math.floor(z/16);
 return {chunk:[cx,cy,cz].join(','),index:x-cx*16+16*(y-cy*16)+256*(z-cz*16)};
}
export function readEdit(chunks:ChunkDirectory,p:Position):{present:true;value:Voxel}|{present:false}{
 const a=address(p),c=chunks[a.chunk],v=c?.[a.index];
 return v!==undefined?{present:true,value:v}:{present:false};
}
export function writeEdit(chunks:ChunkDirectory,p:Position,value:Voxel):ChunkDirectory{
 if(value!==null&&value!=='stone'&&value!=='dirt')throw Error('Invalid material');
 const a=address(p);return {...chunks,[a.chunk]:{...chunks[a.chunk],[a.index]:value}};
}
export function partition(edits:FlatEdits):ChunkDirectory{
 const out:Record<string,Partial<Record<number,Voxel>>>={};
 for(const [k,v] of Object.entries(edits)){const [x,y,z]=k.split(',').map(Number);if(x===undefined||y===undefined||z===undefined)throw Error('Invalid edit');const a=address({x,y,z});(out[a.chunk]??={})[a.index]=v;}
 return out;
}
