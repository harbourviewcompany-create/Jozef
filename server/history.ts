import {allowsPeerAdvance,playerCommand,peerWindow} from './actions.js';
import {DatabaseSync} from 'node:sqlite';
import {realpathSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';

// A separate SQLite file holds the OS lock for the lifetime of the host.
// Backups can still read the world database. Process death releases ownership.
export function ownership(path:string){
 if(statSync(path).nlink!==1)throw Error('World requires a unique database path');
 const name=realpathSync(path)+'.authority';
 const lock=new DatabaseSync(name);
 try{
  lock.exec('PRAGMA busy_timeout=0; BEGIN EXCLUSIVE');
  const pin=statSync(name);
  return {
   check(){
    const current=statSync(name);
    if(current.dev!==pin.dev||current.ino!==pin.ino)throw Error('Lost world authority');
   },
   close(){lock.close();}
  };
 }catch(error){lock.close();throw Error('World authority unavailable',{cause:error});}
}
export const digest=(s:string)=>createHash('sha256').update(s).digest('hex');
export type Anchor={head:string;clock:number;at:(revision:number)=>string|undefined};
export type Progress={origin?:string;id:string;p1:{sequence:number;last:string};p2:{sequence:number;last:string};head?:string};
export function root(s:Progress){
 return digest(JSON.stringify(['valley-50',s.id,s.p1.sequence,s.p1.last,s.p2.sequence,s.p2.last]));
}
export function validateHistory(s:Progress,events:unknown,clock:number){
 if(!Array.isArray(events))throw Error('Missing history');
 validateHistoryStream(s,events,events.length,clock);
 return events as string[];
}
// One validator serves startup, portable backup and bounded offline audit.
export type HistoryCursor={
 revision:number;time:number;previous:string;
 fingerprints:Partial<Record<'p1'|'p2',string>>;
 applied:Partial<Record<'p1'|'p2',number>>;
 seen:Partial<Record<'p1'|'p2',number>>;
};
export function beginHistory(s:Progress,count:number):HistoryCursor{
 if(!s.origin||!Number.isSafeInteger(count)||count<1)throw Error('Missing history');
 const total=s.p1.sequence+s.p2.sequence,revision=total-count;
 if(!Number.isSafeInteger(total)||revision<0)throw Error('Invalid history length');
 return {revision,time:0,previous:s.origin,fingerprints:{},applied:{},seen:{}};
}
export function advanceHistory(s:Progress,cursor:HistoryCursor,entry:unknown,clock:number){
 if(typeof entry!=='string')throw Error('Damaged history');
 const row:unknown=JSON.parse(entry),revision=cursor.revision+1;
 if(!Array.isArray(row)||row.length!==7||row[0]!==s.id||row[1]!==revision||
    revision>s.p1.sequence+s.p2.sequence||!Number.isSafeInteger(row[2])||row[2]<cursor.time||row[2]>clock||
    !['p1','p2'].includes(row[3])||!Number.isSafeInteger(row[4])||row[4]<1||
    typeof row[6]!=='string'||cursor.previous!==row[6])throw Error('Broken history link');
 const actor=row[3] as 'p1'|'p2',sequence=row[4] as number,last=cursor.seen[actor];
 if(sequence>s[actor].sequence||(last!==undefined&&sequence!==last+1))throw Error('Broken actor history sequence');
 const command=playerCommand(row[5],actor,sequence,revision-1);
 if(sequence===s[actor].sequence){
  const window=allowsPeerAdvance(command)?peerWindow:0;
  const earliest=Math.max(cursor.applied[actor]??(sequence-1),command.revision-window);
  for(let issued=command.revision as number;issued>=earliest;issued--){
   const candidate=digest(JSON.stringify({...command,revision:issued}));
   if(candidate===s[actor].last){cursor.fingerprints[actor]=candidate;break;}
  }
 }
 cursor.seen[actor]=sequence;cursor.applied[actor]=revision;
 cursor.previous=digest(entry);cursor.time=row[2];cursor.revision=revision;
}
export function finishHistory(s:Progress,cursor:HistoryCursor){
 for(const actor of ['p1','p2'] as const){
  if(cursor.seen[actor]!==undefined&&cursor.seen[actor]!==s[actor].sequence)throw Error('History cursor mismatch');
  if(cursor.seen[actor]!==undefined&&!cursor.fingerprints[actor])throw Error('History fingerprint mismatch');
 }
 if(cursor.revision!==s.p1.sequence+s.p2.sequence||cursor.previous!==s.head)throw Error('History head mismatch');
}
export function validateHistoryStream(s:Progress,events:Iterable<unknown>,count:number,clock:number){
 const cursor=beginHistory(s,count);
 for(const entry of events)advanceHistory(s,cursor,entry,clock);
 finishHistory(s,cursor);
}
export const historyPageSize=256;
export function* historyRows(db:DatabaseSync):Generator<string>{
 const first=db.prepare('SELECT revision,event FROM chronicle ORDER BY revision LIMIT ?');
 const next=db.prepare('SELECT revision,event FROM chronicle WHERE revision>? ORDER BY revision LIMIT ?');
 let after:number|undefined;
 while(true){
  const rows=after===undefined?first.all(historyPageSize):next.all(after,historyPageSize);
  for(const r of rows){
   const event=r['event'],revision=r['revision'];
   if(typeof event!=='string'||typeof revision!=='number'||!Number.isSafeInteger(revision))throw Error('Damaged history');
   const row:unknown=JSON.parse(event);
   if(!Array.isArray(row)||row[1]!==revision)throw Error('History revision key mismatch');
   after=revision;
   yield event;
  }
  if(rows.length<historyPageSize)return;
 }
}
export function entries(db:DatabaseSync){
 if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='chronicle'").get())return [];
 return db.prepare('SELECT revision,event FROM chronicle ORDER BY revision').all().map(r=>{
  const event=r['event'];
  if(typeof event!=='string')throw Error('Damaged history');
  const row:unknown=JSON.parse(event);
  if(!Array.isArray(row)||row[1]!==r['revision'])throw Error('History revision key mismatch');
  return event;
 });
}
export function append(db:DatabaseSync,revision:number,event:string){
 db.exec('CREATE TABLE IF NOT EXISTS chronicle(revision INTEGER PRIMARY KEY,event TEXT NOT NULL)');
 db.prepare('INSERT INTO chronicle VALUES(?,?)').run(revision,event);
}
export function anchor(db:DatabaseSync,s:Progress,clock:number):Anchor{
 const head=s.head??root(s);
 const revision=s.p1.sequence+s.p2.sequence;
 return {head,clock,at(n){
  if(n===revision)return head;
  if(!s.head)return;
  const row=db.prepare('SELECT event FROM chronicle WHERE revision=?').get(n+1);
  if(typeof row?.['event']==='string')return JSON.parse(row['event'])[6];
  return;
 }};
}
