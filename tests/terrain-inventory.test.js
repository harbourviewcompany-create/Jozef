import test from 'node:test';
import assert from 'node:assert/strict';
import {canEquip,nextTerrainTool,terrainToolView,hotbarSlots} from '../.typed-build/game/terrain-inventory.js';
test('quick cycle never equips an absent material and keeps explicit selection on depletion',()=>{
 const empty={dirt:0,stone:0},earth={dirt:1,stone:0},stone={dirt:0,stone:2},both={dirt:1,stone:2};
 assert.equal(nextTerrainTool('mine',empty),'mine');
 assert.equal(nextTerrainTool('mine',earth),'dirt');
 assert.equal(nextTerrainTool('mine',stone),'stone');
 assert.equal(nextTerrainTool('mine',both),'dirt');
 assert.equal(nextTerrainTool('dirt',both),'stone');
 assert.equal(nextTerrainTool('stone',both),'mine');
 assert.equal(canEquip('dirt',stone),false);
 const m=terrainToolView('dirt',empty);
 assert.equal(m.slots.find(x=>x.id==='dirt').selected,true);
 assert.equal(m.slots.find(x=>x.id==='dirt').available,false);
 assert.match(m.note,/depleted/);
 assert.equal(m.label,'Build earth');
 assert.deepEqual(terrainToolView('stone',stone).slots.map(x=>[x.id,x.available,x.selected]),[['mine',true,false],['dirt',false,false],['stone',true,true]]);
 assert.deepEqual(stone,{dirt:0,stone:2});
});

test('JW442-B direct hotbar projects live counts, selection and depletion without changing inventory',()=>{
 const stock=Object.freeze({dirt:7,stone:0});
 assert.deepEqual(hotbarSlots('dirt',stock).map(s=>[s.id,s.short,s.selected,s.available]),[['mine','Mine',false,true],['dirt','Earth 7',true,true],['stone','Stone 0',false,false]]);
 assert.deepEqual(hotbarSlots('dirt',{dirt:0,stone:3}).map(s=>[s.id,s.short,s.selected,s.available]),[['mine','Mine',false,true],['dirt','Earth 0',true,false],['stone','Stone 3',false,true]]);
 assert.deepEqual(stock,{dirt:7,stone:0});
});
