import test from 'node:test';
import assert from 'node:assert/strict';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {event,replay} from '../.typed-build/packages/runtime/replay.js';
import {restore} from '../.typed-build/packages/runtime/snapshot.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';

test('First Light consumes real materials, protects the beacon and unlocks return for both players',()=>{
 const runtime=new Runtime(createPhysicalWorld(17)),base=runtime.save(),events=[];
 runtime.start();
 const act=(type,data={},actor='p1')=>{
  const revision=runtime.snapshot().revision;
  const command={type,id:'action'+revision,actor,revision,...data};
  runtime.dispatch(command);
  events.push(event(0,command));
  assert.equal(runtime.dispatch(command),revision+1);
 };
 assert.throws(()=>act('home'));
 assert.throws(()=>act('light'));
 for(const y of [0,-1,-3])act('mine',{position:{x:1,y,z:0}});
 for(let i=0;i<4;i++)act('move',{dx:-1,dz:0});
 act('found');act('light');
 assert.deepEqual(runtime.snapshot().players.p1,{dirt:0,stone:0});
 assert.throws(()=>act('mine',{position:{x:-6,y:0,z:0}}));
 act('home',{},'p2');
 assert.equal(runtime.snapshot().entities.p2.position.x,-6);
 assert.equal(replay(base,events),runtime.save());
 const world=restore(runtime.save());
 assert.equal(world.beacon.stage,'lit');
 world.beacon.at=100;
 assert.throws(()=>restore(JSON.stringify(world)));
});

test('two players share credit, cost and progress across backup restoration',async t=>{
 const {initialize,openAuthority,backup,recover}=await import('../.typed-build/server/world.js');
 const {mkdtempSync,rmSync}=await import('node:fs');
 const {tmpdir}=await import('node:os');
 const {join}=await import('node:path');
 const folder=mkdtempSync(join(tmpdir(),'first-light-'));
 t.after(()=>rmSync(folder,{recursive:true,force:true}));
 const file=join(folder,'shared.sqlite'),world=initialize(file);
 let host=openAuthority(file),rev=0;
 const sequence={p1:0,p2:0};
 function play(actor,action){
  const reply=host.sync(actor,{version:2,expectedActor:actor,world,revision:rev++,sequence:++sequence[actor],action});
  assert.equal(reply.result,'accepted');
 }
 const left={type:'move',dx:-1,dz:0};
 for(const y of [0,-1])play('p1',{type:'mine',position:{x:1,y,z:0}});
 play('p2',{type:'mine',position:{x:2,y:-3,z:0}});
 for(let i=0;i<4;i++)play('p1',left);
 play('p1',{type:'found'});
 play('p1',left);play('p1',left);
 backup(file,file+'.valley');host.close();
 recover(file+'.valley',file+'.new',world);
 host=openAuthority(file+'.new');
 for(let i=0;i<6;i++)play('p2',left);
 play('p2',{type:'light'});
 const w=JSON.parse(host.sync('p1').raw);
 assert.equal(w.beacon.founder,'p1');
 assert.equal(w.beacon.keeper,'p2');
 assert.equal(w.players.p1.dirt+w.players.p2.stone,0);
 host.close();
});
