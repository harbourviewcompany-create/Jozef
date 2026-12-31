// Co-op host for Cloudflare: one Durable Object owns the one family world.
import {DurableObject} from 'cloudflare:workers';
import {createHash,createHmac,timingSafeEqual} from 'node:crypto';
import {useStorage as useSql} from './sql.js';
import {useStorage as useFiles,existsSync} from './fs.js';
import {initialize,openAuthority,installArchive} from '../.typed-build/server/world.js';
import {devices,cloudSessionDays} from '../.typed-build/server/devices.js';
import {stream} from '../.typed-build/server/stream.js';
import {exportWorld} from './export.js';
import {isIntent} from '../.typed-build/packages/runtime/cooperation.js';

const world='/world/shared.sqlite',cookieName='__Host-valley',actors=['p1','p2'];
const reply=(status,body,headers={})=>new Response(body,{status,headers:{'Cache-Control':'no-store',
 'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY',
 'Strict-Transport-Security':'max-age=31536000',...headers}});

export class Valley extends DurableObject{
 constructor(ctx,env){
  super(ctx,env);
  this.streams=new Map();this.view=stream();
  this.run(()=>{this.access=devices('/world/devices.sqlite',()=>Date.now(),cloudSessionDays);if(env.SETUP_CODE?.length>=16)this.access.adoptSetupCode(env.SETUP_CODE);if(!existsSync(world+'.id'))initialize(world);});
 }
 // All storage work goes through here: one synchronous transaction.
 run(work){
  useSql(this.ctx.storage);
  return this.ctx.storage.transactionSync(()=>{useFiles(this.ctx.storage);return work();});
 }
 open(){
  this.authority??=this.run(()=>openAuthority(world,undefined,undefined,this.access.remember));
  return this.authority;
 }
 // Invites derive from the setup code, so changing the code issues new ones.
 invite(actor){return createHmac('sha256',this.env.SETUP_CODE).update(actor).digest('hex');}
 // The world only ticks, and only writes, while someone is connected.
 watch(){
  this.timer??=setInterval(()=>{
   if(!this.streams.size)return this.sleep();
   try{const authority=this.open();this.run(()=>authority.pulse());}
   catch(error){this.authority=undefined;console.error('World pulse failed',error.message);}
  },1000);
 }
 sleep(){
  clearInterval(this.timer);clearInterval(this.beat);this.timer=this.beat=undefined;
  // A fresh authority catches crops up on the time nobody was connected.
  this.authority?.close();this.authority=undefined;
 }
 send(exclude){
  for(const [writer,token] of this.streams){
   if(!this.run(()=>this.access.authenticate(token))){this.drop(writer);continue;}
   if(token!==exclude)writer.write(new TextEncoder().encode(exclude?'data: changed\n\n':': alive\n\n')).catch(()=>this.drop(writer));
  }
 }
 drop(writer){
  if(!this.streams.delete(writer))return;
  writer.close().catch(()=>{});
  if(!this.streams.size)this.sleep();
 }
 async fetch(request){
  try{return await this.route(request);}
  catch(error){console.error('Request failed',error.message);this.authority=undefined;return reply(503);}
 }
 // Call inside run(). Returns the status to send when the owner code is not accepted.
 refuse(request,code){
  const client=request.headers.get('cf-connecting-ip')??'unknown';
  if(!this.access.setupAllowed(client))return 429;
  const given=createHash('sha256').update(code).digest(),wanted=createHash('sha256').update(this.env.SETUP_CODE).digest();
  if(!timingSafeEqual(given,wanted)){this.access.setupFailed(client);return 401;}
  this.access.setupSucceeded(client);
 }
 // Replaces the family world with a verified backup. All or nothing: any
 // failure rolls the transaction back and keeps the current world.
 async restore(request){
  const code=request.headers.get('x-setup-code')??'';
  const refused=this.run(()=>this.refuse(request,code));
  if(refused)return reply(refused);
  const body=await request.text();
  if(body.length>32*1024*1024)return reply(413);
  let archive;try{archive=JSON.parse(body);}catch{return reply(400);}
  this.sleep();
  let id;
  try{id=this.run(()=>{
   const sql=this.ctx.storage.sql;
   for(const table of ['world','chronicle','terrain'])sql.exec('DROP TABLE IF EXISTS '+table);
   for(const file of [world,world+'.id'])sql.exec('DELETE FROM files WHERE path=?',file);
   // An intended rollback: forget the newer progress the guard remembers.
   sql.exec('DELETE FROM progress');sql.exec('DELETE FROM lineage');
   return installArchive(world,archive);
  });}catch(error){console.error('Restore refused',error.message);return reply(422);}
  // Open pages reconnect and are told to reload.
  for(const writer of [...this.streams.keys()])this.drop(writer);
  return reply(200,JSON.stringify({world:id}),{'Content-Type':'application/json'});
 }
 async route(request){
  const url=new URL(request.url),path=url.pathname,origin=request.headers.get('origin');
  if(!this.env.SETUP_CODE||this.env.SETUP_CODE.length<16)return reply(503,'Set a SETUP_CODE secret of at least 16 characters.');
  const cookie=request.headers.get('cookie')?.split(/;\s*/).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1);
  const session=token=>({'Set-Cookie':cookieName+'='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+cloudSessionDays*86400+'; Secure'});
  if(path==='/changes'){
   if(request.method!=='GET'||(origin&&origin!==url.origin))return reply(403);
   if(!cookie||!this.run(()=>this.access.authenticate(cookie)))return reply(401);
   if(this.streams.size>=8)return reply(429);
   const {readable,writable}=new TransformStream(),writer=writable.getWriter();
   this.streams.set(writer,cookie);
   writer.write(new TextEncoder().encode(': ready\n\n')).catch(()=>this.drop(writer));
   writer.closed.catch(()=>this.drop(writer));
   request.signal?.addEventListener('abort',()=>this.drop(writer));
   this.watch();this.beat??=setInterval(()=>this.send(),15000);
   return reply(200,readable,{'Content-Type':'text/event-stream'});
  }
  if(request.method!=='POST'||origin!==url.origin||request.headers.get('content-type')!=='application/json')return reply(403);
  if(path==='/restore')return this.restore(request);
  const body=await request.text();
  if(body.length>2048)return reply(413);
  let data;try{data=JSON.parse(body);}catch{return reply(400);}
  if(path==='/setup'){
   const exporting=data?.action==='export-start'||data?.action==='export-page';
   if(!data||typeof data!=='object'||typeof data.code!=='string'||
      (!exporting&&(!actors.includes(data.actor)||!['invite','revoke'].includes(data.action))))return reply(400);
   const result=this.run(()=>{
    const refused=this.refuse(request,data.code);
    if(refused)return {status:refused};
    if(exporting)return exportWorld(this.ctx.storage.sql,data);
    if(data.action==='revoke'){this.access.revokeRecovery(data.actor);return {status:204};}
    return {status:200,invite:url.origin+'/shared#'+this.access.issueInvite(data.actor)};
   });
   if(result.status===204){this.send();return reply(204);}
   return reply(result.status,result.invite?JSON.stringify(result.invite):result.value!==undefined?JSON.stringify(result.value):null,{'Content-Type':'application/json',...(result.status===429?{'Retry-After':'300'}:{})});
  }
  if(path==='/pair'){
   if(typeof data!=='string'||!/^[a-f0-9]{64}$/.test(data))return reply(401);
   const token=this.run(()=>{
    const actor=this.access.recoveryActor(data)??actors.find(a=>this.access.legacyAllowed(a)&&this.invite(a)===data);
    return actor&&this.access.pair(actor,data);
   });
   if(token)this.send();
   return token?reply(204,null,session(token)):reply(401);
  }
  if(path!=='/sync')return reply(404);
  const actor=this.run(()=>this.access.authenticate(cookie??''));
  if(!actor)return reply(401);
  const headers={'Content-Type':'application/json'};
  if(this.run(()=>this.access.renew(cookie)))Object.assign(headers,session(cookie));
  const authority=this.open();
  const {raw,...meta}=this.run(()=>authority.sync(actor,data===null?undefined:data));
  const frame=this.view(raw,actor,request.headers.get('x-valley-view')??undefined);
  if(meta.result==='accepted'&&isIntent(data))this.send(cookie);
  return reply(200,JSON.stringify({...meta,frame}),headers);
 }
}

