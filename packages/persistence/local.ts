import {restore} from '../runtime/snapshot.js';
type StoragePort=Pick<Storage,'getItem'|'setItem'>;
export function loadLocal(storage:StoragePort,key:string):ReturnType<typeof restore>|null{const raw=storage.getItem(key);return raw===null?null:restore(raw);}
export function saveLocal(storage:StoragePort,key:string,runtime:{save():string}):void{const raw=runtime.save();restore(raw);storage.setItem(key,raw);}
