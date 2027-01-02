import {decodeCommand} from '../packages/world-kernel/commands.js';
import type {ActorId,Command} from '../packages/world-kernel/contracts.js';

// The envelope owns identity and ordering. Live requests and archived actions
// must be interpreted by the same decoder.
export const peerWindow=8;
export function playerCommand(value:unknown,actor:ActorId,sequence:number,revision:number){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid action');
 const command=decodeCommand({...value,id:actor+'_'+sequence,actor,revision});
 // JW400 shared transport must negotiate the new protocol before admission.
 if(command.type==='set-herd-care'||command.type==='plant-roots'||command.type==='harvest-roots'||command.type==='harvest-barley'||command.type==='breed-goats'||command.type==='forage'||command.type==='eat-food'||command.type==='cook-food'||command.type==='tame-goat'||command.type==='feed-goat'||command.type==='tame-chicken'||command.type==='feed-chicken')throw Error('Survival is not admitted by shared protocol v2');
 if(command.type==='drive')throw Error('Continuous locomotion is not admitted by shared protocol v2');
 if(command.type==='collect-stone')throw Error('Stone collection is not admitted by shared protocol v2');
 if(command.type==='harvest'||command.type==='harvest-renewable'||command.type==='renew-woodland'||command.type==='craft-hatchet'||command.type==='chop-hatchet')throw Error('Wood harvesting is not admitted by shared protocol v2');
 const keys=Object.keys(command).filter(k=>k!=='actor'&&k!=='id'&&k!=='revision');
 if(Object.keys(value).sort().join('|')!==keys.sort().join('|'))throw Error('Unexpected action fields');
 return command;
}

export function allowsPeerAdvance(command:Command){
 return 'position' in command||command.type==='move'||command.type==='kick';
}
