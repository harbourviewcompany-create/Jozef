import {test} from 'node:test';
import assert from 'node:assert/strict';
import {post} from '../.typed-build/game/shared-transport.js';

class Request{
 static last;
 constructor(){Request.last=this;this.headers={};this.aborts=0;this.status=200;this.responseURL='http://127.0.0.1:8888/sync';this.responseText='{"ok":true}';}
 open(method,path){this.method=method;this.path=path;}
 setRequestHeader(name,value){this.headers[name]=value;}
 send(body){this.body=body;}
 abort(){this.aborts++;this.onabort?.();}
}
globalThis.XMLHttpRequest=Request;
globalThis.location={origin:'http://127.0.0.1:8888'};

test('shared RPC preserves exact JSON, cursor, same-origin endpoint and timeout',async()=>{
 const response=post('/sync',{sequence:2},'cursor');
 const request=Request.last;
 assert.equal(request.method,'POST');assert.equal(request.path,'/sync');
 assert.equal(request.timeout,4000);
 assert.deepEqual(request.headers,{'Content-Type':'application/json','X-Valley-View':'cursor'});
 assert.equal(request.body,'{"sequence":2}');
 request.onload();
 assert.equal(await response,'{"ok":true}');
 assert.equal(request.onload,null);assert.equal(request.onerror,null);
});

test('shared RPC settles network failure, timeout and abort once without stale callbacks',async()=>{
 for(const event of ['onerror','ontimeout','onabort']){
  const controller=new AbortController();
  const result=post('/sync',null,'',controller),request=Request.last;
  const late=request.onload;
  request[event]();
  await assert.rejects(result,/Connection interrupted/);
  late();
  controller.abort();assert.equal(request.aborts,0);
 }
 const controller=new AbortController(),result=post('/sync',null,'',controller),request=Request.last;
 controller.abort();await assert.rejects(result,/Connection interrupted/);
 assert.equal(request.aborts,1);
 await assert.rejects(post('/sync',null,'',controller),/Connection interrupted/);
 assert.equal(Request.last,request);
});

test('shared RPC distinguishes expired pairing, rejects non-success or unexpected final URL',async()=>{
 for(const [status,url,error] of [[401,'http://127.0.0.1:8888/sync',/Pair this device/],[503,'http://127.0.0.1:8888/sync',/Connection interrupted/],[200,'http://127.0.0.1:8888/other',/Connection interrupted/]]){
  const result=post('/sync',null),request=Request.last;
  request.status=status;request.responseURL=url;request.onload();
  await assert.rejects(result,error);
 }
 const result=post('/pair','secret'),request=Request.last;
 request.status=204;request.responseURL='http://127.0.0.1:8888/pair';request.responseText='';request.onload();
 assert.equal(await result,'');
});

test('native abort and response getter exceptions stay on the RPC rejection channel',async()=>{
 const controller=new AbortController(),pending=post('/sync',null,'',controller);
 Request.last.abort=()=>{throw new DOMException('native cancellation','InvalidStateError');};
 controller.abort();await assert.rejects(pending,/Connection interrupted/);
 const reply=post('/sync',null);Object.defineProperty(Request.last,'responseText',{get(){throw new DOMException('invalid response','InvalidStateError');}});
 Request.last.onload();await assert.rejects(reply,/Connection interrupted/);
});
