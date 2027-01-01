import test from 'node:test';
import assert from 'node:assert/strict';
import {adventureTerrain} from '../.typed-build/game/adventure-profile.js';
test('JW434 natural surface preview is opt-in solo Adventure only and retains compatibility overrides',()=>{
 assert.equal(adventureTerrain('?play=valley&terrain=surface',false),'surface');
 for(const q of ['', '?play=valley','?terrain=surface','?play=valley&terrain=surface&frontier=0','?play=valley&terrain=voxel','?play=valley&terrain=unknown'])assert.equal(adventureTerrain(q,false),'voxel');
 assert.equal(adventureTerrain('?play=valley&terrain=surface',true),'voxel');
});

import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {apply,voxel} from '../.typed-build/packages/world-kernel/index.js';
import {FrontierRegions} from '../.typed-build/game/frontier-regions.js';
import {RenderingResources} from '../.typed-build/game/render-resources.js';
import {resolveFrontierCamera} from '../.typed-build/game/frontier-camera.js';
import {frontierSurfaceRay} from '../.typed-build/game/frontier-surface-ray.js';
import {aimedTerrain,resolveAim} from '../.typed-build/game/aimed-terrain.js';

test('JW434 initial Adventure camera selects visible faceted terrain and admits a canonical mine and replacement',()=>{
 let w=createPhysicalWorld(17);
 const p=w.entities.p1.position,c={x:Math.floor(p.x/8)*8,y:p.y,z:Math.floor(p.z/8)*8};
 const owner=new RenderingResources(),regions=new FrontierRegions(owner,undefined,undefined,'surface');
 const view={yaw:0,pitch:.1,width:390,height:844};
 const eye=resolveFrontierCamera(w,p,.35,new Float32Array(),0,'explore').eye;
 const ray=(x,y)=>frontierSurfaceRay(.35,.4,view.width,view.height,x*view.width,y*view.height);
 const lens=()=>{
  regions.withPackedMesh(w,c,24,()=>{});
  const picker=regions.surfacePicker(w,c,24);assert.ok(picker);
  return (x,y)=>{const h=picker(eye,ray(x,y));return h&&{position:h.solid,adjacent:{x:h.solid.x+h.outward.x,y:h.solid.y+h.outward.y,z:h.solid.z+h.outward.z}};};
 };
 try{
  let pick=lens();const hit=pick(.42,.57);
  const selection=aimedTerrain(w,'p1','mine',view,hit).selection;assert.ok(selection);
  const pos=resolveAim(w,'p1','mine',view,hit,selection);assert.ok(pos);
  const material=voxel(w,pos);assert.equal(material,'dirt');
  w=apply(w,{actor:'p1',id:'surface-mine',revision:w.revision,type:'mine',position:pos});
  assert.equal(w.players.p1.dirt,1);assert.equal(voxel(w,pos),null);
  assert.equal(resolveAim(w,'p1','mine',view,hit,selection),undefined);
  pick=lens();let build;
  for(let y=.45;y<=.8&&!build;y+=.025)for(let x=.25;x<=.75&&!build;x+=.025){
   const hit=pick(x,y),selected=aimedTerrain(w,'p1','dirt',view,hit).selection;
   if(selected)build=resolveAim(w,'p1','dirt',view,hit,selected);
  }
  assert.ok(build,'a rendered reachable placement must be available after mining');
  w=apply(w,{actor:'p1',id:'surface-build',revision:w.revision,type:'build',material:'dirt',position:build});
  assert.equal(w.players.p1.dirt,0);assert.equal(voxel(w,build),'dirt');
 }finally{regions.dispose();}
 assert.equal(owner.report().bytes,0);
});
