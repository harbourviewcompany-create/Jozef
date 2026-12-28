// Entry point for a hosted co-op server: guards the volume, can create the
// first world once, and copies verified backups off the volume.
import {existsSync,readFileSync,readdirSync,statSync,mkdirSync} from 'node:fs';
import {join,resolve,sep,dirname} from 'node:path';
import {store} from './offsite.mjs';

const env=process.env;
const directory=resolve(env.VALLEY_DIR??'.valley');
const volume=env.RAILWAY_VOLUME_MOUNT_PATH;
// Without a volume every redeploy would silently discard the family world.
if(env.RAILWAY_ENVIRONMENT&&(!volume||!directory.startsWith(resolve(volume)+sep)))
 throw Error('VALLEY_DIR must be inside the attached volume');
env.VALLEY_BACKUPS??=join(dirname(directory),'backups');
process.on('SIGTERM',()=>process.exit(0));

const database=join(directory,'shared.sqlite');
if(!existsSync(database)&&env.VALLEY_INIT==='1'){
 mkdirSync(directory,{recursive:true,mode:0o700});
 const {initialize}=await import('../.typed-build/server/world.js');
 console.log('Created world '+initialize(database));
}
await import('../.typed-build/server/host.js');

const config={endpoint:env.OFFSITE_ENDPOINT,bucket:env.OFFSITE_BUCKET,region:env.OFFSITE_REGION||'auto',
 accessKey:env.OFFSITE_ACCESS_KEY_ID,secretKey:env.OFFSITE_SECRET_ACCESS_KEY};
if(config.endpoint&&config.bucket&&config.accessKey&&config.secretKey){
 const copy=async()=>{
  try{
   const id=readFileSync(database+'.id','utf8').trim(),folder=join(env.VALLEY_BACKUPS,id);
   const newest=readdirSync(folder).filter(n=>/^slot-\d+\.valley$/.test(n))
    .map(n=>join(folder,n)).sort((a,b)=>statSync(b).mtimeMs-statSync(a).mtimeMs)[0];
   const bytes=readFileSync(newest),now=new Date().toISOString();
   // 24 rolling hourly copies plus one per day.
   for(const key of [id+'/hourly/'+now.slice(11,13)+'.valley',id+'/daily/'+now.slice(0,10)+'.valley'])
    await store(config,key,bytes);
   console.log('Off-site backup verified');
  }catch(error){console.error('Off-site backup failed: '+(error instanceof Error?error.message:'unknown error'));}
 };
 setTimeout(copy,30000).unref();
 setInterval(copy,3600000).unref();
}else console.error('Off-site backup is not configured');
