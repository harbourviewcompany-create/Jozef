export type System<S> = Readonly<{id:string;every:number;reduce:(state:S,tick:number)=>S}>;

export function schedule<S>(systems:readonly System<S>[]){
 const ids=new Set<string>();
 const stages=systems.map(({id,every,reduce})=>{
  if(!id||typeof id!=='string'||ids.has(id)||!Number.isSafeInteger(every)||every<1||typeof reduce!=='function')
   throw Error('Invalid subsystem');
  ids.add(id);
  return {every,reduce};
 });
 return (state:S,tick:number):S=>{
  if(!Number.isSafeInteger(tick)||tick<1)throw Error('Invalid tick');
  let next=state;
  for(const stage of stages)if(tick%stage.every===0)next=stage.reduce(next,tick);
  return next;
 };
}
export function runTick<S>(state:S,tick:number,systems:readonly System<S>[]):S{
 return schedule(systems)(state,tick);
}
