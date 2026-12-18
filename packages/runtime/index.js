import {move,stepPhysical} from '../world-kernel/physical.js';
import {apply} from '../world-kernel/index.js';
import {restore,encode} from './snapshot.js';
export class Runtime {
 #world; #phase='ready'; #acc=0; #tick=0;
 constructor(world){this.#world=restore(encode(world));this.#tick=this.#world.clock??0;}
 get phase(){return this.#phase;}
 get tick(){return this.#tick;}
 snapshot(){return structuredClone(this.#world);}
 start(){if(this.#phase==='closed')throw Error('Closed runtime');this.#phase='running';}
 suspend(){if(this.#phase==='running'){this.#phase='suspended';this.#acc=0;}}
 close(){this.#phase='closed';this.#acc=0;}
 dispatch(command){if(this.#phase!=='running')throw Error('Runtime not running');this.#world=command?.type==='move'?move(this.#world,command):apply(this.#world,command);return this.#world.revision;}
 advance(ms){if(!Number.isFinite(ms)||ms<0)throw Error('Invalid elapsed time');if(this.#phase!=='running')return 0;this.#acc+=Math.min(ms,250);let n=0;while(this.#acc>=50){this.#acc-=50;if(this.#world.clock!==undefined)this.#world=stepPhysical(this.#world);this.#tick++;n++;}return n;}
 save(){return encode(this.#world);}
}
