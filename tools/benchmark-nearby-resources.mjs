import {performance} from 'node:perf_hooks';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
// Usage: node tools/benchmark-nearby-resources.mjs ../predecessor/.typed-build
// Compare a fixed synthetic late-world ledger, not a frame/native benchmark.
if(!process.argv[2])throw Error('Pass the exact predecessor .typed-build directory');
const base=pathToFileURL(resolve(process.argv[2])).href,candidate=pathToFileURL(resolve('.typed-build')).href;
async function load(dir){
 const [physical,geo,wood,rock,projection]=await Promise.all([
  import(dir+'/packages/world-kernel/physical.js'),import(dir+'/packages/world-kernel/geography.js'),
  import(dir+'/packages/world-kernel/woodland.js'),import(dir+'/packages/world-kernel/quarry.js'),
  import(dir+'/packages/runtime/presentation.js')]);
 return {physical,geo,wood,rock,projection};
}
const [a,b]=await Promise.all([load(base),load(candidate)]),{createNearbyResources}=await import(candidate+'/game/nearby-resources.js');
const src=a.physical.createPhysicalWorld(17,2);
const directory=Object.fromEntries(Array.from({length:1500},(_,i)=>[[100+Math.floor(i/5),100,i%5].join(','),'p1']));
const quarry=Object.fromEntries(Array.from({length:1500},(_,i)=>[[100+Math.floor(i/2),100,i%2].join(','),'p1']));
const worlds=Array.from({length:180},(_,i)=>{
 const x=16+Math.floor(i/3)%12,z=16+Math.floor(i/36);
 return {...src,clock:i,woodland:{version:1,wood:{p1:1500,p2:0},harvested:directory},quarried:quarry,
 entities:{...src.entities,p1:{...src.entities.p1,position:{x,y:a.geo.generatedElevation(src.seed,x,z,2)+1,z}}}};
});
// Same ledger identity on each simulation/presentation sample.
const stationary=worlds.map((w,i)=>({...worlds[0],clock:i}));
const normalized=worlds.map(w=>({...w,woodland:worlds[0].woodland}));
function run(m,optimized,kind){
 const copies=new m.projection.PresentationSnapshots(),cached=optimized?createNearbyResources():null;
 const start=performance.now();let out;
 if(kind==='snapshot'){
  out=stationary.map(w=>copies.copy(w));
 }else{
  out=normalized.map(w=>[cached?cached.tree(w,'p1'):m.wood.nearestHarvestTree(w,'p1'),cached?cached.rock(w,'p1'):m.rock.nearestCollectibleRock(w,'p1')]);
 }
 const elapsed=performance.now()-start;
 return {ms:+elapsed.toFixed(3),hash:createHash('sha256').update(JSON.stringify(out)).digest('hex')};
}
for(const kind of ['snapshot','resources']){
 const old=[],next=[];let hash;
 for(let i=0;i<5;i++){
  const pair=i%2?[run(b,true,kind),run(a,false,kind)].reverse():[run(a,false,kind),run(b,true,kind)];
  assert.equal(pair[0].hash,pair[1].hash);hash=pair[0].hash;old.push(pair[0].ms);next.push(pair[1].ms);
 }
 console.log(JSON.stringify({kind,samplesPerBatch:180,ledgerEntriesEach:1500,old,next,hash}));
}
