// Run on a trusted operator computer. Never print or store the setup code.
import {writeFileSync,linkSync,rmSync,existsSync,openSync,fsyncSync,closeSync} from 'node:fs';
import {dirname} from 'node:path';
import {randomUUID} from 'node:crypto';
import {verifiedRecord} from '../.typed-build/server/world.js';
import {collectCloudExport,httpsExportTransport} from '../.typed-build/server/cloud-backup.js';
const [address,dest]=process.argv.slice(2);
const code=process.env.VALLEY_SETUP_CODE;
if(!address||!dest||!code||existsSync(dest))throw Error('Supply HTTPS origin, new output path and VALLEY_SETUP_CODE');
const {archive}=await collectCloudExport(httpsExportTransport(address,code));
const {id,body,checksum}=archive,pending=dest+'.'+randomUUID()+'.pending';
let owned=false;
try{
 const file=openSync(pending,'wx',0o600);owned=true;
 try{writeFileSync(file,JSON.stringify({body,checksum}));fsyncSync(file);}finally{closeSync(file);}
 verifiedRecord(pending,id);
 linkSync(pending,dest);
 const fd=openSync(dirname(dest),'r');try{fsyncSync(fd);}finally{closeSync(fd);}
 console.log('Verified portable backup published.');
}finally{if(owned)rmSync(pending,{force:true});}
