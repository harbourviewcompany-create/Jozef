import test from 'node:test';
import assert from 'node:assert/strict';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {placementSelection,placementCurrent} from '../.typed-build/game/placement-review.js';
test('review target is owned by actor, material, revision and exact origin',()=>{
 const w=createPhysicalWorld(17),p={...w.entities.p1.position,y:w.entities.p1.position.y+2};
 const s=placementSelection(w,'p1',p,'dirt');
 assert.equal(placementCurrent(s,w,'p1','dirt'),true);
 assert.equal(placementCurrent(s,w,'p2','dirt'),false);
 assert.equal(placementCurrent(s,w,'p1','stone'),false);
 assert.equal(placementCurrent(s,{...w,revision:w.revision+1},'p1','dirt'),false);
 const moved={...w,entities:{...w.entities,p1:{...w.entities.p1,position:{...w.entities.p1.position,y:w.entities.p1.position.y-1}}}};
 assert.equal(placementCurrent(s,moved,'p1','dirt'),false);
 p.y+=1;assert.notEqual(s.position.y,p.y);
});
