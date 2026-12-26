import test from 'node:test';
import assert from 'node:assert/strict';
import * as art from '../.typed-build/game/art.js';

function brush(){
 return new Proxy({}, {get:()=>()=>{}});
}
test('foliage allocation belongs to one renderer, is reused and terminally disposed',()=>{
 const layers=[];
 const create=()=>{const layer={width:0,height:0,getContext:()=>brush()};layers.push(layer);return layer;};
 const first=art.createArtResources(create),second=art.createArtResources(create);
 assert.equal(first.resourceUsage().bytes,0);
 first.ridge(brush(),0);first.ridge(brush(),10,.3,50);
 assert.equal(layers.length,1);
 second.ridge(brush(),0);
 assert.equal(layers.length,2);
 assert.equal(first.resourceUsage().bytes,128*168*4);
 first.dispose();first.dispose();
 assert.equal(layers[0].width*layers[0].height,0);
 assert.equal(first.resourceUsage().bytes,0);
 assert.equal(second.resourceUsage().bytes,128*168*4);
 assert.throws(()=>first.ridge(brush(),0),/disposed/);
 second.dispose();
 assert.equal(layers[1].width*layers[1].height,0);
});
test('unavailable foliage context releases attempted allocation and permits retry',()=>{
 const layers=[];
 const owner=art.createArtResources(()=>{
  const layer={width:0,height:0,getContext:()=>layers.length===1?null:brush()};
  layers.push(layer);return layer;
 });
 assert.throws(()=>owner.ridge(brush(),0),/unavailable/);
 assert.equal(layers[0].width*layers[0].height,0);
 assert.equal(owner.resourceUsage().bytes,0);
 owner.ridge(brush(),0);
 assert.equal(owner.resourceUsage().bytes,128*168*4);
 owner.dispose();
});
test('failed foliage reconstruction releases its canvas without publishing it',()=>{
 let layer;
 const owner=art.createArtResources(()=>{
  layer={width:0,height:0,getContext:()=>({scale(){throw Error('context interrupted');}})};
  return layer;
 });
 assert.throws(()=>owner.ridge(brush(),0),/context interrupted/);
 assert.equal(layer.width*layer.height,0);
 assert.equal(owner.resourceUsage().bytes,0);
 owner.dispose();
});
test('landscape draws into its caller-owned background without hidden canvas allocation',()=>{
 const previous=globalThis.document;
 let allocations=0;
 globalThis.document={createElement(){allocations++;throw Error('hidden allocation');}};
 const context=new Proxy({}, {get:(_,key)=>key==='createLinearGradient'||key==='createRadialGradient'?()=>({addColorStop(){}}):()=>{}});
 try{
  art.landscapeBase(context,false);art.landscapeBase(context,true);
  assert.equal(allocations,0);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
