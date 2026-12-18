export type System<S> = Readonly<{id:string;every:number;reduce:(state:S,tick:number)=>S}>;
export function runTick<S>(state:S,tick:number,systems:readonly System<S>[]):S{
 if(!Number.isSafeInteger(tick)||tick<1)throw Error('Invalid tick');
 const ids=new Set<string>();
 for(const s of systems){if(typeof s.id!=='string'||ids.has(s.id)||!Number.isSafeInteger(s.every)||s.every<1||typeof s.reduce!=='function')throw Error('Invalid subsystem');ids.add(s.id);}
 let next=state;for(const s of systems)if(tick%s.every===0)next=s.reduce(next,tick);return next;
}
