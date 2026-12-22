import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {digest,root,validateHistory,append,entries} from '../.typed-build/server/history.js';
const id='fixture-world';
function chain(start,commands,cursors){
 const beginning={id,p1:{sequence:start[0],last:''},p2:{sequence:start[1],last:''}};
 const origin=root(beginning);
 const latest={p1:'',p2:''};
 let head=origin,revision=start[0]+start[1],clock=0;
 const events=commands.map(([actor,seq])=>{
  const event=JSON.stringify([id,++revision,++clock,actor,seq,{type:'move',dx:1,dz:0},head]);
  latest[actor]=digest(JSON.stringify({id:actor+'_'+seq,actor,revision:revision-1,type:'move',dx:1,dz:0}));
  head=digest(event);
  return event;
 });
 return {events,clock,state:{id,origin,head,p1:{sequence:cursors[0],last:latest.p1},p2:{sequence:cursors[1],last:latest.p2}}};
}
test('chronicle accepts a pre-existing world with interleaved actor sequences',()=>{
 const {events,clock,state}=chain([3,2],[['p1',4],['p2',3],['p1',5]],[5,3]);
 assert.deepEqual(validateHistory(state,events,clock),events);
});
test('chronicle refuses duplicate, skipped, and mismatched actor progress despite valid global hashes',()=>{
 for(const [start,actions,cursors] of [
  [[0,0],[['p1',1],['p1',1]],[2,0]],
  [[0,0],[['p1',1],['p1',3],['p2',1]],[2,1]],
  [[1,0],[['p1',1],['p1',3]],[3,0]],
  [[0,0],[['p1',1],['p2',1]],[2,0]],
  [[3,2],[['p1',4],['p2',2]],[4,3]],
 ]){
  const {events,clock,state}=chain(start,actions,cursors);
  assert.throws(()=>validateHistory(state,events,clock),/actor history sequence|History cursor mismatch/);
 }
});
test('chronicle database row keys must agree with serialized revisions',()=>{
 const db=new DatabaseSync(':memory:');
 try{
  const {events}=chain([0,0],[['p1',1]],[1,0]);
  append(db,1,events[0]);
  assert.deepEqual(entries(db),events);
  db.exec('UPDATE chronicle SET revision=99');
  assert.throws(()=>entries(db),/History revision key mismatch/);
 }finally{db.close();}
});
test('an acknowledgement cannot be issued before that player’s previous accepted move',()=>{
 const {events,clock,state}=chain([0,0],[['p2',1],['p1',1],['p1',2]],[2,1]);
 state.p1.last=digest(JSON.stringify({id:'p1_2',actor:'p1',revision:1,type:'move',dx:1,dz:0}));
 assert.throws(()=>validateHistory(state,events,clock),/fingerprint/i);
});
test('a settlement action requires a current revision even when only a peer acted',()=>{
 const {events,clock,state}=chain([0,0],[['p2',1],['p1',1]],[1,1]);
 const last=JSON.parse(events[1]);
 last[5]={type:'settle',plan:'field'};
 events[1]=JSON.stringify(last);
 state.head=digest(events[1]);
 const receipt=revision=>digest(JSON.stringify({id:'p1_1',actor:'p1',revision,...last[5]}));
 state.p1.last=receipt(0);
 assert.throws(()=>validateHistory(state,events,clock),/fingerprint/i);
 state.p1.last=receipt(1);
 assert.deepEqual(validateHistory(state,events,clock),events);
});
