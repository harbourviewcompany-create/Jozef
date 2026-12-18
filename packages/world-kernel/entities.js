import {address} from './spatial.js';
const kinds=new Set(['player','citizen','building','animal','vehicle']);
export function entity(id,kind,position){if(typeof id!=='string'||! /^[a-zA-Z0-9_-]{1,80}$/.test(id)||!kinds.has(kind))throw Error('Invalid entity');address(position);return {id,kind,position:{x:position.x,y:position.y,z:position.z}};}
export function spatialIndex(entities){const index=new Map();for(const e of Object.values(entities)){const k=address(e.position).chunk;if(!index.has(k))index.set(k,[]);index.get(k).push(e.id);}for(const ids of index.values())ids.sort();return index;}
