import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createWorld,createFoundingWorld,upgradeSpatial,voxel,writeVoxelColumn,highestSolidY,VOXEL_AIR,VOXEL_DIRT,VOXEL_STONE,MAX_VOXEL_COLUMN} from '../.typed-build/packages/world-kernel/index.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {writeEdit} from '../.typed-build/packages/world-kernel/spatial.js';
import {frontierTerrain,frontierApron,mergeTerrainMeshes} from '../.typed-build/game/frontier-terrain.js';
import {createFrontierDecor} from '../.typed-build/game/frontier-assets.js';
import {withFrontierGround,FRONTIER_GROUND_BYTES} from '../.typed-build/game/frontier-ground.js';
import {RenderingResources} from '../.typed-build/game/render-resources.js';

const code=v=>v===null?VOXEL_AIR:v==='dirt'?VOXEL_DIRT:VOXEL_STONE;
test('canonical column query is exactly scalar voxel authority across legacy, generator, chunk and explicit air edits',()=>{
 for(const base of [createWorld(17),createFoundingWorld(17),createFoundingWorld(-73),createFoundingWorld(Number.MAX_SAFE_INTEGER-1)]){
  const edits={'-17,-17,-16':'stone','-17,-16,-16':null,'-17,0,-16':'dirt','16,16,15':'stone','16,15,15':null,'100000,99999,-100000':null};
  const legacy={...base,edits};
  for(const world of [legacy,upgradeSpatial(legacy)]){
   for(const [x,z,min,max] of [[-17,-16,-32,31],[16,15,-20,25],[0,0,-26,25],[100000,-100000,99980,100000],[-100000,100000,-100000,-99937]]){
    const out=new Uint8Array(MAX_VOXEL_COLUMN+4).fill(255);writeVoxelColumn(world,x,z,min,max,out,2);
    const scalar=Array.from({length:max-min+1},(_,i)=>code(voxel(world,{x,y:min+i,z})));
    assert.deepEqual([...out.slice(2,2+max-min+1)],scalar);
    const top=scalar.findLastIndex(v=>v!==VOXEL_AIR);assert.equal(highestSolidY(world,x,z,min,max),top<0?undefined:min+top);
    assert.deepEqual([...out.slice(0,2)],[255,255]);assert.ok(out.slice(2+max-min+1).every(v=>v===255));
   }
  }
 }
});
test('column query rejects invalid admission before writing and uses current immutable edit generation',()=>{
 const w=createPhysicalWorld(17),out=new Uint8Array(64).fill(255);
 for(const args of [[0,0,-40,40,out],[0,0,1,0,out],[100001,0,0,1,out],[0,0,0,1,out,63],[0,0,.5,1,out]])assert.throws(()=>writeVoxelColumn(w,...args),/Invalid voxel column/);
 assert.ok(out.every(n=>n===255));
 const p={x:0,y:0,z:0};const a={...w,chunks:writeEdit(w.chunks,p,'stone')},b={...a,chunks:writeEdit(a.chunks,p,null)};
 writeVoxelColumn(a,0,0,0,0,out);assert.equal(out[0],VOXEL_STONE);
 writeVoxelColumn(b,0,0,0,0,out);assert.equal(out[0],VOXEL_AIR);
 writeVoxelColumn(a,0,0,0,0,out);assert.equal(out[0],VOXEL_STONE);
});
const digest=mesh=>{const h=createHash('sha256');for(const a of [mesh.positions,mesh.normals,mesh.colors])h.update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength));return h.digest('hex');};
const scalarGround=(w,p,x,z)=>{for(let y=p.y+14;y>=p.y-10;y--)if(voxel(w,{x:Math.round(x),y,z:Math.round(z)})!==null)return y+1;return p.y-10;};
test('near mesh retains exact JW323 bytes; JW423 stable decor baseline and edited terrain match scalar ground',()=>{
 const w=createPhysicalWorld(17),p=w.entities.p1.position,owner=new RenderingResources();
 // Terrain hash is unchanged from exact JW323; stable decoration intentionally
 // changes the former camera-relative decor digest.
 assert.equal(digest(frontierTerrain(w,p,24)),'6445a9637abcea6bc624a940d4b5286475f4c5c2ad96d0bb350839a206ac4d76');
 const far=world=>withFrontierGround(owner,world,p,ground=>mergeTerrainMeshes(frontierApron(p,ground),createFrontierDecor(world.seed,p,ground)));
 assert.equal(digest(far(w)),'1345d04c4540a1bd451a5b134f690ca929e476256974ad5cfd4195698467a670');
 const edited={...w,chunks:writeEdit(writeEdit(w.chunks,{x:-24,y:p.y+14,z:16},'stone'),{x:24,y:p.y,z:16},null)};
 const scalar=(x,z)=>scalarGround(edited,p,x,z);
 assert.deepEqual(far(edited),mergeTerrainMeshes(frontierApron(p,scalar),createFrontierDecor(edited.seed,p,scalar)));
 assert.equal(owner.report().bytes,0);assert.equal(owner.report().allocations,0);
});
test('ground staging is bounded, disposed on interruption, and rejects a stale retained sample',()=>{
 const w=createPhysicalWorld(17),p=w.entities.p1.position,owner=new RenderingResources(FRONTIER_GROUND_BYTES);
 const held=owner.reserve(1);assert.throws(()=>withFrontierGround(owner,w,p,()=>assert.fail()),/budget exceeded/);held.release();
 let stale;assert.throws(()=>withFrontierGround(owner,w,p,ground=>{
  stale=ground;assert.equal(owner.report().bytes,FRONTIER_GROUND_BYTES);
  assert.equal(ground(-3,-4),scalarGround(w,p,-3,-4));assert.equal(ground(-3,-4),scalarGround(w,p,-3,-4));
  assert.throws(()=>ground(106,0),/outside/);throw Error('interrupt');
 }),/interrupt/);
 assert.equal(owner.report().bytes,0);assert.throws(()=>stale(0,0),/released/);
 withFrontierGround(owner,w,p,ground=>assert.equal(ground(0,0),scalarGround(w,p,0,0)));
 assert.equal(owner.report().allocations,0);
});

