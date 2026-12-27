type Node<K>={parents:readonly K[];revision:number;dirty:boolean;tokens:readonly unknown[]|undefined};
export class RenderingDependencies<K extends string>{
 private readonly nodes=new Map<K,Node<K>>();
 private readonly descendants=new Map<K,readonly K[]>();
 private readonly schedules=new Map<K,readonly K[]>();
 private lastTargets:readonly K[]|undefined;
 private lastOrder:readonly K[]|undefined;
 private epoch=0;
 private executing=false;
 private disposed=false;
 constructor(definitions:Readonly<Record<K,readonly K[]>>){
  for(const id of Object.keys(definitions) as K[])this.nodes.set(id,{parents:[...definitions[id]],revision:0,dirty:true,tokens:undefined});
  const topological=this.order();
  // Definitions never mutate. Precompute bounded single-target schedules and
  // transitive invalidation lists once rather than traversing a fresh graph
  // (Sets, arrays, closures) on every animated frame.
  for(const id of topological){
   const affected=new Set<K>([id]);
   for(const k of topological)if(this.node(k).parents.some(p=>affected.has(p)))affected.add(k);
   this.descendants.set(id,topological.filter(k=>affected.has(k)));
   this.schedules.set(id,this.order([id]));
  }
 }
 private live(){if(this.disposed)throw Error('Rendering dependencies disposed');}
 private node(id:K){this.live();const n=this.nodes.get(id);if(!n)throw Error('Unknown rendering dependency: '+id);return n;}
 order(targets:readonly K[]=[...this.nodes.keys()]):K[]{
  this.live();
  const active=new Set<K>(),done=new Set<K>(),result:K[]=[];
  const visit=(id:K)=>{if(active.has(id))throw Error('Rendering dependency cycle: '+id);if(done.has(id))return;active.add(id);for(const p of this.node(id).parents)visit(p);active.delete(id);done.add(id);result.push(id);};
  for(const id of targets)visit(id);return result;
 }
 invalidate(id:K){
  this.node(id);
  if(this.epoch>=Number.MAX_SAFE_INTEGER)throw Error('Rendering revision exhausted');
  const revision=++this.epoch;
  for(const k of this.descendants.get(id)??[]){const n=this.node(k);n.revision=revision;n.dirty=true;}
 }
 observe(id:K,tokens:readonly unknown[]){
  const n=this.node(id);
  if(n.tokens&&n.tokens.length===tokens.length&&tokens.every((v,i)=>Object.is(v,n.tokens?.[i])))return false;
  this.invalidate(id);n.tokens=[...tokens];return true;
 }
 revision(id:K){return this.node(id).revision;}
 isDirty(id:K){return this.node(id).dirty;}
 execute(targets:readonly K[],rebuild:(id:K,revision:number)=>void){
  this.live();if(this.executing)throw Error('Reentrant rendering execution');
  this.executing=true;
  try{
   let schedule:readonly K[];
   if(targets.length===1){const id=targets[0]!;this.node(id);schedule=this.schedules.get(id)!;}
   else if(this.lastTargets&&this.lastOrder&&targets.length===this.lastTargets.length&&targets.every((id,i)=>id===this.lastTargets?.[i]))schedule=this.lastOrder;
   else{schedule=this.order(targets);this.lastTargets=[...targets];this.lastOrder=schedule;}
   for(const id of schedule){const n=this.node(id);if(!n.dirty)continue;const revision=n.revision;rebuild(id,revision);if(n.revision!==revision)throw Error('Dependency changed during rendering: '+id);n.dirty=false;}
  }finally{this.executing=false;}
 }
 dispose(){if(this.disposed)return;if(this.executing)throw Error('Cannot dispose rendering dependencies during execution');this.disposed=true;this.nodes.clear();this.descendants.clear();this.schedules.clear();this.lastTargets=undefined;this.lastOrder=undefined;}
}
