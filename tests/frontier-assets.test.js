import test from 'node:test';
import assert from 'node:assert/strict';
import {createFrontierDecor,buildingMesh,characterMesh,waterMesh,MAX_DECOR_TRIANGLES,FRONTIER_ASSET_VERSION} from '../.typed-build/game/frontier-assets.js';
const ground=(x,z)=>Math.floor(Math.sin(x*.1)+Math.cos(z*.1));
function inspect(mesh,maxTriangles){
 assert.ok(mesh.positions instanceof Float32Array);
 assert.equal(mesh.positions.length%9,0);
 assert.equal(mesh.positions.length,mesh.normals.length);
 assert.equal(mesh.positions.length,mesh.colors.length);
 assert.ok(mesh.positions.length>0);assert.ok(mesh.positions.length/9<=maxTriangles);
 for(const v of mesh.positions)assert.ok(Number.isFinite(v));
 for(let i=0;i<mesh.normals.length;i+=3){
  assert.ok(Math.abs(Math.hypot(mesh.normals[i],mesh.normals[i+1],mesh.normals[i+2])-1)<1e-6);
 }
 for(const v of mesh.colors)assert.ok(v>=0&&v<=1);
}
test('original frontier decoration has deterministic bounded geometry and valid normals',()=>{
 assert.equal(FRONTIER_ASSET_VERSION,2);
 const a=createFrontierDecor(17,{x:0,y:0,z:0},ground),b=createFrontierDecor(17,{x:0,y:0,z:0},ground);
 inspect(a,MAX_DECOR_TRIANGLES);
 assert.deepEqual(a,b);
 assert.notDeepEqual(a.positions,createFrontierDecor(18,{x:0,y:0,z:0},ground).positions);
 assert.ok(a.positions.length*4+a.normals.length*4+a.colors.length*4<3*1024*1024);
});
test('decor uses caller ground, leaves central clearing and owns detached arrays',()=>{
 let calls=0;
 const first=createFrontierDecor(5,{x:0,y:0,z:0},()=>{calls++;return 40;});
 assert.ok(calls<=600);assert.ok(calls>100);
 // Every near vertex belongs to a ground-aligned tree, rock or grass asset.
 for(let i=0;i<first.positions.length;i+=3){
  const x=first.positions[i],y=first.positions[i+1],z=first.positions[i+2];
  if(Math.hypot(x,z)<100)assert.ok(y>=39.8);
 }
 const second=createFrontierDecor(5,{x:0,y:0,z:0},()=>40);
 first.positions[0]=12345;assert.notEqual(second.positions[0],12345);
});
test('canonical settlement visuals and both animated family silhouettes are bounded',()=>{
 for(const kind of ['cottage','farm','kiln','beacon','market','mill'])inspect(buildingMesh(kind,0,3,0),4000);
 for(const daddy of [true,false])for(const phase of [0,1,Math.PI])inspect(characterMesh(daddy,phase),1500);
 const father=characterMesh(true,0),child=characterMesh(false,0);
 const maxY=mesh=>Math.max(...Array.from(mesh.positions).filter((_,i)=>i%3===1));
 assert.ok(maxY(father)>maxY(child)+.3);
 assert.notDeepEqual(characterMesh(true,0).positions,characterMesh(true,1).positions);
});
test('water is an explicit optional asset with bounded dimensions and no inferred terrain',()=>{
 inspect(waterMesh(0,2,0,12,48),3000);
 assert.throws(()=>waterMesh(0,0,0,100,10),/bounds/);
 assert.throws(()=>waterMesh(0,0,0,1,1000),/bounds/);
});
test('asset public boundaries reject malformed values before producing buffers',()=>{
 assert.throws(()=>createFrontierDecor(NaN,{x:0,y:0,z:0},ground),/seed/);
 assert.throws(()=>createFrontierDecor(1,{x:Infinity,y:0,z:0},ground),/coordinates/);
 assert.throws(()=>createFrontierDecor(1,{x:0,y:0,z:0},()=>NaN),/coordinates/);
 assert.throws(()=>buildingMesh('cottage',0,NaN,0),/coordinates/);
 assert.throws(()=>characterMesh(true,Infinity),/coordinates/);
});

test('actual generated mesh triangles prove flat material and reject differing vertex payload',async()=>{
 const {flatTriangleMaterial}=await import('../.typed-build/game/frontier-buffers.js');
 const {frontierTerrain,frontierApron}=await import('../.typed-build/game/frontier-terrain.js');
 const {createPhysicalWorld}=await import('../.typed-build/packages/world-kernel/physical.js');
 for(const seed of [1,17,77]){const w=createPhysicalWorld(seed),p=w.entities.p1.position;for(const mesh of [frontierTerrain(w,p,24),frontierApron(p,ground),createFrontierDecor(seed,p,ground)])assert.equal(flatTriangleMaterial(mesh),true);}
 for(const id of ['cottage','farm','kiln','beacon','market','mill'])assert.equal(flatTriangleMaterial(buildingMesh(id,0,0,0)),true);
 for(const a of [true,false])for(const phase of [0,.3,1,Math.PI])assert.equal(flatTriangleMaterial(characterMesh(a,phase)),true);
 const mesh=characterMesh(true,0);mesh.colors[3]=mesh.colors[0]+.125;assert.equal(flatTriangleMaterial(mesh),false);
});

