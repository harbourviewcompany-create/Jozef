import {createHash} from 'node:crypto';
import type {DatabaseSync} from 'node:sqlite';
import {site} from '../packages/world-kernel/founding.js';
import {address} from '../packages/world-kernel/spatial.js';
import {restore} from '../packages/runtime/snapshot.js';
import type {ChunkDirectory,PhysicalWorld,Position} from '../packages/world-kernel/contracts.js';

function checksum(id:string,key:string,body:string){
 return createHash('sha256').update(JSON.stringify([id,key,body])).digest('hex');
}

function neighborhood(keys:Set<string>,position:Position){
 const parts=address(position).chunk.split(',').map(Number);
 for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++)
  keys.add([(parts[0]??0)+dx,(parts[1]??0)+dy,(parts[2]??0)+dz].join(','));
}

// One poll advances at most ten downward blocks. The 16-block halo also
// covers interaction reach, climbing, and the beacon landing search.
function region(state:PhysicalWorld){
 const keys=new Set<string>();
 neighborhood(keys,state.entities.p1.position);
 neighborhood(keys,state.entities.p2.position);
 if(state.beacon)neighborhood(keys,site(state.seed));
 return keys;
}

type RawTerrainRow=Readonly<{coord?:unknown;body?:unknown;digest?:unknown}>;
export function decodeTerrainRows(id:string,raw:string,rows:readonly RawTerrainRow[]){
 const state=restore(raw);
 if(!('entities' in state)||state.version!==2||Object.keys(state.chunks).length)throw Error('Invalid terrain header');
 const chunks:Record<string,unknown>=Object.create(null);
 for(const row of rows){
  if(!row)continue;
  const {coord,body,digest}=row;
  if(typeof coord!=='string'||typeof body!=='string'||checksum(id,coord,body)!==digest)
   throw Error('Damaged terrain record');
  chunks[coord]=JSON.parse(body);
 }
 const result=JSON.stringify({...state,chunks});
 restore(result);
 return result;
}

export function terrain(db:DatabaseSync){
 const one=db.prepare('SELECT * FROM terrain WHERE coord=?');
 const nearby=db.prepare('SELECT * FROM terrain WHERE coord IN (SELECT value FROM json_each(?))');
 const all=db.prepare('SELECT * FROM terrain ORDER BY coord');
 const put=db.prepare('INSERT OR REPLACE INTO terrain VALUES(?,?,?)');
 const count=db.prepare('SELECT count(*) AS n FROM terrain');
 const version=db.prepare('PRAGMA data_version');
 let verified:unknown;
 function load(id:string,raw:string,size:number,full=false){
  const state=restore(raw);
  if(!('entities' in state)||state.version!==2||Object.keys(state.chunks).length)throw Error('Invalid terrain header');
  const change=version.get()?.['data_version'];
  if(full||change!==verified){
   if(count.get()?.['n']!==size)throw Error('Missing terrain records');
   verified=change;
  }
  const rows=full?all.all():size===0?[]:nearby.all(JSON.stringify([...region(state)]));
  return decodeTerrainRows(id,raw,rows);
 }
 function save(id:string,raw:string,initial:ChunkDirectory,size:number){
  const state=restore(raw);
  if(state.version!==2)throw Error('Chunked terrain required');
  for(const [key,chunk] of Object.entries(state.chunks)){
   const body=JSON.stringify(chunk);
   if(JSON.stringify(initial[key])===body)continue;
   // Never replace an unloaded record, even if a future mechanic exceeds the halo.
   if(!Object.hasOwn(initial,key)){
    if(one.get(key))throw Error('Edit outside loaded region');
    size++;
   }
   put.run(key,body,checksum(id,key,body));
  }
  return {raw:JSON.stringify({...state,chunks:{}}),size};
 }
 return {load,save};
}
