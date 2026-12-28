// Test-only boundary observations. Never sample while a measured RAF block
// is running. No command lines, environment variables, or process memory.
const fs=require('node:fs');
const read=p=>{try{return fs.readFileSync(p,'utf8');}catch{return null;}};
const list=p=>{try{return fs.readdirSync(p);}catch{return null;}};
const BROWSER=/^(WebKit|WPEWeb|MiniBrowser|chrome|chromium|headless_shell|WebKitNetwork|WebKitGPU)/i;
function stat(raw){
 if(typeof raw!=='string')return null;
 const start=raw.indexOf('('),end=raw.lastIndexOf(')');
 if(start<0||end<=start)return null;
 const pid=Number(raw.slice(0,start).trim()),name=raw.slice(start+1,end);
 const fields=raw.slice(end+1).trim().split(/\s+/);
 const startTicks=Number(fields[19]),userTicks=Number(fields[11]),systemTicks=Number(fields[12]);
 if(![pid,startTicks,userTicks,systemTicks].every(n=>Number.isSafeInteger(n)&&n>=0))return null;
 return {pid,name,startTicks,userTicks,systemTicks};
}
function sched(raw){
 if(typeof raw!=='string')return null;
 const a=raw.trim().split(/\s+/).map(Number);
 if(a.length!==3||!a.every(n=>Number.isSafeInteger(n)&&n>=0))return null;
 return {cpuNs:a[0],runnableWaitNs:a[1],slices:a[2]};
}
function ids(raw){return raw?.filter(x=>/^\d+$/.test(x)).sort((a,b)=>Number(a)-Number(b))??null;}
function browserSchedulerSnapshot(io={read,list}){
 const scanned=ids(io.list('/proc'));
 if(!scanned)return {available:false,processes:[],truncated:false};
 const processes=[];
 let truncated=scanned.length>1024;
 for(const pid of scanned.slice(0,1024)){
  const p=stat(io.read('/proc/'+pid+'/stat'));
  if(!p||!BROWSER.test(p.name))continue;
  if(processes.length===64){truncated=true;break;}
  const tids=ids(io.list('/proc/'+pid+'/task')),threads=[];
  if(tids&&tids.length>128)truncated=true;
  for(const tid of tids?.slice(0,128)??[]){
   const base='/proc/'+pid+'/task/'+tid;
   const t=stat(io.read(base+'/stat'));
   if(t)threads.push({...t,schedule:sched(io.read(base+'/schedstat'))});
  }
  processes.push({...p,threads,threadCount:tids?.length??null});
 }
 return {available:true,processes,truncated};
}
// Match both ID and start-time, rejecting reuse, incomplete and reset counters.
// Totals cover only surviving observable threads, never imply whole-process CPU.
function schedulerDelta(before,after){
 const threadKey=(p,t)=>[p.pid,p.startTicks,t.pid,t.startTicks].join(':');
 const prior=new Map(before.processes.flatMap(p=>p.threads.map(t=>[threadKey(p,t),t])));
 const result=[];
 for(const p of after.processes){
  const findings=[];
  for(const t of p.threads){
   const old=prior.get(threadKey(p,t));
   if(!old?.schedule||!t.schedule)continue;
   const delta=Object.fromEntries(Object.keys(t.schedule).map(k=>[k,t.schedule[k]-old.schedule[k]]));
   if(Object.values(delta).some(v=>v<0))continue;
   findings.push({name:t.name,...delta});
  }
  result.push({name:p.name,threadCount:p.threadCount,matched:findings.length,
   cpuNs:findings.reduce((a,t)=>a+t.cpuNs,0),runnableWaitNs:findings.reduce((a,t)=>a+t.runnableWaitNs,0),threads:findings});
 }
 return result;
}
module.exports={stat,sched,browserSchedulerSnapshot,schedulerDelta};
