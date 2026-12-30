import test from 'node:test';
import assert from 'node:assert/strict';
import {adventureLaunch,adventureResolution,joystickTravel,committedWalkPresentation} from '../.typed-build/game/adventure-profile.js';
import {radialIntent,repeatInterval} from '../.typed-build/game/steering.js';
import {gait} from '../.typed-build/game/motion.js';
import {committedMotion} from '../.typed-build/game/motion-commit.js';
import {originalFrontierEye,resolveFrontierCamera,FrontierCameraOcclusion} from '../.typed-build/game/frontier-camera.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {RenderingResources} from '../.typed-build/game/render-resources.js';

test('explicit adventure entry, normalized analog travel and preserved legacy dead-zone',()=>{
 assert.equal(adventureLaunch('?play=valley'),true);assert.equal(adventureLaunch('?frontier=1'),false);
 assert.equal(radialIntent(6,8).strength,0);
 for(const width of [100,115,136]){
  const r=joystickTravel(width,width,width*.4,width*.4),dead=.13*r;
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8,x=Math.cos(a),y=Math.sin(a);
   assert.equal(radialIntent(x*dead*.99,y*dead*.99,r,dead).strength,0);
   const half=radialIntent(x*(dead+(r-dead)/2),y*(dead+(r-dead)/2),r,dead);
   assert.ok(Math.abs(half.strength-.5)<1e-12);
   const far=radialIntent(x*r*4,y*r*4,r,dead);
   assert.equal(far.strength,1);assert.ok(Math.abs(Math.hypot(far.thumbX,far.thumbY)-r)<1e-10);
  }
 }
 assert.ok(joystickTravel(10,10,50,50)>0);
 assert.equal(radialIntent(3,4,0,0).strength,0);
});

test('adaptive backing has a bounded pressure ladder, hysteresis and idle/cancellation reset',()=>{
 const q=adventureResolution();let t=0;const frames=(n,ms,active=true)=>{let changes=0;for(let i=0;i<n;i++)if(q.observe(t+=ms,active))changes++;return changes;};
 assert.equal(q.cap,720);assert.equal(frames(10,41),0);frames(1,1000,false);assert.equal(frames(10,41),0);
 assert.equal(frames(8,41),1);assert.equal(q.cap,640);
 assert.equal(frames(80,41),1);assert.equal(q.cap,540);assert.equal(frames(200,41),0);
 frames(1,2000,false);assert.equal(frames(100,16),0);assert.equal(frames(200,16),1);assert.equal(q.cap,640);
 assert.equal(frames(360,16),1);assert.equal(q.cap,720);assert.equal(frames(400,16),0);
 q.reset();assert.equal(q.observe(t+=10000,true),false);
});

test('slow analog step spans its actual cadence; diagonal heading follows admitted direction without new simulation moves',()=>{
 const g=gait(),m=committedMotion(),p={x:0,y:0,z:0},q={x:1,y:0,z:0},r={x:1,y:0,z:1};
 const duration=repeatInterval(.5),walk=committedWalkPresentation(duration,1,1),epoch=m.admission();
 assert.ok(walk);assert.equal(walk.heading,Math.PI/4);
 g.sample(p,0,false);m.publish(epoch,1,p,q,10,0,walk);
 const first=g.sample(q,20,false,m.take(1,q,0));assert.ok(first.visual.x>0&&first.visual.x<.1);
 const mid=g.sample(q,10+duration/2,false);assert.equal(mid.visual.x,.5);assert.equal(mid.moving,true);
 assert.deepEqual(g.sample(q,10+duration,false).visual,q);
 m.publish(epoch,2,q,r,20+duration,0,walk);
 const next=g.sample(r,30+duration,false,m.take(2,r,0));assert.ok(next.visual.z>0&&next.visual.z<.1);
 const end=g.sample(r,20+2*duration,false);assert.equal(end.heading,Math.PI/4);assert.deepEqual(end.visual,r);
 m.invalidate();m.publish(epoch,3,r,{x:2,y:0,z:1},2000,0,walk);assert.equal(m.take(3,{x:2,y:0,z:1},0),undefined);
 assert.equal(committedWalkPresentation(0,1,1),undefined);assert.equal(committedWalkPresentation(duration,0,0),undefined);
});

test('both adventure camera arms preserve canonical wall occlusion and cache invalidation without edits',()=>{
 const w=createPhysicalWorld(17),p=w.entities.p1.position,before=JSON.stringify(w),noBounds=new Float32Array(0);
 for(const mode of ['explore','overlook']){for(let i=0;i<16;i++){
  const yaw=i*Math.PI/8,eye=originalFrontierEye(p,yaw,true,mode),result=resolveFrontierCamera(w,p,yaw,noBounds,0,mode);
  assert.ok(result.voxelQueries<300);assert.ok(result.fraction>=0&&result.fraction<=1);
  if(result.fraction===1)assert.deepEqual(result.eye,eye);
 }}
 assert.equal(JSON.stringify(w),before);
 const owner=new RenderingResources(),pool=new FrontierCameraOcclusion(owner);pool.begin();pool.commit();
 const a=pool.resolve(w,p,0,'explore');assert.equal(pool.resolve(w,p,0,'explore'),a);assert.notEqual(pool.resolve(w,p,0,'overlook'),a);pool.dispose();assert.equal(owner.report().bytes,0);
});

test('original adventure figures keep identity silhouettes, bounded owned geometry and valid flat normals',async()=>{
 const {adventureCharacterMesh}=await import('../.typed-build/game/frontier-assets.js');
 const {flatTriangleMaterial}=await import('../.typed-build/game/frontier-buffers.js');
 const bounds=m=>{let y=-Infinity;for(let i=1;i<m.positions.length;i+=3)y=Math.max(y,m.positions[i]);return y;};
 for(const daddy of [true,false])for(const phase of [-1.5,0,1.5]){
  const m=adventureCharacterMesh(daddy,phase);
  assert.ok(m.positions.length>0&&m.positions.length/9<=1500);
  assert.equal(m.positions.length,m.normals.length);assert.equal(m.positions.length,m.colors.length);
  assert.ok(m.positions.every(Number.isFinite));assert.ok(m.colors.every(v=>v>=0&&v<=1));
  assert.equal(flatTriangleMaterial(m),true);
  assert.deepEqual(m,adventureCharacterMesh(daddy,phase));
  for(let i=0;i<m.normals.length;i+=3)assert.ok(Math.abs(Math.hypot(m.normals[i],m.normals[i+1],m.normals[i+2])-1)<1e-6);
 }
 assert.ok(bounds(adventureCharacterMesh(true,0))>bounds(adventureCharacterMesh(false,0))+.3);
 assert.notDeepEqual(adventureCharacterMesh(false,0).positions,adventureCharacterMesh(false,1).positions);
});

test('JW424 both original Adventure silhouettes retain a planted shoe through the entire stride',async()=>{
 const {adventureCharacterMesh}=await import('../.typed-build/game/frontier-assets.js');
 for(const daddy of [true,false])for(let i=-18;i<=18;i++){
  const mesh=adventureCharacterMesh(daddy,i/12);
  let minY=Infinity;
  for(let j=1;j<mesh.positions.length;j+=3)minY=Math.min(minY,mesh.positions[j]);
  assert.ok(Math.abs(minY)<1e-6,'stance must touch canonical foot plane: '+minY);
 }
});
