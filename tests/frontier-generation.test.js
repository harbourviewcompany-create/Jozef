import test from 'node:test';import assert from 'node:assert/strict';
import {sameFrontierGeneration,adjacentVerticalGeneration,frontierCapacityError} from '../.typed-build/game/frontier-generation.js';
import {createPhysicalWorld,move,stepPhysical} from '../.typed-build/packages/world-kernel/physical.js';
const proof=(y,near=[undefined],wide=[undefined],x=0,seed=17)=>({key:[seed,1,2,x,y,0],near,wide});
test('only exact world, region, and ordered immutable dependency identities match GPU generation',()=>{
 const chunk={},other={},a=proof(0,[chunk,undefined],[chunk,other]);
 assert.ok(sameFrontierGeneration(a,proof(0,[chunk,undefined],[chunk,other])));
 for(const b of [proof(1,[chunk,undefined],[chunk,other]),proof(0,[{},undefined],[chunk,other]),proof(0,[chunk,undefined],[other,chunk]),proof(0,[chunk],[chunk,other]),proof(0,[chunk,undefined],[chunk,other],8),proof(0,[chunk,undefined],[chunk,other],0,18)])assert.equal(sameFrontierGeneration(a,b),false);
});
test('adjacent vertical scope is symmetric, never horizontal, other-world or multi-block',()=>{
 const a=proof(0);
 assert.equal(adjacentVerticalGeneration(a,proof(1)),true);
 assert.equal(adjacentVerticalGeneration(proof(1),a),true);
 for(const b of [proof(0),proof(2),proof(1,[],[],8),proof(1,[],[],0,18),{...a,key:[17,1,1,0,1,0]}])assert.equal(adjacentVerticalGeneration(a,b),false);
});
test('only explicit owner capacity rejection permits optional cache fallback',()=>{
 for(const e of [new Error('Rendering resource budget exceeded: GPU vertex/index buffers'),new Error('GPU aggregate buffer budget exceeded')])assert.equal(frontierCapacityError(e),true);
 for(const e of [new Error('GPU buffer upload failed'),new Error('Frontier GPU unavailable'),new Error('Rendering resource budget exceeded'),null,'GPU aggregate buffer budget exceeded'])assert.equal(frontierCapacityError(e),false);
});
test('reproduce repeated one-block terrain generation changes from actual seed 17 canonical moves',()=>{
 let w=createPhysicalWorld(17);const positions=[w.entities.p1.position];
 for(let i=0;i<120;i++){w=move(w,{type:'move',actor:'p1',id:'step'+i,revision:w.revision,dx:0,dz:i%2?-1:1});for(let j=0;j<6;j++)w=stepPhysical(w);positions.push(w.entities.p1.position);}
 assert.equal(w.revision,120);
 assert.ok(positions.every((p,i)=>p.x===0&&p.y===i%2&&p.z===i%2));
});
