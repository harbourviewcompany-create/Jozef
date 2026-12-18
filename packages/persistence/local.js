import {restore} from '../runtime/snapshot.js';
export function loadLocal(storage,key){const raw=storage.getItem(key);return raw===null?null:restore(raw);}
export function saveLocal(storage,key,runtime){const raw=runtime.save();restore(raw);storage.setItem(key,raw);}
