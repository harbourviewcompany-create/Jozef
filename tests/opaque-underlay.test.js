import test from 'node:test';
import assert from 'node:assert/strict';
import {opaqueUnderlayRows} from '../.typed-build/game/opaque-underlay.js';
test('only opaque nearest-neighbour suffix can omit prior composition at any tested aspect',()=>{
 for(const logical of [1,2,3,11,199,390,664,844,960])for(const raster of [1,2,7,117,200,250,300,400])for(let start=0;start<=raster;start++){
  const rows=opaqueUnderlayRows(start,raster,logical);
  assert.ok(rows>=0&&rows<=logical);
  if(start!==0)assert.ok(rows>=Math.min(logical,Math.ceil(start/raster*logical)));
  for(let i=rows;i<logical;i++)assert.ok(Math.floor((i+.5)*raster/logical)>=start);
  if(start===0)assert.equal(rows,0);
  if(start===raster)assert.equal(rows,logical);
 }
});
test('unproven/invalid coverage keeps complete underlay',()=>{
 for(const [start,raster] of [[-1,300],[301,300],[NaN,300],[1.5,300],[0,0],[0,Infinity]])assert.equal(opaqueUnderlayRows(start,raster,664),664);
});
