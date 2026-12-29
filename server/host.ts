import {execFile} from 'node:child_process';
import {createPublicKey} from 'node:crypto';
import {lstatSync} from 'node:fs';
import type {StartupAdmission} from './startup-proof.js';
import {fileURLToPath} from 'node:url';
import {isIntent} from '../packages/runtime/cooperation.js';
import {rotate,interval} from './rotation.js';
import {archiver} from './archiver.js';
import {stream} from './stream.js';
import {createServer,type RequestListener,type ServerResponse} from 'node:http';
import {createServer as secureServer} from 'node:https';
import {devices,sessionDays} from './devices.js';
import {readFile} from 'node:fs/promises';
import {mkdirSync} from 'node:fs';
import {readFileSync} from 'node:fs';
import {openAuthority} from './world.js';

let port=Number(process.env['PORT']??8080);
const keys=[process.env['VALLEY_P1'],process.env['VALLEY_P2']];
if(keys[0]===keys[1]||keys.some(k=>!k||!/^[a-f0-9]{64}$/.test(k)))throw Error('Supply two distinct 32-byte hex pairing secrets');
const bind=process.env['VALLEY_BIND']??'127.0.0.1';
const publicOrigin=process.env['VALLEY_ORIGIN'];
const tls=publicOrigin!==undefined;
if(!tls&&bind!=='127.0.0.1')throw Error('Remote connections require HTTPS');
if(tls&&(new URL(publicOrigin).protocol!=='https:'||new URL(publicOrigin).origin!==publicOrigin))throw Error('Specify an exact HTTPS origin');
const cookieName=tls?'__Host-valley':'valley';
function session(res:ServerResponse,token:string){
 res.setHeader('Set-Cookie',cookieName+'='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+(sessionDays*86400)+(tls?'; Secure':''));
}
const directory=process.env['VALLEY_DIR']??'.valley';
mkdirSync(directory,{recursive:true,mode:0o700});
const access=devices(directory+'/devices.sqlite');
// Explicit operator admission for an independently audited exact image only.
// Absent settings retain full validation; partial or stale settings fail closed.
const proofPath=process.env['VALLEY_STARTUP_PROOF'],publicPath=process.env['VALLEY_STARTUP_PUBLIC_KEY'],expectedPin=process.env['VALLEY_STARTUP_PIN'];
let admission:StartupAdmission|undefined;
if(proofPath!==undefined||publicPath!==undefined||expectedPin!==undefined){
 if(!proofPath||!publicPath||!expectedPin)throw Error('Incomplete startup proof configuration');
 for(const path of [proofPath,publicPath]){const info=lstatSync(path);if(!info.isFile()||info.size>8192)throw Error('Invalid startup proof file');}
 admission={proof:JSON.parse(readFileSync(proofPath,'utf8')),publicKey:createPublicKey(readFileSync(publicPath)),expectedPin};
}
const authority=openAuthority(directory+'/shared.sqlite',undefined,undefined,access.remember,admission);
// Advance gravity and crops without a connected player or a polling request.
const pulseTimer=setInterval(()=>{
 try{authority.pulse();}
 catch{console.error('World pulse failed. Verify the shared checkpoint.');}
},500).unref();
const archiveRoot=process.env['VALLEY_BACKUPS']??directory+'/backups';
const snapshot=()=>rotate(directory+'/shared.sqlite',archiveRoot);
snapshot();
// The startup backup above blocks on purpose. Later ones must not stall play.
const archive=archiver(directory+'/shared.sqlite',archiveRoot);
const archiveTimer=setInterval(archive,interval).unref();
// Only an explicitly enrolled independent destination enables this worker.
// Never send pairing credentials, device tokens or the TLS key to the child.
const vault=process.env['VALLEY_VAULT'];
let replicateTimer:ReturnType<typeof setInterval>|undefined;
if(vault){
 const database=directory+'/shared.sqlite',id=readFileSync(database+'.id','utf8');
 let running=false;
 const replicate=()=>{
  if(running)return;
  running=true;
  execFile(process.execPath,[fileURLToPath(new URL('./preserve.js',import.meta.url)),'replicate',database,vault,id],
   {env:{},timeout:15*60*1000},error=>{
    running=false;
    if(error)console.error('Independent backup failed. Check the mounted vault and latest verified checkpoint.');
    else console.log('Independent backup verified.');
   });
 };
 replicate();
 replicateTimer=setInterval(replicate,3600000).unref();
}
const sendView=stream();
const connections=new Map<ServerResponse,string>();
function notify(exclude?:string){
 for(const [stream,token] of connections){
  // Called from a timer and after replies, so nothing here may throw.
  try{
   if(!access.authenticate(token)){stream.end();connections.delete(stream);continue;}
   if(token!==exclude&&!stream.writableNeedDrain)stream.write(exclude?'data: changed\n\n':': alive\n\n');
  }catch{console.error('Live update skipped. Verify the session database.');}
 }
}
const heartbeatTimer=setInterval(()=>notify(),15000).unref();
let draining=false;

