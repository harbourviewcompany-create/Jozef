import {enroll,replicate,drill} from './vault.js';
import {devices} from './devices.js';
import {initialize,backup,recover,identify,pinLegacy} from './world.js';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
const [operation,path,target,id]=process.argv.slice(2);
if(!path)throw Error('Specify the database or archive path');
if(operation==='init'){mkdirSync(dirname(path),{recursive:true,mode:0o700});console.log(initialize(path));}
else if(operation==='enroll'&&target&&id){enroll(path,target,id);console.log('Destination enrolled');}
else if(operation==='replicate'&&target&&id)console.log(JSON.stringify(replicate(path,target,id)));
else if(operation==='drill'&&target)console.log(JSON.stringify(drill(path,target)));
else if(operation==='inspect')console.log(identify(path));
else if(operation==='pin'&&target)pinLegacy(path,target);
else if(operation==='backup'&&target)console.log(backup(path,target));
else if(operation==='restore'&&target&&id)console.log(recover(path,target,id));
else if(operation==='revoke'&&(target==='p1'||target==='p2')){
 const access=devices(path);
 try{access.revoke(target);}finally{access.close();}
}
else throw Error('Expected init, inspect, pin, enroll, replicate, drill, backup or restore with required arguments');