test('translated negative-chunk and edited near meshes retain exact prior-generation triangle streams',()=>{
 for(const [seed,x,y,z,expected] of [
  [-23,-16,8,-24,'547c23445827911bc1d46fae1c149e8bf7ed162f1e59c2926cf509e668d928c9'],
  [91,32,2,-8,'dd4265156d84130225a816d530d7561b27f48fde9057eb309f592927be9efebb'],
  [17,-8,0,16,'47b0da65c2aaa6fa2c5d613154a1d685ca08b53c529356bd6dbc7b5621811aa6']
 ]){
  const w=createPhysicalWorld(seed);let chunks=w.chunks;
  for(const [dx,dy,dz,m] of [[-1,0,0,null],[0,1,0,'stone'],[1,-1,1,null],[-8,2,7,'dirt']])chunks=writeEdit(chunks,{x:x+dx,y:y+dy,z:z+dz},m);
  assert.equal(digest(frontierTerrain({...w,chunks},{x,y,z},24)),expected);
 }
});

test('JW410 rolling ground cache preserves exact geometry across negative travel, diagonal steps, elevation, edits and world switch',async()=>{
 const {FrontierGroundCache}=await import('../.typed-build/game/frontier-ground.js');
 const owner=new RenderingResources(),cache=new FrontierGroundCache(owner);
 const world=createPhysicalWorld(17),start=world.entities.p1.position;
 const make=(w,p,ground)=>mergeTerrainMeshes(frontierApron(p,ground),createFrontierDecor(w.seed,p,ground));
 try{
  let w=world;
  for(const [x,y,z,edit] of [[0,0,0,false],[8,0,0,false],[-8,0,8,false],[-16,0,-8,false],[-16,1,-8,false],[-16,1,-8,true],[240,1,-8,false]]){
   const p={x:start.x+x,y:start.y+y,z:start.z+z};
   if(edit)w={...w,chunks:writeEdit(w.chunks,{x:p.x,y:p.y+3,z:p.z},'stone')};
   const expected=withFrontierGround(owner,w,p,g=>make(w,p,g));let stale;
   const actual=cache.withGround(w,p,g=>{stale=g;return make(w,p,g);});
   assert.equal(digest(actual),digest(expected));
   assert.throws(()=>stale(p.x,p.z),/released/);
   assert.equal(owner.report().bytes,FRONTIER_GROUND_BYTES);
  }
  const next=createPhysicalWorld(19);const p={x:240,y:1,z:-8};
  assert.equal(digest(cache.withGround(next,p,g=>make(next,p,g))),digest(withFrontierGround(owner,next,p,g=>make(next,p,g))));
  assert.ok(cache.report().hits>0);
 }finally{cache.trim();}
 assert.equal(owner.report().bytes,0);assert.equal(owner.report().allocations,0);
});

