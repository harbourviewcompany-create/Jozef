import {DatabaseSync} from 'node:sqlite';
import {createHash,randomBytes} from 'node:crypto';
import type {ActorId} from '../packages/world-kernel/contracts.js';

const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
export function devices(path:string){
 const db=new DatabaseSync(path);
 db.exec('CREATE TABLE IF NOT EXISTS devices(actor TEXT PRIMARY KEY,secret TEXT UNIQUE,expires INTEGER); CREATE TABLE IF NOT EXISTS used(invite TEXT PRIMARY KEY)');
 function pair(actor:ActorId,invite:string){
  const token=randomBytes(32).toString('hex');
  db.exec('BEGIN IMMEDIATE');
  try{
   if(!db.prepare('INSERT OR IGNORE INTO used VALUES(?)').run(hash(invite)).changes){db.exec('ROLLBACK');return null;}
   db.prepare('INSERT OR REPLACE INTO devices VALUES(?,?,?)').run(actor,hash(token),Date.now()+2592000000);
   db.exec('COMMIT');
   return token;
  }catch(error){db.exec('ROLLBACK');throw error;}
 }
 function authenticate(token:string){
  const actor=db.prepare('SELECT actor FROM devices WHERE secret=? AND expires>?').get(hash(token),Date.now())?.['actor'];
  return actor==='p1'||actor==='p2'?actor:undefined;
 }
 return {authenticate,pair,revoke:(actor:ActorId)=>db.prepare('DELETE FROM devices WHERE actor=?').run(actor),close:()=>db.close()};
}
