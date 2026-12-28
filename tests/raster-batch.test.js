import test from 'node:test';
import assert from 'node:assert/strict';
import {camera,RaySampleCache} from '../.typed-build/packages/presentation/camera.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {writeEdit} from '../.typed-build/packages/world-kernel/spatial.js';

// Same original per-pixel ray, exact full Math.hypot cutoff, fog arithmetic,
// stale RGB for transparent pixels and Float32 depth storage as prior explore.
function scalar(lens,width,height,columns,rows,pixels,depths){
 const out={position:{x:0,y:0,z:0},adjacent:{x:0,y:0,z:0},depth:0,shade:0,color:0};
 let firstOpaqueRow=0;
 for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
  const hit=lens.cast((i+.5)*width/columns,(j+.5)*height/rows,out),index=j*columns+i,k=index*4;
  depths[index]=hit?.depth??Infinity;
  if(!hit){pixels[k+3]=0;firstOpaqueRow=j+1;continue;}
  const fog=Math.min(.85,(hit.depth/13)**2),light=hit.shade*(1-fog);
  pixels[k]=(hit.color>>16)*light+166*fog;pixels[k+1]=((hit.color>>8)&255)*light+192*fog;pixels[k+2]=(hit.color&255)*light+175*fog;pixels[k+3]=255;
 }
 return firstOpaqueRow;
}
test('batched first-person raster matches scalar RGBA and Float32 depths for terrain edits, camera angles and extremes',()=>{
 for(const seed of [1,17,77]){
  const w=createPhysicalWorld(seed),p=w.entities.p1.position;
  const edited={...w,chunks:writeEdit(w.chunks,{x:p.x-2,y:p.y,z:p.z},'stone')};
  for(const [world,eye,yaw,pitch,width,height,columns,rows] of [
   [w,p,0,.1,390,664,88,150],
   [w,p,1.9,-.45,390,664,88,150],
   [w,p,Math.PI,.65,844,390,150,69],
   [w,p,4.4,.28,844,390,150,69],
   [edited,p,.21,.33,391,665,89,151],
   [edited,{...p,x:100000},0,.1,800,544,99,67],
   [w,{...p,x:-100000},Math.PI,-.25,800,544,99,67],
   [w,{...p,x:p.x+.25,z:p.z+.5},2.1,-.6,300,200,150,100]
  ]){
   const a=new Uint8ClampedArray(columns*rows*4).fill(91),b=a.slice(),d=new Float32Array(columns*rows),e=new Float32Array(columns*rows);
   const old=camera(world,eye,yaw,pitch,width,height),next=camera(world,eye,yaw,pitch,width,height);
   const expected=scalar(old,width,height,columns,rows,a,d),actual=next.rasterize(columns,rows,b,e);
   assert.equal(actual,expected);assert.deepEqual(b,a);assert.deepEqual(e,d);
   for(const [x,y] of [[0,0],[width*.5,height*.5],[width-1,height-1]])assert.deepEqual(next.cast(x,y),old.cast(x,y));
  }
 }
});
test('batched raster rejects stale generation and invalid buffers before modifying destination',()=>{
 const w=createPhysicalWorld(17),p=w.entities.p1.position,owner=new RaySampleCache(),lens=camera(w,p,0,.1,390,664,owner);
 const pixels=new Uint8ClampedArray(4).fill(93),depths=new Float32Array(1).fill(7);
 assert.throws(()=>lens.rasterize(2,1,pixels,depths),/Invalid raster buffers/);
 assert.throws(()=>lens.rasterize(401,1,new Uint8ClampedArray(401*4),new Float32Array(401)),/Invalid raster buffers/);
 camera(w,p,.2,.1,390,664,owner);
 assert.throws(()=>lens.rasterize(1,1,pixels,depths),/Stale raster lens/);
 assert.deepEqual([...pixels],[93,93,93,93]);assert.deepEqual([...depths],[7]);owner.dispose();
});
