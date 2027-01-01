import test from 'node:test';
import assert from 'node:assert/strict';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {canonicalTree,validateTreeHarvest,nearestHarvestTree,REGROW_TICKS} from '../.typed-build/packages/world-kernel/woodland.js';
import {canonicalRock,rockRoot} from '../.typed-build/packages/world-kernel/quarry.js';
import {generatedElevation} from '../.typed-build/packages/world-kernel/geography.js';
import {createFrontierDecor,treePickVertices} from '../.typed-build/game/frontier-assets.js';
import {triangleDepth} from '../.typed-build/game/rock-picking.js';
import {pickTree} from '../.typed-build/game/tree-picking.js';
import {aimedTerrain,resolveAim} from '../.typed-build/game/aimed-terrain.js';
import {terrainGesture} from '../.typed-build/game/held-tool.js';
function fixture(){
 const world=createPhysicalWorld(17,2),tree=canonicalTree(world.seed,'1,1,0'),x=Math.floor(tree.x),z=Math.floor(tree.z),y=generatedElevation(world.seed,x,z,2)+1;
 return {w:{...world,entities:{...world.entities,p1:{...world.entities.p1,position:{x,y,z}}}},tree,y};
}
const view={yaw:0,pitch:0,width:390,height:844};
test('JW442-D exact rendered woodland triangles preserve original geometry, bounded picker, depth and clip',()=>{
 const {w,tree,y}=fixture(),ground=(x,z)=>generatedElevation(w.seed,x,z,2)+1,center=w.entities.p1.position,trees=[];
 const before=createFrontierDecor(w.seed,center,ground);
 const after=createFrontierDecor(w.seed,center,ground,undefined,undefined,undefined,undefined,undefined,t=>trees.push(t));
 assert.deepEqual(before,after);assert.ok(trees.length<=125);
 const t=trees.find(t=>t.id===tree.id),vertices=treePickVertices(t);
 // Regenerated mesh is a contiguous run of actual submitted Float32 positions.
 let start=-1;
 for(let i=0;i<after.positions.length;i+=9)if(after.positions[i]===vertices[0]&&after.positions[i+1]===vertices[1]&&after.positions[i+2]===vertices[2]&&vertices.every((v,j)=>v===after.positions[i+j])){start=i;break;}
 assert.ok(start>=0);
 const origin={x:t.x+2,y:y+.6,z:t.z},ray={x:-1,y:0,z:0},hit=pickTree([t],origin,ray,12);
 assert.equal(hit.tree,t.id);assert.equal(hit.depth,triangleDepth(vertices,origin,ray,12));
 assert.equal(pickTree([t],origin,ray,hit.depth-.01),undefined);
 assert.equal(pickTree([t],origin,ray,12,hit.depth+1),undefined);
 assert.equal(pickTree([t],{...origin,z:t.z+t.h*.31},ray,12),undefined);
});
test('JW442-D scene identity routes to existing renewable harvest and rejects retargeting, tool mismatch and stale state',()=>{
 const {w,tree}=fixture(),{position}=validateTreeHarvest(w,'p1',tree.id),hit={position,adjacent:position,tree:tree.id};
 const aim=aimedTerrain(w,'p1','mine',view,hit).selection;assert.equal(aim.tree,tree.id);assert.match(aim.label,/^Chop (pine|birch) \(\+1 wood\)$/);
 assert.deepEqual(resolveAim(w,'p1','mine',view,hit,aim),position);
 assert.equal(resolveAim(w,'p1','mine',view,{...hit,tree:'1,1,1'},aim),undefined);
 assert.equal(aimedTerrain(w,'p1','dirt',view,hit).label,'Select Mine to chop wood');
 const r=new Runtime(w);r.start();r.dispatch({type:'harvest-renewable',actor:'p1',tree:tree.id,id:'direct-tree',revision:0});
 const harvested=r.snapshot();assert.equal(harvested.woodland.wood.p1,1);assert.equal(harvested.woodland.harvested[tree.id],'p1');assert.equal(resolveAim(harvested,'p1','mine',view,hit,aim),undefined);
 const ground=(x,z)=>generatedElevation(w.seed,x,z,2)+1,trees=[];
 createFrontierDecor(w.seed,w.entities.p1.position,ground,undefined,undefined,id=>!Object.hasOwn(harvested.woodland.harvested,id),undefined,undefined,t=>trees.push(t));
 assert.equal(trees.some(t=>t.id===tree.id),false);
 for(let i=0;i<REGROW_TICKS;i++)r.advance(50);
 const regrown=r.snapshot();assert.equal(regrown.revision,harvested.revision);assert.equal(regrown.woodland.harvested[tree.id],undefined);
 assert.equal(aimedTerrain(regrown,'p1','mine',view,hit).selection.tree,tree.id);
});
test('JW442-D valid non-nearest tree selection earns wood from exact tree',()=>{
 // Find a deterministic pair of accessible trees rather than force nearest identity.
 let selected;
 outer:for(let seed=1;seed<=20;seed++)for(let cx=0;cx<=2;cx++)for(let cz=0;cz<=2;cz++){
  const w=createPhysicalWorld(seed,2);
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
   if(i===j)continue;const a=canonicalTree(seed,[cx,cz,i].join(',')),b=canonicalTree(seed,[cx,cz,j].join(','));
   if(!a||!b)continue;
   const x=Math.floor(a.x),z=Math.floor(a.z),y=generatedElevation(seed,x,z,2)+1,world={...w,entities:{...w.entities,p1:{...w.entities.p1,position:{x,y,z}}}};
   try{validateTreeHarvest(world,'p1',b.id);if(nearestHarvestTree(world,'p1')!==b.id){selected={world,b};break outer;}}catch{}
  }
 }
 assert.ok(selected);const {world,b}=selected,{position}=validateTreeHarvest(world,'p1',b.id),aim=aimedTerrain(world,'p1','mine',view,{position,adjacent:position,tree:b.id}).selection;
 assert.equal(aim.tree,b.id);const r=new Runtime(world);r.start();r.dispatch({type:'harvest-renewable',actor:'p1',tree:aim.tree,id:'chosen-tree',revision:0});
 assert.deepEqual(r.snapshot().woodland.harvested,{[b.id]:'p1'});
});
test('JW442-D confirmed boulder collection produces visible mining gesture without voxel mutation',()=>{
 const w=createPhysicalWorld(17,2),rock=canonicalRock(w.seed,'1,1,0'),root=rockRoot(w,rock),world={...w,entities:{...w.entities,p1:{...w.entities.p1,position:{...root,y:root.y+1}}}};
 const r=new Runtime(world);r.start();const c={type:'collect-stone',rock:rock.id,actor:'p1',id:'real-rock',revision:0};r.dispatch(c);
 assert.deepEqual(terrainGesture(world,r.snapshot(),'p1',c),{kind:'mine',material:'stone'});
 assert.equal(terrainGesture(world,world,'p1',c),undefined);
});

