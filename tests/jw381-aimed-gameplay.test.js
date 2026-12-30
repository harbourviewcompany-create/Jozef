import test from 'node:test';
import assert from 'node:assert/strict';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {camera} from '../.typed-build/packages/presentation/camera.js';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {voxel} from '../.typed-build/packages/world-kernel/index.js';
import {site} from '../.typed-build/packages/world-kernel/founding.js';
import {aimedTerrain,resolveAim,aimContextCurrent} from '../.typed-build/game/aimed-terrain.js';
import {chapterProgress,firstLightGuide,beaconBearing,gameplayFeedback} from '../.typed-build/game/journey.js';
const view={yaw:0,pitch:.5,width:390,height:664};
const hit=(w,v=view,actor='p1')=>camera(w,w.entities[actor].position,v.yaw,v.pitch,v.width,v.height).cast(v.width/2,v.height/2);
test('crosshair mines real earth, then places on the visible adjacent face with conserved stock',()=>{
 const r=new Runtime(createPhysicalWorld(17));r.start();let w=r.snapshot();
 const initial=w;
 const select=aimedTerrain(w,'p1','mine',view,hit(w));
 assert.equal(select.label,'Mine earth');assert.ok(select.selection);
 const position=resolveAim(w,'p1','mine',view,hit(w),select.selection);assert.ok(position);
 r.dispatch({id:'aim-mine',revision:w.revision,actor:'p1',type:'mine',position});
 w=r.snapshot();assert.equal(voxel(w,position),null);assert.equal(w.players.p1.dirt,1);
 assert.equal(gameplayFeedback(initial,w,'p1'),'+1 earth');
 assert.equal(firstLightGuide(w,'p1'),'Earth 1/2');
 assert.equal(resolveAim(w,'p1','mine',view,hit(w),select.selection),undefined);
 const candidates=[.3,.5,.7,.9,1.1,1.3].map(pitch=>({...view,pitch}));
 const picked=candidates.map(v=>({v,model:aimedTerrain(w,'p1','dirt',v,hit(w,v))})).find(x=>x.model.selection);
 assert.ok(picked);assert.equal(picked.model.label,'Place earth');
 const place=resolveAim(w,'p1','dirt',picked.v,hit(w,picked.v),picked.model.selection);
 assert.ok(place);assert.equal(voxel(w,place),null);
 r.dispatch({id:'aim-build',revision:w.revision,actor:'p1',type:'build',position:place,material:'dirt'});
 assert.equal(r.snapshot().players.p1.dirt,0);assert.equal(voxel(r.snapshot(),place),'dirt');
});
test('aim rejects stale camera, changed target, wrong actor, tool, revision, unreachable and empty stock',()=>{
 const w=createPhysicalWorld(17),h=hit(w),selected=aimedTerrain(w,'p1','mine',view,h).selection;
 assert.ok(selected);
 for(const v of [{...view,yaw:.1},{...view,pitch:.7},{...view,width:391},{...view,height:665}])
  assert.equal(resolveAim(w,'p1','mine',v,hit(w,v),selected),undefined);
 assert.equal(resolveAim(w,'p2','mine',view,hit(w,view,'p2'),selected),undefined);
 assert.equal(resolveAim(w,'p1','dirt',view,h,selected),undefined);
 assert.equal(resolveAim({...w,revision:1},'p1','mine',view,h,selected),undefined);
 assert.equal(resolveAim(w,'p1','mine',view,{...h,position:{...h.position,z:h.position.z+1}},selected),undefined);
 assert.equal(aimedTerrain(w,'p1','mine',{...view,pitch:.1},hit(w,{...view,pitch:.1})).label,'Out of reach');
 assert.equal(aimedTerrain(w,'p1','mine',view,undefined).label,'Aim at terrain');
 assert.equal(aimedTerrain(w,'p1','dirt',view,h).selection,undefined);
});
test('chapter progress, route and reward reflect actual authoritative kiln and light commands',()=>{
 const initial=createPhysicalWorld(17),beacon=site(initial.seed);
 const w={...initial,entities:{...initial.entities,p1:{...initial.entities.p1,position:beacon}},players:{...initial.players,p1:{dirt:2,stone:1}}};
 const r=new Runtime(w);r.start();
 assert.equal(chapterProgress(w),0);assert.equal(firstLightGuide(w,'p1'),'At the beacon');
 r.dispatch({id:'kiln',revision:0,actor:'p1',type:'found'});
 const kiln=r.snapshot();assert.equal(chapterProgress(kiln),1);assert.equal(gameplayFeedback(w,kiln,'p1'),'Kiln built!');
 r.dispatch({id:'light',revision:1,actor:'p1',type:'light'});
 const lit=r.snapshot();assert.equal(chapterProgress(lit),2);assert.equal(gameplayFeedback(kiln,lit,'p1'),'Beacon lit!');
 assert.equal(gameplayFeedback(lit,lit,'p1'),'');
 assert.equal(beaconBearing({x:0,y:0,z:0},{x:-6,y:0,z:0},0),'↑ Beacon · 6 blocks');
 assert.equal(beaconBearing({x:0,y:0,z:0},{x:0,y:0,z:-3},0),'→ Beacon · 3 blocks');
 assert.equal(beaconBearing({x:0,y:0,z:0},{x:-6,y:0,z:0},Math.PI),'↓ Beacon · 6 blocks');
});

test('JW428 selected tap context expires on actor, tool, world revision, camera and viewport changes',()=>{
 const w=createPhysicalWorld(17),selected=aimedTerrain(w,'p1','mine',view,hit(w)).selection;
 assert.ok(selected);assert.equal(aimContextCurrent(w,'p1','mine',view,selected),true);
 for(const v of [{...view,yaw:.1},{...view,pitch:.7},{...view,width:391},{...view,height:665}])assert.equal(aimContextCurrent(w,'p1','mine',v,selected),false);
 assert.equal(aimContextCurrent(w,'p2','mine',view,selected),false);
 assert.equal(aimContextCurrent(w,'p1','dirt',view,selected),false);
 assert.equal(aimContextCurrent({...w,revision:w.revision+1},'p1','mine',view,selected),false);
 const p=w.entities.p1.position,moved={...w,entities:{...w.entities,p1:{...w.entities.p1,position:{...p,x:p.x+1}}}};
 assert.equal(aimContextCurrent(moved,'p1','mine',view,selected),false);
});
