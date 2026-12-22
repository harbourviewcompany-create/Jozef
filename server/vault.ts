import {root,digest} from './history.js';
import {closeSync,fsyncSync,linkSync,lstatSync,mkdirSync,mkdtempSync,openSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {isDeepStrictEqual} from 'node:util';
import {backup,recover,verifiedRecord} from './world.js';

const marker='.valley-world';
const namePattern=/^[0-9]{16}-[0-9]{16}-[0-9]{16}-[0-9]{16}\.valley$/;
function flush(folder:string){
 const handle=openSync(folder,'r');
 try{fsyncSync(handle);}finally{closeSync(handle);}
}
function target(database:string,folder:string,id:string){
 if(!id||readFileSync(database+'.id','utf8')!==id)throw Error('Unexpected source identity');
 const dest=lstatSync(folder);
 if(!dest.isDirectory()||dest.dev===statSync(database).dev)throw Error('Require a separate mounted filesystem');
 return dest.dev;
}
export function enroll(database:string,folder:string,id:string){
 target(database,folder,id);
 if(readdirSync(folder).length)throw Error('Use an empty private directory');
 writeFileSync(join(folder,marker),id,{mode:0o600,flag:'wx',flush:true});
 flush(folder);
}

// A successful read alone does not prove the archive can be installed.
export function drill(source:string,id:string){
 const dir=mkdtempSync(join(tmpdir(),'valley-drill-'));
 try{
  const db=join(dir,'restore.sqlite'),copy=join(dir,'export.valley');
  recover(source,db,id);
  backup(db,copy);
  const expected=verifiedRecord(source,id),actual=verifiedRecord(copy,id);
  if(!isDeepStrictEqual(expected,actual))throw Error('Recovery changed world contents');
  return {p1:actual.p1.sequence,p2:actual.p2.sequence,clock:actual.raw.clock,farmAt:actual.farmAt??0};
 }finally{rmSync(dir,{recursive:true,force:true});}
}

function filename(progress:ReturnType<typeof drill>){
 return [progress.p1,progress.p2,progress.clock,progress.farmAt].map(n=>String(n).padStart(16,'0')).join('-')+'.valley';
}

// One process per run, separate from the request loop. The lock is intentionally
// left in place after a crash, so another writer cannot silently take over.
export function replicate(database:string,folder:string,id:string){
 const device=target(database,folder,id);
 function check(){
  const pin=join(folder,marker);
  if(lstatSync(folder).dev!==device||!lstatSync(pin).isFile()||readFileSync(pin,'utf8')!==id)
   throw Error('Wrong backup destination');
 }
 check();
 const lock=join(folder,'.writing'),pending=join(folder,randomUUID()+'.pending');
 mkdirSync(lock,{mode:0o700});
 try{
  check();
  const files=readdirSync(folder).filter(name=>namePattern.test(name)).sort();
  const last=files.at(-1);
  if(backup(database,pending)!==id)throw Error('Source changed');
  const next=drill(pending,id);
  const name=filename(next),final=join(folder,name);
  if(last){
   const previous=join(folder,last);
   const prior=drill(previous,id);
   if(filename(prior)!==last||next.p1<prior.p1||next.p2<prior.p2||next.clock<prior.clock||next.farmAt<prior.farmAt)
    throw Error('Rollback or misnamed checkpoint');
   const baseline=verifiedRecord(previous,id),candidate=verifiedRecord(pending,id);
   const index=prior.p1+prior.p2-next.p1-next.p2+(candidate.events?.length??0);
   const ancestor=index===0?candidate.origin??root(candidate):candidate.events?.[index-1];
   if(!ancestor||(index===0?ancestor:digest(ancestor))!==(baseline.head??root(baseline)))
    throw Error('Divergent backup history');
   if(last===name){
    if(!isDeepStrictEqual(baseline,candidate))
     throw Error('Divergent history at the same checkpoint');
    return {name,...next,created:false};
   }
  }
  check();
  linkSync(pending,final);
  flush(folder);
  for(const old of files.slice(0,Math.max(0,files.length-31)))rmSync(join(folder,old));
  flush(folder);
  return {name,...next,created:true};
 }finally{
  rmSync(pending,{force:true});
  rmSync(lock,{recursive:true,force:true});
 }
}
