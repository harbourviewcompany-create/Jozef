import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {openAuthority} from './world.js';

let port=Number(process.env['PORT']??8080);
const keys=[process.env['VALLEY_P1'],process.env['VALLEY_P2']];
if(keys[0]===keys[1]||keys.some(k=>!k||!/^[a-f0-9]{64}$/.test(k)))throw Error('Supply two distinct 32-byte hex pairing secrets');
const sessions=keys.map(k=>createHash('sha256').update('valley-v1:'+k).digest('hex'));
const directory=process.env['VALLEY_DIR']??'.valley';
mkdirSync(directory,{recursive:true,mode:0o700});
const authority=openAuthority(directory+'/shared.sqlite');
const server=createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Referrer-Policy','no-referrer');
 const fail=(status:number)=>{res.writeHead(status);res.end();};
 try{
  const host=req.headers.host;
  if(host!=='127.0.0.1:'+port)return fail(403);
  const path=req.url??'';
  if(path==='/sync'||path==='/pair'){
   if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return fail(403);
   let body='';
   for await(const chunk of req){body+=String(chunk);if(body.length>2048)return fail(413);}
   let data:unknown;
   try{data=JSON.parse(body);}catch{return fail(400);}
   if(path==='/pair'){
    const index=typeof data==='string'?keys.indexOf(data):-1;
    if(index<0)return fail(401);
    res.setHeader('Set-Cookie','valley='+sessions[index]+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000');
    res.writeHead(204);res.end();return;
   }
   const cookie=req.headers.cookie?.split(/;\s*/).find(x=>x.startsWith('valley='))?.slice(7);
   const index=sessions.indexOf(cookie??'');
   if(index<0)return fail(401);
   const reply=authority.sync(index===0?'p1':'p2',data===null?undefined:data);
   res.setHeader('Content-Type','application/json');
   res.end(JSON.stringify(reply));return;
  }
  if(req.method!=='GET')return fail(405);
  const file=path==='/'||path==='/shared'?'index.html':path.slice(1);
  if(file!=='index.html'&&file!=='game/style.css'&&!/^(game|packages)\/[a-zA-Z0-9_\/-]+\.js$/.test(file))return fail(404);
  const bytes=await readFile(new URL('../'+file,import.meta.url));
  res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8');
  res.end(bytes);
 }catch{fail(503);}
});
server.listen(port,'127.0.0.1',()=>{const address=server.address();if(address&&typeof address!=='string')port=address.port;process.send?.(port);console.log('Valley host ready');});
