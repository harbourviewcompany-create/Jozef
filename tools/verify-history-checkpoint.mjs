// Verify a frozen, independently retained SQLite copy, never a live database.
// Each invocation produces a new authenticated cursor without overwriting.
import {createReadStream,existsSync,readFileSync,writeFileSync,linkSync,rmSync,statSync,openSync,fsyncSync,closeSync} from 'node:fs';
import {dirname} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {historyCheckpoint} from '../.typed-build/server/history-checkpoint.js';
import {digest,historyPageSize} from '../.typed-build/server/history.js';
const [path,source,output,prior='-',minimum='0',pages='16']=process.argv.slice(2);
const secret=process.env.JW371_CHECKPOINT_KEY??'';
const hex=/^[a-f0-9]{64}$/;
const limit=Number(pages),min=Number(minimum);
if(!path||!output||!hex.test(source??'')||!hex.test(secret)||!Number.isSafeInteger(limit)||limit<1||limit>64||!Number.isSafeInteger(min)||min<0)
 throw Error('Supply frozen SQLite path, independent SHA256, new output, prior or -, minimum revision, 1–64 pages and JW371_CHECKPOINT_KEY');
if(existsSync(output))throw Error('Checkpoint output exists');
function noJournal(){
 for(const suffix of ['-wal','-journal','-shm'])if(existsSync(path+suffix))throw Error('Source must be an independent frozen SQLite copy');
}
async function fingerprint(){
 noJournal();
 const hash=createHash('sha256');
 for await(const chunk of createReadStream(path))hash.update(chunk);
 noJournal();
 if(hash.digest('hex')!==source)throw Error('Independent source checksum mismatch');
}
await fingerprint();
const db=new DatabaseSync(path,{readOnly:true});
let sealed,revision,complete;
try{
 db.exec('BEGIN');
 const row=db.prepare('SELECT body,checksum FROM world WHERE slot=1').get();
 if(!row||typeof row.body!=='string'||digest(row.body)!==row.checksum)throw Error('Damaged world header');
 const state=JSON.parse(row.body),clock=JSON.parse(state.raw).clock;
 const count=db.prepare('SELECT COUNT(*) AS n FROM chronicle').get().n;
 const target={source,bodyChecksum:row.checksum,progress:state,count,clock};
 if(prior!=='-'&&statSync(prior).size>8192)throw Error('Checkpoint too large');
 const checkpoint=historyCheckpoint(target,Buffer.from(secret,'hex'),prior==='-'?undefined:JSON.parse(readFileSync(prior,'utf8')),min);
 const read=db.prepare('SELECT revision,event FROM chronicle WHERE revision>? ORDER BY revision LIMIT ?');
 for(let n=0;n<limit&&!checkpoint.complete;n++){
  const batch=read.all(checkpoint.revision,historyPageSize);
  for(const entry of batch)if(JSON.parse(entry.event)[1]!==entry.revision)throw Error('History revision key mismatch');
  checkpoint.page(batch.map(e=>e.event));
 }
 complete=checkpoint.complete;revision=checkpoint.revision;
 sealed=complete?checkpoint.finish():checkpoint.seal();
 db.exec('COMMIT');
}finally{db.close();}
await fingerprint();
const temporary=output+'.'+randomUUID()+'.pending';
try{
 writeFileSync(temporary,JSON.stringify(sealed),{flag:'wx',mode:0o600,flush:true});
 linkSync(temporary,output);
 const fd=openSync(dirname(output),'r');
 try{fsyncSync(fd);}finally{closeSync(fd);}
}finally{rmSync(temporary,{force:true});}
console.log(JSON.stringify({revision,complete,scope:'chronicle audit only; not world restoration or runtime acceptance'}));
