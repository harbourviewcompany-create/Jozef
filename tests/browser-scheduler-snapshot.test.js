import test from 'node:test';
import assert from 'node:assert/strict';
import helper from '../tools/browser-scheduler-snapshot.cjs';
const {stat,sched,browserSchedulerSnapshot,schedulerDelta}=helper;
function raw(id,name,start,utime=12,stime=4){const fields=Array(42).fill('0');fields[0]='R';fields[11]=String(utime);fields[12]=String(stime);fields[19]=String(start);return id+' ('+name+') '+fields.join(' ');}
test('scheduler telemetry parses Linux comm with spaces and closes, rejects malformed or negative counters',()=>{
 assert.deepEqual(stat(raw(5,'WebKit GPU ) x',31)),{pid:5,name:'WebKit GPU ) x',startTicks:31,userTicks:12,systemTicks:4});
 assert.equal(stat('invalid'),null);assert.equal(sched('1 -2 3'),null);assert.deepEqual(sched('100 200 3\n'),{cpuNs:100,runnableWaitNs:200,slices:3});
});
test('scheduler telemetry is bounded, tracks only browser process and matching live task identities',()=>{
 const files={'/proc/10/stat':raw(10,'WebKitGPUProces',42),'/proc/10/task/11/stat':raw(11,'llvmpipe-0',43),'/proc/10/task/11/schedstat':'100 250 2','/proc/20/stat':raw(20,'unrelated',8)};
 const io={read:p=>files[p]??null,list:p=>p==='/proc'?['10','20','self']:p==='/proc/10/task'?['11']:null};
 const a=browserSchedulerSnapshot(io);assert.equal(a.processes.length,1);assert.equal(a.processes[0].threads[0].name,'llvmpipe-0');
 files['/proc/10/task/11/schedstat']='400 950 7';let b=browserSchedulerSnapshot(io);
 assert.deepEqual(schedulerDelta(a,b)[0].threads,[{name:'llvmpipe-0',cpuNs:300,runnableWaitNs:700,slices:5}]);
 files['/proc/10/task/11/stat']=raw(11,'llvmpipe-0',44);b=browserSchedulerSnapshot(io);assert.equal(schedulerDelta(a,b)[0].matched,0);
 assert.equal(browserSchedulerSnapshot({list:()=>null,read:()=>null}).available,false);
});
test('thread and process enumeration never exceeds limits or treats missing scheduler counters as zero observations',()=>{
 const io={list:p=>p==='/proc'?Array.from({length:1025},(_,i)=>String(i+1)):Array.from({length:130},(_,i)=>String(i+1)),read:p=>p.endsWith('/stat')?raw(Number(p.split('/').at(-2)),'WebKit',70):null};
 const a=browserSchedulerSnapshot(io);assert.equal(a.truncated,true);assert.equal(a.processes.length,64);assert.equal(a.processes[0].threads.length,128);assert.equal(a.processes[0].threads[0].schedule,null);assert.equal(schedulerDelta(a,a)[0].matched,0);
});
