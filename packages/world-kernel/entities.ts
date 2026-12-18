import {entityId} from './domain.js';
import {address} from './spatial.js';
import type {Entity,EntityKind,Position} from './contracts.js';
const kinds=new Set<EntityKind>(['player','citizen','building','animal','vehicle']);
export function entity(id:string,kind:EntityKind,position:Position):Entity{if(typeof id!=='string'||! /^[a-zA-Z0-9_-]{1,80}$/.test(id)||!kinds.has(kind))throw Error('Invalid entity');address(position);return {id:entityId(id),kind,position:{x:position.x,y:position.y,z:position.z}};}
export function spatialIndex(entities:Readonly<Record<string,Entity>>):Map<string,string[]>{const index=new Map<string,string[]>();for(const e of Object.values(entities)){const k=address(e.position).chunk;const ids=index.get(k);if(ids)ids.push(e.id);else index.set(k,[e.id]);}for(const ids of index.values())ids.sort();return index;}
