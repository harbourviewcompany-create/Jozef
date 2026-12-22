import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {initialize,openAuthority,backup,recover} from '../.typed-build/server/world.js';
import assert from 'node:assert/strict';
for(const count of [0,2000]){
 const dir=mkdtempSync(join(tmpdir(),'valley-scale-'));
 try{
  const original=join(dir,'original'),file=join(dir,'world'),archive=join(dir,'archive');
  const id=initialize(original);
  backup(original,archive);
  const record=JSON.parse(readFileSync(archive,'utf8'));
  const body=JSON.parse(record.body),w=JSON.parse(body.raw);
  for(let x=10;x<count+10;x++)w.chunks[x+',0,0']={0:'stone',1:null};
  body.raw=JSON.stringify(w);record.body=JSON.stringify(body);
  record.checksum=createHash('sha256').update(record.body).digest('hex');
  writeFileSync(archive,JSON.stringify(record));
  recover(archive,file,id);
  const host=openAuthority(file);
  try{
   const start=performance.now();
   let reply;
   for(let i=0;i<50;i++){
    reply=host.sync('p1',{version:2,expectedActor:'p1',world:id,sequence:i+1,revision:i,action:{type:'move',dx:i%2?1:-1,dz:0}});
    assert.equal(reply.result,'accepted');
   }
   console.log({count,ms:+(performance.now()-start).toFixed(1),bytes:reply.raw.length});
  }finally{host.close();}
  backup(file,archive+'.after');
  assert.deepEqual(JSON.parse(JSON.parse(JSON.parse(readFileSync(archive+'.after','utf8')).body).raw).chunks,w.chunks);
 }finally{rmSync(dir,{recursive:true,force:true});}
}
