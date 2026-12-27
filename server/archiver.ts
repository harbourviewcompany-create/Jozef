import {Worker} from 'node:worker_threads';

// Runs rotating backups off the main thread, one at a time. Requests made
// during a backup are combined into one more run afterwards.
export function archiver(database:string,root:string,report:(message:string)=>void=console.error){
 let running=false,again=false;
 function run(){
  if(running){again=true;return;}
  running=true;
  let failed=false;
  const fail=()=>{if(!failed)report('Backup failed. Check storage and verify world identity.');failed=true;};
  const worker=new Worker(new URL('./archive-worker.js',import.meta.url),{workerData:{database,root}});
  worker.on('error',fail);
  worker.on('exit',code=>{
   if(code!==0)fail();
   running=false;
   if(again){again=false;run();}
  });
  worker.unref();
 }
 return run;
}
