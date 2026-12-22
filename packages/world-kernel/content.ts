export type Blueprint=Readonly<{
 id:string;version:1;label:string;requires:string|null;
 cost:Readonly<{dirt:number;stone:number;grain:number}>;
}>;

export function registry(definitions:readonly Blueprint[]){
 const byId=new Map<string,Blueprint>();
 for(const d of definitions){
  if(!/^[a-z][a-z0-9-]*$/.test(d.id)||byId.has(d.id)||d.version!==1||!d.label.trim()||
     Object.keys(d.cost).sort().join('|')!=='dirt|grain|stone'||
     !Object.values(d.cost).every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Invalid blueprint '+d.id);
  byId.set(d.id,Object.freeze({...d,cost:Object.freeze({...d.cost})}));
 }
 function get(id:string){
  const definition=byId.get(id);
  if(!definition)throw Error('Unknown blueprint '+id);
  return definition;
 }
 for(const definition of byId.values()){
  const seen=new Set<string>();
  let item=definition;
  while(item.requires!==null){
   if(seen.has(item.id))throw Error('Blueprint dependency cycle');
   seen.add(item.id);
   item=get(item.requires);
  }
 }
 return Object.freeze({get});
}
export const plans=registry([
 {id:'kiln',version:1,label:'Build kiln',requires:null,cost:{dirt:2,stone:0,grain:0}},
 {id:'light',version:1,label:'Light beacon',requires:'kiln',cost:{dirt:0,stone:1,grain:0}},
 {id:'cottage',version:1,label:'Build cottage',requires:'light',cost:{dirt:2,stone:1,grain:0}},
 {id:'field',version:1,label:'Plant barley',requires:'cottage',cost:{dirt:1,stone:0,grain:0}},
 {id:'feast',version:1,label:'Bake bread',requires:'field',cost:{dirt:0,stone:0,grain:3}}
]);
export const barley=Object.freeze({version:1,ticks:160,capacity:24});

// A single travelling merchant brings this cargo on the first invitation.
export const caravan=Object.freeze({version:1,stone:4,barleyPerStone:2});

export const works=Object.freeze({
 mill:Object.freeze({offset:-10,stone:1,capacity:4}),
 ellis:Object.freeze({offset:-11}),
 pitch:Object.freeze({offset:-13,stone:0,flour:2})
});