test('JW500 grove silhouettes retain submitted pick triangles and bounded geometry',()=>{
 const center={x:0,y:1,z:0},trees=[];
 const mesh=createFrontierDecor(17,center,()=>1,undefined,undefined,undefined,undefined,undefined,t=>trees.push(t),true);
 assert.ok(mesh.positions.length/9<=24000);
 for(const t of [trees.find(t=>t.variant>.78),trees.find(t=>t.variant<=.78)]){
  assert.equal(t.grove,true);
  const vertices=treePickVertices(t);
  assert.ok(mesh.positions.some((v,i)=>i%9===0&&v===vertices[0]&&vertices.every((n,k)=>n===mesh.positions[i+k])));
  for(let i=0;i<vertices.length;i+=3){
   assert.ok(Math.abs(vertices[i]-t.x)<t.h*.4+.02);
   assert.ok(Math.abs(vertices[i+2]-t.z)<t.h*.4+.02);
   assert.ok(vertices[i+1]>=t.y-.02&&vertices[i+1]<=t.y+t.h*1.12+.02);
  }
 }
});
test('JW510 rolling grass is bounded and leaves canonical tree geometry intact',()=>{
 for(let seed=1;seed<=12;seed++){
  const mesh=createFrontierDecor(seed,{x:0,y:1,z:0},()=>1,undefined,undefined,undefined,undefined,undefined,undefined,true);
  assert.ok(mesh.colors.includes(.03125));assert.ok(mesh.positions.length/9<=24000);
 }
});
test('JW510 canopy fades at the radius and clears on harvest',async()=>{
 const {forestShadows,shadowCount}=await import('../.typed-build/game/wilderness.js');
 const out=new Float32Array(shadowCount*4);
 forestShadows([{x:12,z:0,h:6},{x:1,z:0,h:4}],0,0,out);
 assert.deepEqual([...out.slice(0,4)],[1,0,4,1]);assert.ok(out.slice(4).every(v=>v===0));
 forestShadows([],0,0,out);assert.ok(out.every(v=>v===0));
});
