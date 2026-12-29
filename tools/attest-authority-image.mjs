// Offline operator command. Never run against a live world or send a signing key to the host.
import {createPrivateKey,randomUUID} from 'node:crypto';
import {closeSync,fsyncSync,lstatSync,linkSync,openSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {attestFrozenAuthority} from '../.typed-build/server/world.js';
const [path,world,source,keyFile,output]=process.argv.slice(2);
if(!path||!world||!source||!keyFile||!output)throw Error('Supply frozen SQLite copy, world, independent SHA256, private Ed25519 key file, new proof path');
const info=lstatSync(keyFile);if(!info.isFile()||(info.mode&0o077)!==0||info.size>8192)throw Error('Require private bounded key file');
const {proof,pin}=attestFrozenAuthority(path,world,source,createPrivateKey(readFileSync(keyFile)));
const pending=output+'.'+randomUUID()+'.pending';let owned=false;
try{
 const fd=openSync(pending,'wx',0o600);owned=true;
 try{writeFileSync(fd,JSON.stringify(proof));fsyncSync(fd);}finally{closeSync(fd);}
 linkSync(pending,output);const directory=openSync(dirname(output),'r');try{fsyncSync(directory);}finally{closeSync(directory);}
}finally{if(owned)rmSync(pending,{force:true});}
console.log(JSON.stringify({world,pin,scope:'exact-image admission; retain pin independently'}));
