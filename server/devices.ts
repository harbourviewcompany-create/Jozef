import type {Anchor} from './history.js';
import {DatabaseSync} from 'node:sqlite';
import {createHash,randomBytes} from 'node:crypto';
import type {ActorId} from '../packages/world-kernel/contracts.js';

const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
export const sessionDays=30;
const day=86400000;
export const cloudSessionDays=180;
const cloudInviteLifetime=15*60*1000;
export function devices(path:string,now=()=>Date.now(),lifetime=sessionDays){
 const db=new DatabaseSync(path);
 // Wait briefly for a revoke or backup tool instead of failing at once.
 db.exec('PRAGMA busy_timeout=1000');
 db.exec('CREATE TABLE IF NOT EXISTS devices(actor TEXT PRIMARY KEY,secret TEXT UNIQUE,expires INTEGER); CREATE TABLE IF NOT EXISTS used(invite TEXT PRIMARY KEY)');
 db.exec('PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS progress(slot INTEGER PRIMARY KEY CHECK(slot=1),world TEXT NOT NULL,p1 INTEGER NOT NULL,p2 INTEGER NOT NULL)');
 db.exec('CREATE TABLE IF NOT EXISTS lineage(slot INTEGER PRIMARY KEY CHECK(slot=1),head TEXT NOT NULL,clock INTEGER NOT NULL)');
 db.exec('CREATE TABLE IF NOT EXISTS recovery_invites(actor TEXT PRIMARY KEY,secret TEXT NOT NULL UNIQUE,expires INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS setup_failures(client TEXT PRIMARY KEY,until INTEGER NOT NULL,failures INTEGER NOT NULL)');
 // Acknowledged player sequences survive replacement of shared.sqlite.
 // A committed world may be ahead if the process stopped before replying.
 function remember(world:string,p1:number,p2:number,point?:Anchor){
  if(!world||![p1,p2].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Invalid progress');
  db.exec('BEGIN IMMEDIATE');
  try{
   const row=db.prepare('SELECT * FROM progress WHERE slot=1').get();
   if(row&&(row['world']!==world||typeof row['p1']!=='number'||typeof row['p2']!=='number'||
      row['p1']>p1||row['p2']>p2))throw Error('World rollback detected. Preserve both databases and verify recovery.');
   const pin=db.prepare('SELECT head,clock FROM lineage WHERE slot=1').get();
   if(pin){
    if(!point||!row||typeof pin['clock']!=='number'||point.clock<pin['clock']||
       point.at(Number(row['p1'])+Number(row['p2']))!==pin['head'])throw Error('World history diverged or clock rolled back');
   }
   if(point&&(!pin||point.head!==pin['head']||point.clock!==pin['clock']))
    db.prepare('INSERT OR REPLACE INTO lineage VALUES(1,?,?)').run(point.head,point.clock);
   if(!row||row['p1']!==p1||row['p2']!==p2)
    db.prepare('INSERT OR REPLACE INTO progress VALUES(1,?,?,?)').run(world,p1,p2);
   db.exec('COMMIT');
  }catch(error){db.exec('ROLLBACK');throw error;}
 }
 function pair(actor:ActorId,invite:string){
  const token=randomBytes(32).toString('hex');
  db.exec('BEGIN IMMEDIATE');
  try{
   if(!db.prepare('INSERT OR IGNORE INTO used VALUES(?)').run(hash(invite)).changes){db.exec('ROLLBACK');return null;}
   db.prepare('INSERT OR REPLACE INTO devices VALUES(?,?,?)').run(actor,hash(token),now()+lifetime*day);
   db.exec('COMMIT');
   return token;
  }catch(error){db.exec('ROLLBACK');throw error;}
 }
 function authenticate(token:string){
  const actor=db.prepare('SELECT actor FROM devices WHERE secret=? AND expires>?').get(hash(token),now())?.['actor'];
  return actor==='p1'||actor==='p2'?actor:undefined;
 }
 function renew(token:string){
  const time=now();
  return db.prepare('UPDATE devices SET expires=? WHERE secret=? AND expires>? AND expires<=?')
   .run(time+lifetime*day,hash(token),time,time+(lifetime===sessionDays?7:lifetime-1)*day).changes===1;
 }
 // Setup is owner-authenticated by the host. Only hashes are persisted.
 function issueInvite(actor:ActorId){
  const token=randomBytes(32).toString('hex');
  db.prepare('INSERT OR REPLACE INTO recovery_invites VALUES(?,?,?)').run(actor,hash(token),now()+cloudInviteLifetime);
  return token;
 }
 function recoveryActor(invite:string){
  const actor=db.prepare('SELECT actor FROM recovery_invites WHERE secret=? AND expires>?').get(hash(invite),now())?.['actor'];
  return actor==='p1'||actor==='p2'?actor:undefined;
 }
 function legacyAllowed(actor:ActorId){
  return !db.prepare('SELECT actor FROM recovery_invites WHERE actor=?').get(actor);
 }
 function revokeRecovery(actor:ActorId){
  // A tombstone also disables the legacy deterministic link.
  db.prepare('INSERT OR REPLACE INTO recovery_invites VALUES(?,?,0)').run(actor,'revoked:'+actor);
  db.prepare('DELETE FROM devices WHERE actor=?').run(actor);
 }
 // A changed setup code signs everyone out. The first code seen is only
 // recorded, so deploying this signs nobody out.
 db.exec('CREATE TABLE IF NOT EXISTS setup_code(slot INTEGER PRIMARY KEY CHECK(slot=1),secret TEXT NOT NULL)');
 function adoptSetupCode(code:string){
  const next=hash(code);
  db.exec('BEGIN IMMEDIATE');
  try{
   const previous=db.prepare('SELECT secret FROM setup_code WHERE slot=1').get()?.['secret'];
   if(previous!==next){
    if(previous!==undefined){revokeRecovery('p1');revokeRecovery('p2');}
    db.prepare('INSERT OR REPLACE INTO setup_code VALUES(1,?)').run(next);
   }
   db.exec('COMMIT');
  }catch(error){db.exec('ROLLBACK');throw error;}
 }
 // Failures are counted per client, so a stranger cannot lock the owner out.
 function setupAllowed(client:string){
  const row=db.prepare('SELECT until,failures FROM setup_failures WHERE client=?').get(hash(client));
  return !row||Number(row['until'])<=now()||Number(row['failures'])<6;
 }
 function setupFailed(client:string){
  const time=now(),key=hash(client);
  db.prepare('DELETE FROM setup_failures WHERE until<=?').run(time);
  const row=db.prepare('SELECT until,failures FROM setup_failures WHERE client=?').get(key);
  db.prepare('INSERT OR REPLACE INTO setup_failures VALUES(?,?,?)').run(key,row?Number(row['until']):time+5*60*1000,row?Number(row['failures'])+1:1);
 }
 function setupSucceeded(client:string){db.prepare('DELETE FROM setup_failures WHERE client=?').run(hash(client));}
 return {authenticate,remember,pair,renew,adoptSetupCode,issueInvite,recoveryActor,legacyAllowed,revokeRecovery,setupAllowed,setupFailed,setupSucceeded,revoke:(actor:ActorId)=>db.prepare('DELETE FROM devices WHERE actor=?').run(actor),close:()=>db.close()};
}
