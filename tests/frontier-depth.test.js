import test from 'node:test';
import assert from 'node:assert/strict';
import {opaqueBounds,separatesClearDepth,safeOpaquePrefix,SAFE_OPAQUE_DEPTH} from '../.typed-build/game/frontier-depth.js';
const origin={x:0,y:0,z:0};
test('actual uploaded vertex bounds conservatively prove clear-depth separation',()=>{
 const box=opaqueBounds(new Float32Array([-104,-11,-104,104,15,104]));
 assert.ok(separatesClearDepth(box,{x:7.5,y:4,z:0},origin,0,16,0,.2));
 assert.ok(separatesClearDepth(box,{x:7.5,y:4,z:0},origin,0,24,Math.PI,.9));
 assert.ok(separatesClearDepth(opaqueBounds(new Float32Array([-2,-2,-2,2,2,2])),origin,{x:28,y:2,z:28},-Math.PI/2,16,0,.1));
 const w=(1.000834-.2000834/SAFE_OPAQUE_DEPTH+1)/2;
 assert.ok(w<1-.5/65535);
});
test('unsafe depth, precision, oversized translation and non-finite bounds fall back',()=>{
 const near=opaqueBounds(new Float32Array([0,0,0,1,1,1]));
 assert.equal(separatesClearDepth(near,origin,{x:179,y:0,z:0},0,24,0,0),false);
 assert.equal(separatesClearDepth(near,origin,origin,0,8,0,0),false);
 assert.equal(separatesClearDepth(near,origin,origin,0,24,NaN,0),false);
 assert.equal(separatesClearDepth(near,origin,{x:1e7,y:0,z:0},0,24,0,0),false);
 assert.equal(opaqueBounds(new Float32Array([NaN,0,0])),undefined);
 assert.equal(separatesClearDepth(undefined,origin,origin,0,24,0,0),false);
});
test('interleaved data uses actual positions and covers animated bounds',()=>{
 const data=new Float32Array([-1,2,-3,100,100,100,200,200,200,4,-5,6,100,100,100,200,200,200]);
 assert.deepEqual(opaqueBounds(data,9),{minX:-1,minY:-5,minZ:-3,maxX:4,maxY:2,maxZ:6});
});

test('direct GPU weather vertices exactly equal original staged projection',async()=>{
 const {weather,writeRainSegments,writeRainClipVertices,MAX_RAIN_SEGMENTS}=await import('../.typed-build/game/weather.js');
 const raw=new Float64Array(MAX_RAIN_SEGMENTS*4),prior=new Float32Array(raw.length),next=new Float32Array(raw.length);
 for(let seed=1;seed<=128;seed++)for(const tick of [0,1,175,899,900,901,1200,2400,90000]){
  const {rain,wind}=weather(seed,tick),n=writeRainSegments(seed,tick,rain,wind,raw);
  for(let i=0;i<n*4;i+=2){prior[i]=raw[i]/800*2-1;prior[i+1]=1-raw[i+1]/544*2;}
  assert.equal(writeRainClipVertices(seed,tick,rain,wind,next),n);
  assert.deepEqual(next.subarray(0,n*4),prior.subarray(0,n*4));
 }
 assert.throws(()=>writeRainClipVertices(1,0,1,0,new Float32Array(4)),/capacity/);
});

test('extended opaque proof preserves contiguous original order and rejects unsafe gaps',()=>{
 const range=(first,count,x=10,half=2)=>({first,count,center:[x,0,0],half:[half,2,2]});
 const prove=ranges=>safeOpaquePrefix(ranges,origin,24,0,0);
 assert.equal(prove([range(0,384),range(384,6),range(390,384,179),range(774,3,1)]),390);
 assert.equal(prove([range(0,384),range(768,384)]),384);
 assert.equal(prove([range(0,2)]),0);
 assert.equal(prove([range(0,384,0,-1)]),0);
 assert.equal(prove([range(0,384,NaN)]),0);
 assert.equal(safeOpaquePrefix([range(0,384)],origin,8,0,0),0);
 assert.equal(prove([range(0,384),range(384,6)]),390);
});
