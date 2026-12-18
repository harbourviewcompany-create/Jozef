const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const integer=x=>Number.isSafeInteger(x)&&x>=0;
export function restore(raw){
 const w=JSON.parse(raw);
 if(!record(w)||w.version!==1||!Number.isSafeInteger(w.seed)||!integer(w.revision)||!record(w.edits)||!record(w.players)||!record(w.receipts))throw Error('Invalid snapshot');
 if(w.generator!==undefined&&w.generator!==1)throw Error('Unsupported generator');
 if(Object.keys(w.players).sort().join(',')!=='p1,p2')throw Error('Invalid players');
 for(const p of Object.values(w.players))if(!record(p)||Object.keys(p).sort().join(',')!=='dirt,stone'||!integer(p.dirt)||!integer(p.stone))throw Error('Invalid inventory');
 for(const [k,v] of Object.entries(w.edits)){const a=k.split(',').map(Number);if(a.length!==3||a.join(',')!==k||!a.every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=100000)||![null,'dirt','stone'].includes(v))throw Error('Invalid terrain');}
 if(Object.keys(w.receipts).length!==w.revision)throw Error('Invalid revision history');
 for(const [k,v] of Object.entries(w.receipts))if(!/^[a-zA-Z0-9_-]{1,80}$/.test(k)||typeof v!=='string')throw Error('Invalid receipt');
 return w;
}
export function encode(world){const raw=JSON.stringify(world);restore(raw);return raw;}
