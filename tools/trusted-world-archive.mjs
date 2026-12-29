// Operator-only offline custody; no live service access, no automatic key creation.
import {createPrivateKey,createPublicKey} from 'node:crypto';
import {readFileSync,lstatSync} from 'node:fs';
import {publishTrustedArchive,auditTrustedArchive,reconcileTrustedPin,restoreTrustedArchive} from '../.typed-build/server/trusted-archive.js';
const [operation,vault,pins,world,keyPath,expected,sourceOrDestination]=process.argv.slice(2);
if(!vault||!pins||!world||!keyPath||!expected)throw Error('Specify operation vault pins world key-file expected-pin [source-or-destination]');
if(operation==='publish'&&sourceOrDestination){
 if((lstatSync(keyPath).mode&0o077)!==0)throw Error('Require private operator key file permissions');
 const key=createPrivateKey(readFileSync(keyPath));
 console.log(JSON.stringify(publishTrustedArchive(sourceOrDestination,vault,pins,world,key,expected==='genesis'?null:expected)));
}else if(operation==='reconcile'){
 console.log(JSON.stringify(reconcileTrustedPin(vault,pins,world,createPublicKey(readFileSync(keyPath)),expected==='genesis'?null:expected)));
}else if(operation==='audit'){
 console.log(JSON.stringify(auditTrustedArchive(vault,pins,world,createPublicKey(readFileSync(keyPath)),expected)));
}else if(operation==='restore'&&sourceOrDestination){
 console.log(JSON.stringify({world:restoreTrustedArchive(vault,pins,world,createPublicKey(readFileSync(keyPath)),expected,sourceOrDestination)}));
}else throw Error('Expected publish, audit, reconcile or restore');