const setupPage=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Valley setup</title>
<style>body{font:17px system-ui;max-width:32rem;margin:2rem auto;padding:0 1rem}input,button{font:inherit;width:100%;box-sizing:border-box;padding:.7rem;margin:.4rem 0}a{display:block;margin:1rem 0;word-break:break-all}</style>
<h1>Valley setup</h1><input id="code" type="password" placeholder="Setup code" autocomplete="off">
<label for="actor">Player</label><select id="actor"><option value="p1">Player 1</option><option value="p2">Player 2</option></select>
<button id="go">Create fresh one-time invite</button><button id="revoke">Revoke selected player session</button><div id="out" role="status"></div>
<script>
const send=async action=>{
 out.textContent='';
 const r=await fetch('/setup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:code.value,actor:actor.value,action})});
 if(r.status===429){out.textContent='Too many attempts. Try again in five minutes.';return;}
 if(!r.ok){out.textContent='That request was not accepted.';return;}
 if(action==='revoke'){out.textContent='Player session and outstanding invite revoked.';return;}
 const u=await r.json(),a=document.createElement('a');a.href=u;a.textContent=u;out.append('Invite expires in 15 minutes. Pairing replaces the previous session. ',a);
};
go.onclick=()=>send('invite').catch(()=>{out.textContent='Connection failed. Try again.';});
revoke.onclick=()=>{if(confirm('Sign out this player and cancel their outstanding invite?'))send('revoke').catch(()=>{out.textContent='Connection failed. Try again.';});};
</script>`;

export default {
 async fetch(request,env){
  const url=new URL(request.url),path=url.pathname;
  if(path==='/setup'&&request.method==='GET')return reply(200,setupPage,{'Content-Type':'text/html; charset=utf-8'});
  if(path==='/shared')return env.ASSETS.fetch(new Request(new URL('/',url),request));
  if(['/pair','/sync','/changes','/setup','/restore'].includes(path))return env.VALLEY.get(env.VALLEY.idFromName('family')).fetch(request);
  return env.ASSETS.fetch(request);
 }
};
