import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('a new setup code signs both players out; the same code does not',async t=>{
 const {devices}=await import('../.typed-build/server/devices.js');
 const dir=mkdtempSync(join(tmpdir(),'jw371-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const auth=devices(join(dir,'d.sqlite'));
 const token=auth.pair('p1','one');
 auth.adoptSetupCode('first');assert.equal(auth.authenticate(token),'p1');
 auth.adoptSetupCode('first');assert.equal(auth.authenticate(token),'p1');
 auth.adoptSetupCode('second');assert.equal(auth.authenticate(token),undefined);
 assert.equal(auth.legacyAllowed('p1'),false);
 auth.close();
});

test('the offline list contains real files and no live endpoints',()=>{
 const sw=readFileSync('.typed-build/sw.js','utf8');
 const files=JSON.parse(sw.match(/const files=(\[.*?\]);/)[1]);
 assert.ok(files.includes('./game/main.js'));
 assert.ok(files.includes('./game/offline.js'));
 for(const id of ['hud-panel-title','hud-invert-x','hud-graphics','journal-progress'])
  assert.ok(readFileSync('.typed-build/index.html','utf8').includes('id="'+id+'"'),id);
 for(const f of files)assert.ok(f==='./'||existsSync(join('.typed-build',f)),f);
 assert.ok(!files.some(f=>/sync|changes|setup|pair/.test(f.split('/')[1]??'')));
});

test('setup code rotation atomically revokes both sessions and invites, preserving progress on failure',async t=>{
 const {devices}=await import('../.typed-build/server/devices.js');
 const {DatabaseSync}=await import('node:sqlite');
 const dir=mkdtempSync(join(tmpdir(),'jw371-rotation-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const path=join(dir,'d.sqlite'),auth=devices(path),external=new DatabaseSync(path);
 try{
  const p1=auth.pair('p1','one'),p2=auth.pair('p2','two');
  const i1=auth.issueInvite('p1'),i2=auth.issueInvite('p2');
  auth.adoptSetupCode('first');auth.remember('world',7,8);
  external.exec("CREATE TRIGGER fail_p2 BEFORE DELETE ON devices WHEN OLD.actor='p2' BEGIN SELECT RAISE(ABORT,'interrupted rotation'); END");
  assert.throws(()=>auth.adoptSetupCode('second'),/interrupted rotation/);
  assert.equal(auth.authenticate(p1),'p1');assert.equal(auth.authenticate(p2),'p2');
  assert.equal(auth.recoveryActor(i1),'p1');assert.equal(auth.recoveryActor(i2),'p2');
  external.exec('DROP TRIGGER fail_p2');
  auth.adoptSetupCode('second');
  for(const [token,invite,actor] of [[p1,i1,'p1'],[p2,i2,'p2']]){
   assert.equal(auth.authenticate(token),undefined);assert.equal(auth.recoveryActor(invite),undefined);assert.equal(auth.legacyAllowed(actor),false);
  }
  assert.deepEqual({...external.prepare('SELECT world,p1,p2 FROM progress').get()},{world:'world',p1:7,p2:8});
 }finally{external.close();auth.close();}
});

test('offline worker serves a coherent cached version and never intercepts live endpoints',async()=>{
 const {runInNewContext}=await import('node:vm');
 const handlers={},requests=[],responses=[];
 const cache={match:async path=>{requests.push(path);return path==='https://valley.test/game/main.js'?new Response('version A'):path==='https://valley.test/'?new Response('<html>version A</html>',{headers:{'Content-Type':'text/html','Content-Length':'999','Content-Encoding':'gzip'}}):undefined;}};
 runInNewContext(readFileSync('.typed-build/sw.js','utf8'),{URL,Response,Request,Headers,self:{location:new URL('https://valley.test/sw.js'),addEventListener:(name,fn)=>handlers[name]=fn},caches:{open:async()=>cache}});
 const request=(path,method='GET',mode='same-origin')=>handlers.fetch({request:{url:new URL(path,'https://valley.test').href,method,mode},respondWith:p=>responses.push(p)});
 for(const path of ['/sync','/changes','/setup','/pair','/backup','https://evil.test/game/main.js'])request(path);
 request('/game/main.js','POST');assert.equal(responses.length,0);
 request('/game/main.js');assert.equal(await (await responses[0]).text(),'version A');
 request('/shared','GET','navigate');request('/index.html?offline=1','GET','navigate');
 for(const response of await Promise.all(responses.slice(1))){
  assert.equal(response.url,'');assert.equal(await response.text(),'<html>version A</html>');
  assert.equal(response.headers.get('content-type'),'text/html');
  assert.equal(response.headers.get('content-length'),null);assert.equal(response.headers.get('content-encoding'),null);
 }
 assert.deepEqual(requests,['https://valley.test/game/main.js','https://valley.test/','https://valley.test/']);
});

test('failed offline installation leaves prior builds intact; activation only retires valley caches',async()=>{
 const {runInNewContext}=await import('node:vm');
 const source=readFileSync('.typed-build/sw.js','utf8');
 const current=source.match(/const name='([^']+)'/)[1];
 const prior='valley-previous',unrelated='other-app';
 const stored=new Set([prior,unrelated]),handlers={},deleted=[],claimed=[];
 let fail=true,precache=[];
 const caches={
  open:async name=>{stored.add(name);return {addAll:async requests=>{
   precache=requests.map(r=>r.url);
   if(fail)throw Error('interrupted precache');
  }};},
  keys:async()=>[...stored],
  delete:async name=>{deleted.push(name);return stored.delete(name);}
 };
 // VM Request accepts relative URLs like a real worker (Node's Request alone does not).
 class WorkerRequest extends Request{
  constructor(path,init){super(new URL(path,'https://valley.test/sw.js'),init);}
 }
 runInNewContext(source,{URL,Response,Request:WorkerRequest,Headers,caches,self:{
  location:new URL('https://valley.test/sw.js'),addEventListener:(name,fn)=>handlers[name]=fn,
  clients:{claim:async()=>{claimed.push(true);}}
 }});
 const dispatch=event=>{let work;handlers[event]({waitUntil:p=>{work=p;}});return work;};
 await assert.rejects(dispatch('install'),/interrupted precache/);
 assert.ok(stored.has(prior));assert.ok(stored.has(unrelated));
 assert.deepEqual(deleted,[]);assert.deepEqual(claimed,[]);
 fail=false;await dispatch('install');
 assert.ok(precache.includes('https://valley.test/game/main.js'));
 assert.ok(precache.includes('https://valley.test/game/offline.js'));
 assert.deepEqual(deleted,[]);assert.deepEqual(claimed,[]);
 await dispatch('activate');
 assert.deepEqual(deleted,[prior]);assert.deepEqual(claimed,[true]);
 assert.deepEqual([...stored].sort(),[current,unrelated].sort());
});
