// Synthetic semantic verifier benchmark, not a Cloudflare runtime benchmark.
import {historyCheckpoint} from '../.typed-build/server/history-checkpoint.js';
import {digest,root} from '../.typed-build/server/history.js';
import {randomBytes} from 'node:crypto';
import assert from 'node:assert/strict';
const n=1000000,p={id:'million-event-synthetic',p1:{sequence:n,last:''},p2:{sequence:0,last:''}};
p.origin=root({...p,p1:{sequence:0,last:''}});
let previous=p.origin;
function event(r,prev){return JSON.stringify([p.id,r,r,'p1',r,{type:'move',dx:r%2?1:-1,dz:0},prev]);}
for(let r=1;r<=n;r++)previous=digest(event(r,previous));
p.head=previous;p.p1.last=digest(JSON.stringify({id:'p1_'+n,actor:'p1',revision:n-1,type:'move',dx:-1,dz:0}));
const target={source:'a'.repeat(64),bodyChecksum:'b'.repeat(64),progress:p,count:n,clock:n},key=randomBytes(32);
let verifier=historyCheckpoint(target,key),batch=[],peak=0;previous=p.origin;let start=performance.now();
for(let r=1;r<=n;r++){
 const e=event(r,previous);previous=digest(e);batch.push(e);
 if(batch.length===256||r===n){
  const seal=verifier.page(batch);verifier=historyCheckpoint(target,key,seal,r);
  batch=[];peak=Math.max(peak,process.memoryUsage().heapUsed);
 }
}
assert.equal(verifier.revision,n);verifier.finish();
console.log(JSON.stringify({events:n,pageSize:256,resumeEachPage:true,semanticMs:Math.round(performance.now()-start),sampledHeapMiB:Math.round(peak/1048576),rssMiB:Math.round(process.memoryUsage().rss/1048576)}));
