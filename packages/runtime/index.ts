import {tick,nextTick,milliseconds,revision} from '../world-kernel/domain.js';
import type {Tick,Revision} from '../world-kernel/domain.js';
import {move,stepPhysical} from '../world-kernel/physical.js';
import {apply} from '../world-kernel/index.js';
import {restore,encode} from './snapshot.js';
import type {World,PhysicalWorld} from '../world-kernel/contracts.js';
import {decodeCommand} from '../world-kernel/commands.js';
type State=World|PhysicalWorld;
type Phase='ready'|'running'|'suspended'|'closed';
export class Runtime{
 #world:State;#phase:Phase='ready';#acc=0;#tick=tick(0);
 constructor(world:State){this.#world=restore(encode(world));this.#tick=tick('clock' in this.#world?this.#world.clock:0);}
 get phase():Phase{return this.#phase;}get tick():Tick{return this.#tick;}
 snapshot():State{return structuredClone(this.#world);}
 start():void{if(this.#phase==='closed')throw Error('Closed runtime');this.#phase='running';}
 suspend():void{if(this.#phase==='running'){this.#phase='suspended';this.#acc=0;}}
 close():void{this.#phase='closed';this.#acc=0;}
 dispatch(input:unknown):Revision{if(this.#phase!=='running')throw Error('Runtime not running');const command=decodeCommand(input);if(command?.type==='move'){if(!('entities' in this.#world))throw Error('Physical world required');this.#world=move(this.#world,command);}else this.#world=apply(this.#world,command);return revision(this.#world.revision);}
 advance(ms:number):number{if(!Number.isFinite(ms)||ms<0)throw Error('Invalid elapsed time');if(this.#phase!=='running')return 0;this.#acc+=Math.min(milliseconds(ms),250);let n=0;while(this.#acc>=50){this.#acc-=50;if('clock' in this.#world)this.#world=stepPhysical(this.#world);this.#tick=nextTick(this.#tick);n++;}return n;}
 save():string{return encode(this.#world);}
}