const listener:RequestListener=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Referrer-Policy','no-referrer');
 const fail=(status:number)=>{if(res.headersSent){res.end();return;}res.writeHead(status);res.end();};
 try{
  if(draining){res.setHeader('Connection','close');return fail(503);}
  const host=req.headers.host;
  const origin=publicOrigin??'http://127.0.0.1:'+port;
  if(host!==new URL(origin).host)return fail(403);
  const path=req.url??'';
  const cookie=req.headers.cookie?.split(/;\s*/).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1);
  if(path==='/changes'){
   if(req.method!=='GET'||(req.headers.origin&&req.headers.origin!==origin))return fail(403);
   if(!cookie||!access.authenticate(cookie))return fail(401);
   if(connections.size>=8)return fail(429);
   res.writeHead(200,{'Content-Type':'text/event-stream','X-Accel-Buffering':'no'});
   res.write(': ready\n\n');
   connections.set(res,cookie);
   res.on('close',()=>connections.delete(res));
   return;
  }
  if(path==='/sync'||path==='/pair'){
   if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return fail(403);
   let body='';
   for await(const chunk of req){body+=String(chunk);if(body.length>2048)return fail(413);}
   // A slow request body may resume after the shutdown signal; never admit
   // a mutation after the drain barrier. Already committed receipts survive.
   if(draining){res.setHeader('Connection','close');return fail(503);}
   let data:unknown;
   try{data=JSON.parse(body);}catch{return fail(400);}
   if(path==='/pair'){
    const index=typeof data==='string'?keys.indexOf(data):-1;
    if(index<0)return fail(401);
    const token=access.pair(index===0?'p1':'p2',keys[index]??'');
    if(!token)return fail(401);
    session(res,token);
    res.writeHead(204);res.end();return;
   }
   const actor=access.authenticate(cookie??'');
   if(!actor)return fail(401);
   if(cookie&&access.renew(cookie))session(res,cookie);
   const reply=authority.sync(actor,data===null?undefined:data);
   res.setHeader('Content-Type','application/json');
   const {raw,...meta}=reply;
   const cursor=req.headers['x-valley-view'];
   const frame=sendView(raw,actor,typeof cursor==='string'?cursor:undefined);
   res.end(JSON.stringify({...meta,frame}));
   if(reply.result==='accepted'){
    notify(cookie);
    if(isIntent(data)&&(data.action['type']==='light'||data.action['plan']==='feast'))archive();
   }
   return;
  }
  if(req.method!=='GET')return fail(405);
  // Page options such as ?frontier=1 are read by the client, not the host.
  const file=['/','/shared'].includes(path.split('?',1)[0]??'')?'index.html':path.slice(1);
  const pages=new Set(['sw.js','index.html','game/style.css','gpu-certification.html','gpu-certification-build.json']);
  if(!pages.has(file)&&!/^(game|packages)\/[a-zA-Z0-9_\/-]+\.js$/.test(file))return fail(404);
  const bytes=await readFile(new URL('../'+file,import.meta.url));
  res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.json')?'application/json':'text/html; charset=utf-8');
  res.end(bytes);
 }catch{fail(503);}
};
const server=tls?secureServer({minVersion:'TLSv1.2',key:readFileSync(process.env['VALLEY_KEY']??''),cert:readFileSync(process.env['VALLEY_CERT']??'')},listener):createServer(listener);
server.listen(port,bind,()=>{const address=server.address();if(address&&typeof address!=='string')port=address.port;process.send?.(port);console.log('Valley host ready');});

// A normal operator stop should close SSE and finish admitted HTTP responses
// rather than reset every connection. SIGKILL and machine loss still depend on
// the durable journal; this path is deliberately bounded even for slow bodies.
function shutdown(){
 if(draining)return;draining=true;
 clearInterval(pulseTimer);clearInterval(archiveTimer);clearInterval(heartbeatTimer);
 if(replicateTimer)clearInterval(replicateTimer);
 for(const stream of connections.keys())stream.end();
 connections.clear();
 const deadline=setTimeout(()=>server.closeAllConnections(),2000);
 server.close(()=>{
  clearTimeout(deadline);
  let failed=false;
  try{authority.close();}catch{failed=true;console.error('Authority close failed. Verify checkpoint before restart.');}
  try{access.close();}catch{failed=true;console.error('Session close failed. Verify device database before restart.');}
  if(process.connected)process.disconnect();
  process.exitCode=failed?1:0;
 });
 server.closeIdleConnections();
}
process.on('SIGTERM',shutdown);process.on('SIGINT',shutdown);
