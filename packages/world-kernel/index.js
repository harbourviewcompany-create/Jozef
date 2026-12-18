const materials = new Set(['stone','dirt']);
const valid = p => p && ['x','y','z'].every(k=>Number.isSafeInteger(p[k]) && Math.abs(p[k])<=100000);
const key = p => [p.x,p.y,p.z].join(',');
export function createWorld(seed=1) {
 if(!Number.isSafeInteger(seed)) throw new Error('Invalid seed');
 return {version:1,seed,revision:0,edits:{},players:{p1:{stone:0,dirt:0},p2:{stone:0,dirt:0}},receipts:{}};
}
export function voxel(world,p) {
 if(!valid(p)) throw new Error('Invalid position');
 const k=key(p);
 return Object.hasOwn(world.edits,k)?world.edits[k]:p.y<0?'stone':p.y===0?'dirt':null;
}
export function apply(world,c) {
 if(!c || typeof c.id!=='string'|| !/^[a-zA-Z0-9_-]{1,80}$/.test(c.id)||!Object.hasOwn(world.players,c.actor)||!valid(c.position)||!['mine','build'].includes(c.type)) throw new Error('Invalid command');
 const fingerprint=JSON.stringify([c.actor,c.type,c.position.x,c.position.y,c.position.z,c.material??null,c.revision]);
 if(Object.hasOwn(world.receipts,c.id)){
 if(world.receipts[c.id]!==fingerprint) throw new Error('Command ID conflict');
 return world;
 }
 if(c.revision!==world.revision) throw new Error('Stale revision');
 const current=voxel(world,c.position);
 const material=c.type==='mine'?current:c.material;
 if(!materials.has(material)|| (c.type==='build'&&(current!==null||world.players[c.actor][material]<1))) throw new Error('Invalid action');
 const next=structuredClone(world);
 next.edits[key(c.position)]=c.type==='mine'?null:material;
 next.players[c.actor][material]+=c.type==='mine'?1:-1;
 next.revision++;
 Object.defineProperty(next.receipts,c.id,{value:fingerprint,enumerable:true,writable:true,configurable:true});
 return next;
}
export function slice(world,z,x,y,width,height){
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width*height>4096) throw new Error('Invalid slice');
 return Array.from({length:height},(_,r)=>Array.from({length:width},(_,c)=>voxel(world,{x:x+c,y:y-r,z})));
}
