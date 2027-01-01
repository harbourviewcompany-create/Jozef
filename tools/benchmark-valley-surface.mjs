// Reproducible CPU construction evidence, never a frame/production gate.
// Usage after npm run build: node tools/benchmark-valley-surface.mjs [built dir]
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
const dir=resolve(process.argv[2]??'.typed-build');
const load=path=>import(pathToFileURL(resolve(dir,path)).href);
const {createPhysicalWorld}=await load('packages/world-kernel/physical.js');
const {writeEdit}=await load('packages/world-kernel/spatial.js');
const {valleySurfaceRegion}=await load('game/valley-surface-nets.js');
const {frontierTerrainRegion}=await load('game/frontier-terrain.js');
const samples=31,warmups=8;
const world=createPhysicalWorld(17),y=world.entities.p1.position.y;
const fixtures=[
 {name:'spawn',world,min:{x:0,y:y-10,z:0},max:{x:15,y:y+14,z:15}},
 {name:'negative seam',world,min:{x:-16,y:y-10,z:-16},max:{x:-1,y:y+14,z:-1}},
 {name:'edited volume',world:{...world,chunks:Array.from({length:32},(_,i)=>({x:i%8-4,y:y-2-Math.floor(i/16),z:(i*7)%8-4})).reduce((chunks,p)=>writeEdit(chunks,p,null),world.chunks)},min:{x:-8,y:y-10,z:-8},max:{x:7,y:y+14,z:7}}
];
const results=[];
function measure(fixture,fn){
 const {world,min,max}=fixture,values=[];let r;
 for(let i=0;i<warmups;i++)fn(world,min,max);
 for(let i=0;i<samples;i++){const start=performance.now();r=fn(world,min,max);values.push(performance.now()-start);}
 const sorted=[...values].sort((a,b)=>a-b),buffers=[r.mesh.positions,r.mesh.normals,r.mesh.colors,r.rows];
 if(r.sources)buffers.push(r.sources);
 const h=createHash('sha256');for(const a of buffers)h.update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength));
 return {samplesMs:values,medianMs:sorted[Math.floor(samples/2)],p95Ms:sorted[Math.ceil(samples*.95)-1],vertices:r.mesh.positions.length/3,bytes:buffers.reduce((sum,b)=>sum+b.byteLength,0),sha256:h.digest('hex')};
}
for(const fixture of fixtures)results.push({fixture:fixture.name,voxel:measure(fixture,frontierTerrainRegion),surface:measure(fixture,valleySurfaceRegion)});
console.log(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,samples,warmups,results},null,2));
