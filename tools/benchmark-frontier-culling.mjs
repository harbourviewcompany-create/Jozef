import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
// Run after strict build: node tools/benchmark-frontier-culling.mjs <predecessor .typed-build>.
// This CPU-only probe cannot certify a browser frame or physical GPU.
if(process.argv.length!==3)throw Error('Provide predecessor compiled .typed-build directory');
const load=(root,path)=>import(pathToFileURL(resolve(root,path)).href);
const prior=resolve(process.argv[2]),current=resolve('.typed-build');
const old=await load(prior,'game/frontier-buffers.js');
const fresh=await load(current,'game/frontier-buffers.js');
const {frontierTerrain,frontierApron,mergeTerrainMeshes}=await load(prior,'game/frontier-terrain.js');
const {createFrontierDecor}=await load(prior,'game/frontier-assets.js');
const {createPhysicalWorld}=await load(prior,'packages/world-kernel/physical.js');
const cases=[];
for(const seed of [17,231,9001])for(const [x,y,z] of [[0,1,0],[-32,3,24],[98000,12,-97000]]){
 const w=createPhysicalWorld(seed),p={x,y,z},terrain=old.indexFrontierMesh(frontierTerrain(w,p,24));
 // Use real bounded apron geometry, with fixed deterministic sampled ground.
 const ground=(x,z)=>Math.floor(Math.sin(x*.1)+Math.cos(z*.1));
 const decor=old.indexFrontierMesh(mergeTerrainMeshes(frontierApron(p,ground),createFrontierDecor(seed,p,ground)));
 for(let i=0;i<60;i++){
  const f=old.frontierFrustum([x+.5+i*.13,y+1.62,z+.5-i*.21],i*Math.PI/30,(i%9-4)*.19,i%2?.59:1.7);
  cases.push([terrain.ranges,f],[decor.ranges,f]);
 }
}
const hash=createHash('sha256');let tests=0,ranges=0,runs=0;
for(const [mesh,f] of cases){const a=old.visibleFrontierRuns(mesh,f),b=fresh.visibleFrontierRuns(mesh,f);assert.deepEqual(a,b);hash.update(JSON.stringify(a));tests++;ranges+=mesh.length;runs+=a.length;}
const timing=[];
for(let i=0;i<7;i++)for(const [name,m] of i%2?[['new',fresh],['old',old]]:[['old',old],['new',fresh]]){
 const start=performance.now();let n=0;for(let repeat=0;repeat<10;repeat++)for(const c of cases)n+=m.visibleFrontierRuns(...c).length;
 timing.push({name,runs:n,ms:+(performance.now()-start).toFixed(3)});
}
console.log(JSON.stringify({tests,ranges,runs,digest:hash.digest('hex'),timing},null,2));
