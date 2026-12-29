// Run from a built checkout, on a trusted operator computer, not a live Worker.
// The code is read from the environment, never printed or included in the file.
import {writeFileSync,linkSync,rmSync,existsSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {portableExport,verifiedRecord} from '../.typed-build/server/world.js';
const [address,dest]=process.argv.slice(2);
const code=process.env.VALLEY_SETUP_CODE;
if(!address||!dest||!code||existsSync(dest))throw Error('Supply HTTPS origin, new output path and VALLEY_SETUP_CODE');
const url=new URL(address);
if(url.protocol!=='https:'||url.origin!==address)throw Error('Supply exact HTTPS origin');
async function call(action,fields={}){
 const response=await fetch(url.origin+'/setup',{method:'POST',headers:{Origin:url.origin,'Content-Type':'application/json'},
  redirect:'error',signal:AbortSignal.timeout(30000),body:JSON.stringify({action,code,...fields})});
 if(!response.ok)throw Error('Export request '+response.status+'; no backup published');
 return response.json();
}
const manifest=await call('export-start');
const pin=manifest.row.checksum;
for(const n of [manifest.terrain,manifest.history])if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid count');
const terrain=[],history=[];
async function collect(kind,expected,out,key,after){
 while(out.length<expected){
  const rows=await call('export-page',{pin,kind,after});
  if(!Array.isArray(rows)||!rows.length||rows.length>expected-out.length)throw Error('Incomplete export');
  for(const row of rows){
   if(typeof row[key]!==typeof after||row[key]<=after)throw Error('Export cursor out of order');
   after=row[key];out.push(row);
  }
 }
}
await collect('terrain',manifest.terrain,terrain,'coord','');
await collect('history',manifest.history,history,'revision',0);
const final=await call('export-start');
if(final.row.checksum!==pin||final.terrain!==manifest.terrain||final.history!==manifest.history)throw Error('World changed; retry when idle');
const {id,body,checksum}=portableExport(manifest.row,terrain,history,manifest.terrain,manifest.history);
const pending=dest+'.'+randomUUID()+'.pending';
try{
 writeFileSync(pending,JSON.stringify({body,checksum}),{flag:'wx',mode:0o600,flush:true});
 verifiedRecord(pending,id);
 linkSync(pending,dest);
 console.log('Verified portable backup published.');
}finally{rmSync(pending,{force:true});}
