import {copyFileSync,existsSync,mkdirSync,readFileSync,readdirSync,renameSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {backup,identify} from './world.js';

export const interval=5*60*1000;
const day=86400000;

function retain(source:string,directory:string,bucket:string,period:string,limit:number){
 const folder=join(directory,bucket);
 mkdirSync(folder,{recursive:true,mode:0o700});
 const target=join(folder,period+'.valley');
 if(existsSync(target))return;
 const tmp=target+'.'+randomUUID()+'.pending';
 try{
  copyFileSync(source,tmp);
  if(!readFileSync(source).equals(readFileSync(tmp)))throw Error('Archive copy mismatch');
  renameSync(tmp,target);
 }finally{rmSync(tmp,{force:true});}
 if(limit===0)return;
 const slots=readdirSync(folder).filter(name=>/^\d{4}-\d{2}(-\d{2})?\.valley$/.test(name)).sort();
 for(const old of slots.slice(0,Math.max(0,slots.length-limit)))rmSync(join(folder,old));
}

export function rotate(database:string,root:string,now=Date.now()){
 const id=identify(database);
 if(!/^[a-f0-9-]{36}$/.test(id))throw Error('Invalid world ID');
 const directory=join(root,id);
 mkdirSync(directory,{recursive:true,mode:0o700});
 const staging=join(directory,randomUUID()+'.pending');
 const slot=join(directory,'slot-'+(Math.floor(now/interval)%12)+'.valley');
 try{
  if(backup(database,staging)!==id)throw Error('Identity changed during backup');
  renameSync(staging,slot);
 }finally{rmSync(staging,{force:true});}
 const history=join(root,'history',id);
 const date=new Date(now).toISOString().slice(0,10);
 const monday=new Date(now-((new Date(now).getUTCDay()+6)%7)*day).toISOString().slice(0,10);
 retain(slot,history,'daily',date,14);
 retain(slot,history,'weekly',monday,8);
 retain(slot,history,'monthly',date.slice(0,7),24);
 const state=JSON.parse(JSON.parse(JSON.parse(readFileSync(slot,'utf8')).body).raw);
 if(state.beacon?.stage==='lit')retain(slot,history,'milestones','first-light',0);
 if(state.settlement?.plan==='feast')retain(slot,history,'milestones','first-harvest',0);
 return slot;
}
