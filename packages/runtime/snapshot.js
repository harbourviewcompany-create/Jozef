import {validatePhysical} from '../world-kernel/physical.js';
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const integer=x=>Number.isSafeInteger(x)&&x>=0;
export function restore(raw){
 const w=JSON.parse(raw);
 if(!record(w)||![1,2].includes(w.version)||!Number.isSafeInteger(w.seed)||!integer(w.revision)||!(w.version===1?record(w.edits):record(w.chunks))||!record(w.players)||!record(w.receipts))throw Error('Invalid snapshot');
 if(w.generator!==undefined&&w.generator!==1)throw Error('Unsupported generator');
 if(Object.keys(w.players).sort().join(',')!=='p1,p2')throw Error('Invalid players');
 for(const p of Object.values(w.players))if(!record(p)||Object.keys(p).sort().join(',')!=='dirt,stone'||!integer(p.dirt)||!integer(p.stone))throw Error('Invalid inventory');
 if(w.version===2){if(Object.hasOwn(w,'edits'))throw Error('Ambiguous terrain');for(const [k,chunk] of Object.entries(w.chunks)){const a=k.split(',').map(Number);if(a.length!==3||a.join(',')!==k||!a.every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=6250)||!record(chunk))throw Error('Invalid chunk');for(const [i,v] of Object.entries(chunk)){const n=Number(i);if(!Number.isSafeInteger(n)||String(n)!==i||n<0||n>=4096||![null,'dirt','stone'].includes(v))throw Error('Invalid chunk edit');const pos=[a[0]*16+n%16,a[1]*16+Math.floor(n/16)%16,a[2]*16+Math.floor(n/256)];if(pos.some(x=>Math.abs(x)>100000))throw Error('Invalid chunk position');}}}
 if(w.version===1)for(const [k,v] of Object.entries(w.edits)){const a=k.split(',').map(Number);if(a.length!==3||a.join(',')!==k||!a.every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=100000)||![null,'dirt','stone'].includes(v))throw Error('Invalid terrain');}
 if(Object.keys(w.receipts).length!==w.revision)throw Error('Invalid revision history');
 for(const [k,v] of Object.entries(w.receipts))if(!/^[a-zA-Z0-9_-]{1,80}$/.test(k)||typeof v!=='string')throw Error('Invalid receipt');
 if(w.clock!==undefined||w.entities!==undefined)validatePhysical(w);
 return w;
}
export function encode(world){const raw=JSON.stringify(world);restore(raw);return raw;}
