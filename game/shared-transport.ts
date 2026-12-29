// Same-origin private host RPC. WebKit can surface a fetch cancellation during
// host shutdown/navigation as a page error even when the JS rejection is
// caught. Keep transport failures on the ordinary error/timeout/abort channel;
// the durable outbox, cursor validation and retry policy remain in join().
type Endpoint='/pair'|'/sync';

export function post(path:Endpoint,data:unknown,cursor='',controller=new AbortController()):Promise<string>{
 const signal=controller.signal;
 return new Promise((resolve,reject)=>{
  if(signal.aborted){reject(Error('Connection interrupted'));return;}
  const request=new XMLHttpRequest();
  let settled=false;
  const finish=(error?:Error,body='')=>{
   if(settled)return;
   settled=true;
   signal.removeEventListener('abort',abort);
   request.onload=request.onerror=request.ontimeout=request.onabort=null;
   if(error)reject(error);else resolve(body);
  };
  const interrupted=()=>finish(Error('Connection interrupted'));
  const abort=()=>{
   // Settle before abort: some engines dispatch the abort event synchronously.
   interrupted();
   try{request.abort();}catch{/* already settled; native cancellation may throw */}
  };
  request.onload=()=>{
   try{
    if(request.responseURL!==new URL(path,location.origin).href){interrupted();return;}
    if(request.status===401){finish(Error('Pair this device with a private link'));return;}
    if(request.status<200||request.status>=300){interrupted();return;}
    finish(undefined,request.responseText);
   }catch{interrupted();}
  };
  request.onerror=request.ontimeout=request.onabort=interrupted;
  signal.addEventListener('abort',abort,{once:true});
  try{
   request.open('POST',path);
   request.timeout=4000;
   request.setRequestHeader('Content-Type','application/json');
   request.setRequestHeader('X-Valley-View',cursor);
   request.send(JSON.stringify(data));
  }catch{interrupted();}
 });
}
