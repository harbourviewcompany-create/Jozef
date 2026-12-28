// Minimal S3 upload (Signature V4, virtual-hosted style) for off-volume copies.
import {createHash,createHmac} from 'node:crypto';

const sha=data=>createHash('sha256').update(data).digest('hex');
const mac=(key,data)=>createHmac('sha256',key).update(data).digest();

export function signed({endpoint,bucket,region,accessKey,secretKey},method,key,body='',now=new Date()){
 const base=new URL(endpoint),host=bucket+'.'+base.host;
 const path='/'+key.split('/').map(encodeURIComponent).join('/');
 const stamp=now.toISOString().replace(/[-:]|\.\d{3}/g,''),day=stamp.slice(0,8),hash=sha(body);
 const headers='host:'+host+'\nx-amz-content-sha256:'+hash+'\nx-amz-date:'+stamp+'\n';
 const names='host;x-amz-content-sha256;x-amz-date';
 const canonical=[method,path,'',headers,names,hash].join('\n');
 const scope=day+'/'+region+'/s3/aws4_request';
 const toSign=['AWS4-HMAC-SHA256',stamp,scope,sha(canonical)].join('\n');
 const signingKey=['s3','aws4_request'].reduce(mac,mac(mac('AWS4'+secretKey,day),region));
 return {url:base.protocol+'//'+host+path,headers:{'x-amz-content-sha256':hash,'x-amz-date':stamp,
  Authorization:'AWS4-HMAC-SHA256 Credential='+accessKey+'/'+scope+', SignedHeaders='+names+', Signature='+mac(signingKey,toSign).toString('hex')}};
}

async function send(config,method,key,body){
 const request=signed(config,method,key,body);
 const response=await fetch(request.url,{method,headers:request.headers,signal:AbortSignal.timeout(60000),...(body?{body}:{})});
 if(!response.ok)throw Error('Off-site '+method+' failed with '+response.status);
 return Buffer.from(await response.arrayBuffer());
}

// Uploads, then reads back and compares, so a logged success is a real copy.
export async function store(config,key,bytes){
 await send(config,'PUT',key,bytes);
 if(sha(await send(config,'GET',key))!==sha(bytes))throw Error('Off-site copy does not match');
}