test('JW423 vegetation occluders retain exact world-coordinate identity across positive and negative cell seams',()=>{
 const boxes=center=>{const result=[];createFrontierDecor(17,center,ground,(...box)=>result.push(box));return result;};
 const a=boxes({x:-1,y:0,z:-1}),b=boxes({x:0,y:0,z:0}),c=boxes({x:16,y:0,z:16});
 const key=box=>JSON.stringify(box);
 const shared=(left,right)=>{const keys=new Set(right.map(key));return left.filter(x=>keys.has(key(x))).length;};
 assert.ok(shared(a,b)>90);assert.ok(shared(b,c)>90);
 assert.deepEqual(a,boxes({x:-16,y:0,z:-16}));
 assert.deepEqual(b,boxes({x:15,y:0,z:15}));
 assert.notDeepEqual(a,c);
 assert.ok(b.every(box=>Math.hypot((box[0]+box[3])/2,(box[2]+box[5])/2)>6));
});

test('JW423 exact asset emission retains predecessor Float32 bytes across cell seams and original silhouettes',async()=>{
 const {createHash}=await import('node:crypto');
 const digest=m=>{const h=createHash('sha256');for(const a of [m.positions,m.normals,m.colors])h.update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength));return h.digest('hex');};
 // Measured against PR26 exact 5e7e671, except the intentional PR33 beard correction.
 for(const [mesh,expected] of [
  [createFrontierDecor(17,{x:0,y:0,z:0},ground),'7c011079b5f4215964993442388860e918e5c518a055881223e1f1f8cc4f3d4b'],
  [createFrontierDecor(-73,{x:-16,y:2,z:32},ground),'c60eaf25eb18d17bdeeb31d3723ada3a90259827abe470e958aacbf85df99ab3'],
  [characterMesh(true,.7),'3700ec9219a889693c5a5d1c25b83a3b3c16445b81e752d81c10ab3ac989ed82'],
  [buildingMesh('market',0,0,0),'430805175c1c97dee3d2d15b67a43ea7212f48f4972130b89ed70b98f3bed302']
 ])assert.equal(digest(mesh),expected);
});

import {settlementStage} from '../.typed-build/game/settlement-stage.js';
test('settlement clock assembles a cottage and barley regrows after harvest',()=>{
 const world={clock:100,settlement:{founded:100,plan:'cottage',grain:0,progress:0}};
 let size=0,height=0;
 for(let i=0;i<=4;i++){
  world.clock=100+i*5;
  const phase=settlementStage(world,'cottage',false);
  assert.equal(phase,i);
  const house=buildingMesh('cottage',0,0,0,phase);inspect(house,4000);
  assert.ok(house.positions.length>size);size=house.positions.length;
  world.settlement.progress=i*32;
  const crop=buildingMesh('barley',0,0,0,settlementStage(world,'barley',false));inspect(crop,4000);
  const h=Math.max(...crop.positions.filter((_,j)=>j%3===1));assert.ok(h>height);height=h;
 }
 world.clock=100;assert.equal(settlementStage(world,'cottage',true),4);
 world.settlement.progress=0;assert.equal(settlementStage(world,'barley',false),0);
 world.settlement.grain=24;assert.equal(settlementStage(world,'barley',false),4);
 assert.deepEqual(buildingMesh('barley',0,0,0),buildingMesh('field',0,0,0));
 inspect(buildingMesh('pitch',0,0,0),4000);
 assert.notDeepEqual(buildingMesh('pitch',0,0,0),buildingMesh('cottage',0,0,0));
});

import {pitchPiece} from '../.typed-build/game/frontier-assets.js';
import {pitchMotion} from '../.typed-build/game/pitch-motion.js';
import {flight,keeper,shotScores} from '../.typed-build/packages/world-kernel/valley.js';
test('keeper and ball use canonical shot arrival, bounded geometry and actor-specific cooldown',()=>{
 for(const piece of ['keeper','ball'])inspect(pitchPiece(piece),160);
 for(let last=0;last<100;last++){
  const score=Object.freeze({last});
  for(const reduced of [true,false]){
   const at=age=>pitchMotion(last+age,score,reduced);
   assert.equal(at(flight-1).arrival,false);
   assert.equal(at(flight).goal,shotScores(last));
   assert.equal(at(19).ball.x< -1.86,shotScores(last));
   assert.deepEqual(at(20).ball,pitchMotion(last+20,{},reduced).ball);
   assert.deepEqual(at(7),pitchMotion(last+7,JSON.parse(JSON.stringify(score)),reduced));
   if(!reduced)assert.equal(at(flight).keeperZ,keeper(last+flight)*.018);
   else assert.deepEqual(at(7).ball,at(0).ball);
  }
 }
});