test('JW423 immutable chunk edits invalidate only affected cached vegetation columns, including rollback and negative seams',async()=>{
 const {FrontierGroundCache}=await import('../.typed-build/game/frontier-ground.js');
 const owner=new RenderingResources(),cache=new FrontierGroundCache(owner),w=createPhysicalWorld(17),p={x:0,y:0,z:0};
 const points=[[-17,-17],[-16,-16],[-1,-1],[0,0],[15,15],[16,16],[100,100]];
 const sample=(world,center=p)=>cache.withGround(world,center,g=>points.map(([x,z])=>g(x,z)));
 try{
  const base=sample(w);assert.equal(cache.report().misses,points.length);
  const distant={...w,chunks:writeEdit(w.chunks,{x:500,y:0,z:500},'stone')};
  assert.deepEqual(sample(distant),base);assert.equal(cache.report().misses,points.length);
  const vertical={...distant,chunks:writeEdit(distant.chunks,{x:0,y:64,z:0},'stone')};
  assert.deepEqual(sample(vertical),base);assert.equal(cache.report().misses,points.length);
  const local={...vertical,chunks:writeEdit(vertical.chunks,{x:-1,y:14,z:-1},'stone')};
  assert.deepEqual(sample(local,{x:1,y:0,z:1}),points.map(([x,z])=>scalarGround(local,p,x,z)));
  assert.equal(cache.report().invalidatedColumns,2);assert.equal(cache.report().misses,points.length+2);
  assert.deepEqual(sample(vertical),base);assert.equal(cache.report().invalidatedColumns,4);
 }finally{cache.trim();}
 assert.equal(owner.report().bytes,0);
});

test('JW427 canonical mining clears original rooted foliage, building buries it and restoring soil restores it after reload',async()=>{
 const {apply,supportsRootedVegetation}=await import('../.typed-build/packages/world-kernel/index.js');
 const {elevation}=await import('../.typed-build/packages/world-kernel/geography.js');
 for(const base of [createWorld(17),createFoundingWorld(17)]){
  for(const w of [base,upgradeSpatial(base)]){
   const x=9,z=-6,y=w.generator===1?elevation(w.seed,x,z):0,root={x,y,z};
   const support=(world,top)=>supportsRootedVegetation(world,x,z,top);
   assert.equal(support(w,y),true);
   const mined=apply(w,{id:'root-mine',type:'mine',actor:'p1',revision:w.revision,position:root});
   assert.equal(support(JSON.parse(JSON.stringify(mined)),y-1),false);
   assert.equal(support(mined,y),false);
   assert.equal(mined.players.p1.dirt,1);
   const replaced=apply(mined,{id:'root-restore',type:'build',actor:'p1',revision:mined.revision,position:root,material:'dirt'});
   assert.equal(support(JSON.parse(JSON.stringify(replaced)),y),true);
   const stocked=apply(replaced,{id:'root-stock',type:'mine',actor:'p1',revision:replaced.revision,position:{x:x+1,y,z}});
   const buried=apply(stocked,{id:'root-bury',type:'build',actor:'p1',revision:stocked.revision,position:{x,y:y+1,z},material:'dirt'});
   assert.equal(support(buried,y+1),false);assert.equal(support(buried,y),false);
   assert.equal(support(w,y),true);
  }
 }
});

test('JW427 root removal suppresses ornamental geometry and obstruction without moving other trees',()=>{
 const seed=17,center={x:0,y:0,z:0},ground=()=>1;
 const fullBoxes=[],clearedBoxes=[],roots=[];
 const full=createFrontierDecor(seed,center,ground,(...box)=>fullBoxes.push(box),(x,z)=>{roots.push([x,z]);return true;});
 const [rx,rz]=roots[0];
 const cleared=createFrontierDecor(seed,center,ground,(...box)=>clearedBoxes.push(box),(x,z)=>x!==rx||z!==rz);
 assert.ok(cleared.positions.length<full.positions.length);
 assert.ok(clearedBoxes.length<fullBoxes.length);
 let j=0;for(const box of fullBoxes)if(JSON.stringify(box)===JSON.stringify(clearedBoxes[j]))j++;
 assert.equal(j,clearedBoxes.length);
 assert.deepEqual(createFrontierDecor(seed,center,ground,undefined,()=>true),full);
});

test('JW429 root support matches scalar authority across chunk seams and every root/above override',async()=>{
 const {supportsRootedVegetation}=await import('../.typed-build/packages/world-kernel/index.js');
 const {elevation}=await import('../.typed-build/packages/world-kernel/geography.js');
 for(const base of [createWorld(1),createFoundingWorld(17),createFoundingWorld(-73)]){
  for(const x of [-100000,-17,-16,-1,0,15,16,100000])for(const z of [-17,0,16]){
   const root=base.generator===1?elevation(base.seed,x,z):0;
   for(const soil of [undefined,null,'dirt','stone'])for(const above of [undefined,null,'dirt','stone']){
    const edits={};if(soil!==undefined)edits[[x,root,z]]=soil;if(above!==undefined)edits[[x,root+1,z]]=above;
    const flat={...base,edits};
    for(const w of [flat,upgradeSpatial(flat)])for(const y of [root-1,root,root+1]){
     const expected=y===root&&voxel(w,{x,y:root,z})==='dirt'&&voxel(w,{x,y:root+1,z})===null;
     assert.equal(supportsRootedVegetation(w,x,z,y),expected);
    }
   }
  }
 }
});
