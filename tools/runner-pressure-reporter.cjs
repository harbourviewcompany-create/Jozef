// Measurements at test boundaries only: no in-frame polling, no attempt
// substitution, no performance gate changes. Linux counters may be unavailable
// on sandboxed runners; record null rather than infer contention.
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
function read(name){try{return fs.readFileSync(name,'utf8');}catch{return null;}}
function snapshot(){
 const aggregate=read('/proc/stat')?.match(/^cpu\s+(.+)$/m)?.[1]?.trim().split(/\s+/).map(Number)??null;
 const cgroup=read('/sys/fs/cgroup/cpu.stat'),pressure=read('/proc/pressure/cpu');
 return {unixMs:Date.now(),monotonicMs:Number(process.hrtime.bigint()/1000000n),
  cpuTicks:aggregate,load:os.loadavg(),parallelism:os.availableParallelism(),
  totalMemory:os.totalmem(),freeMemory:os.freemem(),cpuPressure:pressure??null,cgroupCpu:cgroup??null};
}
module.exports=class RunnerPressureReporter{
 constructor(){this.active=new Map();this.results=[];}
 onTestBegin(test){
  if(/acceptance budgets|unchanged frame and simulation gates|interval attribution|enforces selected gate|JW384 ordinary touch preview|JW400 real joystick|JW346 trusted joystick/.test(test.title))this.active.set(test.id,snapshot());
 }
 onTestEnd(test,result){
  const before=this.active.get(test.id);if(!before)return;
  this.active.delete(test.id);
  this.results.push({test:test.titlePath(),retry:result.retry,status:result.status,durationMs:result.duration,before,after:snapshot()});
 }
 onEnd(){
  const dir=path.resolve('test-results');fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'runner-pressure.json'),JSON.stringify({limitations:['Test-boundary aggregate host counters; neither process-isolated GPU/compositor timing nor physical-device evidence.','Unavailable counters are null; correlation does not prove causality.'],results:this.results},null,2));
 }
};
