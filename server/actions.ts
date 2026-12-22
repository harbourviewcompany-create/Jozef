import {decodeCommand} from '../packages/world-kernel/commands.js';
import type {ActorId,Command} from '../packages/world-kernel/contracts.js';

// The envelope owns identity and ordering. Live requests and archived actions
// must be interpreted by the same decoder.
export const peerWindow=8;
export function playerCommand(value:unknown,actor:ActorId,sequence:number,revision:number){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid action');
 const command=decodeCommand({...value,id:actor+'_'+sequence,actor,revision});
 const keys=Object.keys(command).filter(k=>k!=='actor'&&k!=='id'&&k!=='revision');
 if(Object.keys(value).sort().join('|')!==keys.sort().join('|'))throw Error('Unexpected action fields');
 return command;
}

export function allowsPeerAdvance(command:Command){
 return 'position' in command||command.type==='move'||command.type==='kick';
}
