// Compare two exact compiled source trees. Use independent worktrees/builds;
// no runtime dependency, no installation or deployment changes.
// node benchmarks/jw324-reconstruction.mjs /absolute/parent/.typed-build /absolute/candidate/.typed-build
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
const paths=process.argv.slice(2);if(paths.length!==2)throw Error('Supply parent and candidate compiled roots');
async function load(root){
 const at=p=>import(pathToFileURL(resolve(root,p)).href);
 const [{frontierTerrain,frontierApron,mergeTerrainMeshes},{createFrontierDecor},{FrontierRegions},{RenderingResources},{indexFrontierMesh},{createPhysicalWorld},{voxel}]=await Promise.all([
  at('game/frontier-terrain.js'),at('game/frontier-assets.js'),at('game/frontier-regions.js'),at('game/render-resources.js'),at('game/frontier-buffers.js'),at('packages/world-kernel/physical.js'),at('packages/world-kernel/index.js')]);
 let withFrontierGround;try{({withFrontierGround}=await at('game/frontier-ground.js'));}catch(e){if(e.code!=='ERR_MODULE_NOT_FOUND')throw e;}
 return {frontierTerrain,frontierApron,mergeTerrainMeshes,createFrontierDecor,FrontierRegions,RenderingResources,indexFrontierMesh,createPhysicalWorld,voxel,withFrontierGround};
}
const versions={parent:await load(paths[0]),candidate:await load(paths[1])};
const results={parent:[],candidate:[]},digests={};
const digest=mesh=>{const h=createHash('sha256');for(const a of [mesh.positions,mesh.normals,mesh.colors])h.update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength));return h.digest('hex');};
for(let i=0;i<21;i++)for(const kind of i%2?['candidate','parent']:['parent','candidate']){
 const v=versions[kind],w=v.createPhysicalWorld(17),p=w.entities.p1.position,owner=new v.RenderingResources(),cache=new v.FrontierRegions(owner);
 let start=performance.now(),near=0,nearPack=0,nearHash;
 cache.withMesh(w,p,24,mesh=>{near=performance.now()-start;start=performance.now();v.indexFrontierMesh(mesh);nearPack=performance.now()-start;if(i===0)nearHash=digest(mesh);});
 start=performance.now();
 const build=ground=>v.mergeTerrainMeshes(v.frontierApron(p,ground),v.createFrontierDecor(w.seed,p,ground));
 let farMesh;
 if(v.withFrontierGround)farMesh=v.withFrontierGround(owner,w,p,build);
 else{
  const heights=new Map();
  farMesh=build((x,z)=>{const a=Math.round(x),b=Math.round(z),key=(a-p.x+105)*211+b-p.z+105;if(heights.has(key))return heights.get(key);let height=p.y-10;for(let y=p.y+14;y>=p.y-10;y--)if(v.voxel(w,{x:a,y,z:b})!==null){height=y+1;break;}heights.set(key,height);return height;});
 }
 const far=performance.now()-start;start=performance.now();v.indexFrontierMesh(farMesh);const farPack=performance.now()-start;
 if(i===0)digests[kind]={near:nearHash,far:digest(farMesh)};
 const peak=owner.report().peakBytes;cache.dispose();if(owner.report().bytes!==0)throw Error('Retained resources');
 results[kind].push({i,near,nearPack,far,farPack,reconstruction:near+far+nearPack+farPack,estimatedOwnedPeak:peak});
}
if(JSON.stringify(digests.parent)!==JSON.stringify(digests.candidate))throw Error('Geometry changed');
const q=(a,n)=>a.sort((x,y)=>x-y)[Math.ceil(a.length*n)-1];
const summary=Object.fromEntries(Object.entries(results).map(([kind,values])=>[kind,Object.fromEntries(['near','nearPack','far','farPack','reconstruction'].map(k=>[k,{p50:q(values.map(x=>x[k]),.5),p95:q(values.map(x=>x[k]),.95)}]))]));
console.log(JSON.stringify({environment:{node:process.version,platform:process.platform,arch:process.arch},digests,summary,results,note:'21 alternating fresh renderer-owner reconstructions per version in one Node process. All samples including first retained. CPU-only, no browser/GPU/compositor claim.'},null,2));
