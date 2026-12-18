import {mkdirSync,renameSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {backup,identify} from './world.js';

export const interval=5*60*1000;
export function rotate(database:string,root:string,now=Date.now()){
 const id=identify(database);
 if(!/^[a-f0-9-]{36}$/.test(id))throw Error('Invalid world ID');
 const directory=join(root,id);
 mkdirSync(directory,{recursive:true,mode:0o700});
 const staging=join(directory,randomUUID()+'.pending');
 const slot=join(directory,'slot-'+(Math.floor(now/interval)%12)+'.valley');
 if(backup(database,staging)!==id)throw Error('Identity changed during backup');
 // Only replace a previous slot after a checksum and schema round trip.
 renameSync(staging,slot);
 return slot;
}
