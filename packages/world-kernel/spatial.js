export const CHUNK_SIZE=16;
export function address(p){if(!p||!['x','y','z'].every(k=>Number.isSafeInteger(p[k])&&Math.abs(p[k])<=100000))throw Error('Invalid position');const a=[p.x,p.y,p.z],c=a.map(n=>Math.floor(n/CHUNK_SIZE)),l=a.map((n,i)=>n-c[i]*CHUNK_SIZE);return {chunk:c.join(','),index:l[0]+16*l[1]+256*l[2]};}
export function readEdit(chunks,p){const a=address(p),c=chunks[a.chunk];return c&&Object.hasOwn(c,a.index)?{present:true,value:c[a.index]}:{present:false};}
export function writeEdit(chunks,p,value){if(![null,'stone','dirt'].includes(value))throw Error('Invalid material');const a=address(p);return {...chunks,[a.chunk]:{...chunks[a.chunk],[a.index]:value}};}
export function partition(edits){const out={};for(const [k,v] of Object.entries(edits)){const [x,y,z]=k.split(',').map(Number);const a=address({x,y,z});(out[a.chunk]??={})[a.index]=v;}return out;}
