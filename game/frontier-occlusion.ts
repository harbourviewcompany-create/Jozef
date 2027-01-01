import type {RenderingAllocation,RenderingResources} from './render-resources.js';
// A false conservative WebGL occlusion query proves no fragment of that
// ordered draw segment passed depth. Use only the exact same static depth
// generation (camera, viewport, geometry, cut and opaque path).
const SEGMENT_INDICES=1536,REFINED_INDICES=768,MAX_SEGMENTS=128,MAX_PENDING=4,QUERY_BYTES_ESTIMATE=256,MAX_QUERY_FRAMES=12;
type State='unknown'|'visible'|'hidden'|'pending';
type Segment={first:number;count:number;state:State;refinable?:boolean};
type Pending={segment:Segment;query:WebGLQuery;lease:RenderingAllocation;frame:number};
type QueryGL=Pick<WebGL2RenderingContext,'createQuery'|'deleteQuery'|'beginQuery'|'endQuery'|'getQueryParameter'|'ANY_SAMPLES_PASSED_CONSERVATIVE'|'QUERY_RESULT_AVAILABLE'|'QUERY_RESULT'>;
export class FrontierOcclusion {
 private generation:readonly unknown[]|undefined;
 private runs=new Map<string,Segment[]>();
 private pending:Pending[]=[];
 private stable=0;private frame=0;private segments=0;private budget=0;
 private probes=0;private rejected=0;private omitted=0;private disposed=false;
 private serial=0;private refinements=0;private refinementAllowed=false;private refinable=0;
 constructor(private readonly gl:QueryGL,private readonly owner:RenderingResources,private readonly refine=false){}
 private retire(p:Pending){try{this.gl.deleteQuery(p.query);}catch{/* Context loss may invalidate the native object. */}finally{p.lease.release();}}
 invalidate(){
  this.serial++;
  for(const p of this.pending)this.retire(p);
  this.pending=[];this.runs.clear();this.generation=undefined;this.stable=0;this.segments=0;this.budget=0;this.omitted=0;this.refinementAllowed=false;this.refinable=0;
 }
 begin(key:readonly unknown[]){
  if(this.disposed)throw Error('Occlusion plan disposed');
  this.frame++;this.omitted=0;
  if(!this.generation||key.length!==this.generation.length||key.some((v,i)=>!Object.is(v,this.generation?.[i]))){
   this.invalidate();this.generation=key.slice();
  }else this.stable++;
  // Remove each ownership record before polling; if the browser throws,
  // the renderer can invalidate without retiring a record twice.
  const toPoll=this.pending.splice(0);
  try{while(toPoll.length){const p=toPoll.shift()!;
   try{
   if(this.gl.getQueryParameter(p.query,this.gl.QUERY_RESULT_AVAILABLE)===true){
    // Actual Chromium and WPE return unsigned numeric 0/1 for this
    // target. Also admit explicit boolean false, never coercion of null,
    // undefined or other malformed values. Query availability is required.
    const result:unknown=this.gl.getQueryParameter(p.query,this.gl.QUERY_RESULT);
    const hidden=result===false||result===0;
    p.segment.state=hidden?'hidden':'visible';if(hidden)this.rejected++;
    // Only an explicit positive result may be subdivided; malformed,
    // timed-out or unadmitted queries retain the original visible range.
    p.segment.refinable=this.refine&&(result===true||result===1)&&p.segment.count>REFINED_INDICES;
    if(p.segment.refinable)this.refinable++;
    this.retire(p);
   }else if(this.frame-p.frame>=MAX_QUERY_FRAMES){p.segment.state='visible';this.retire(p);}
   else this.pending.push(p);
   }catch(error){this.retire(p);throw error;}
  }}finally{this.pending.push(...toPoll);}
  this.budget=this.stable>=2?MAX_PENDING-this.pending.length:0;
  // Coarse discovery always has priority. Refine only once all previously
  // encountered ordered ranges have resolved. No extra in-flight queries,
  // depth passes, or larger metadata capacity are admitted.
  this.refinementAllowed=this.refine&&this.refinable>0&&this.stable>=2&&this.pending.length===0;
  if(this.refinementAllowed)for(const run of this.runs.values())if(run.some(s=>s.state==='unknown'||s.state==='pending')){this.refinementAllowed=false;break;}
 }
 // A settled run can be copied into a compact batch only when no future
 // query or refinement can change its ordered inclusion mask.
 get epoch(){return this.serial;}
 // Compaction cannot have any settled plan before discovery starts.
 get canCompact(){return this.stable>=2&&this.runs.size>0;}
 settled(key:string,first:number,count:number){
  const segments=this.runs.get(key);
  if(!segments||segments[0]?.first!==first||segments.reduce((n,s)=>n+s.count,0)!==count||
   segments.some(s=>s.state==='unknown'||s.state==='pending'||(s.refinable&&this.segments<MAX_SEGMENTS)))return;
  const spans:{first:number;count:number}[]=[];let omitted=0;
  for(const s of segments){
   if(s.state==='hidden'){omitted+=s.count;continue;}
   const prior=spans.at(-1);if(prior&&prior.first+prior.count===s.first)prior.count+=s.count;else spans.push({first:s.first,count:s.count});
  }
  return {spans,omitted};
 }
 account(omitted:number){this.omitted+=omitted;}
 paint(key:string,first:number,count:number,draw:(first:number,count:number)=>void){
  if(this.disposed||!this.generation||this.stable<2){draw(first,count);return;}
  let segments=this.runs.get(key);
  if(!segments){
   const needed=Math.ceil(count/SEGMENT_INDICES);
   if(this.segments+needed>MAX_SEGMENTS){draw(first,count);return;}
   segments=[];
   for(let i=0;i<count;i+=SEGMENT_INDICES)segments.push({first:first+i,count:Math.min(SEGMENT_INDICES,count-i),state:'unknown'});
   this.runs.set(key,segments);this.segments+=needed;
  }
  // Never infer a new run's identity from a reused key. The generation
  // includes all geometry plans; check the actual range again regardless.
  if(segments[0]?.first!==first||segments.reduce((n,s)=>n+s.count,0)!==count){draw(first,count);return;}
  // Split at most the currently available query budget. A parent positive
  // says only that *some* samples may pass, so both children stay drawable
  // until their own exact ordered query proves zero. Splits add one segment
  // each and never reorder, duplicate or skip an unproved index.
  if(this.refinementAllowed&&this.budget>=2){
   let remaining=Math.floor(this.budget/2);
   for(let i=0;i<segments.length&&remaining>0&&this.segments<MAX_SEGMENTS;i++){
    const parent=segments[i]!;
    if(parent.state!=='visible'||!parent.refinable||parent.count<=REFINED_INDICES)continue;
    segments.splice(i,1,{first:parent.first,count:REFINED_INDICES,state:'unknown'},
     {first:parent.first+REFINED_INDICES,count:parent.count-REFINED_INDICES,state:'unknown'});
    this.segments++;this.refinements++;this.refinable--;remaining--;i++;
   }
  }
  let start=-1,length=0;
  const flush=()=>{if(length){draw(start,length);start=-1;length=0;}};
  const append=(s:Segment)=>{if(start<0)start=s.first;length+=s.count;};
  for(const s of segments){
   if(s.state==='hidden'){flush();this.omitted+=s.count;continue;}
   if(s.state==='unknown'&&this.budget>0&&this.owner.limit-this.owner.report().bytes>=QUERY_BYTES_ESTIMATE){
    // Flush before allocating a query so a failed preceding draw cannot
    // strand a native object or its lease.
    flush();const lease=this.owner.reserve(QUERY_BYTES_ESTIMATE,'bounded GPU query bookkeeping estimate');
    let query:WebGLQuery|null=null;
    try{query=this.gl.createQuery();}catch(error){lease.release();throw error;}
    if(query){
     this.budget--;let begun=false,completed=false;
     try{
      this.gl.beginQuery(this.gl.ANY_SAMPLES_PASSED_CONSERVATIVE,query);begun=true;
      draw(s.first,s.count);completed=true;
     }finally{
      try{if(begun)this.gl.endQuery(this.gl.ANY_SAMPLES_PASSED_CONSERVATIVE);}
      catch(error){completed=false;throw error;}
      finally{if(!completed){try{this.gl.deleteQuery(query);}finally{lease.release();}}}
     }
     s.state='pending';this.pending.push({segment:s,query,lease,frame:this.frame});this.probes++;continue;
    }
    // Allocation failure is not a visibility observation. Keep drawing
    // normally; avoid hammering the driver further in this generation.
    lease.release();s.state='visible';this.budget=0;
   }
   append(s);
  }
  flush();
 }
 report(){return {segments:this.segments,pending:this.pending.length,probes:this.probes,rejected:this.rejected,refinements:this.refinements,omitted:this.omitted,stable:this.stable,estimatedBytes:this.pending.length*QUERY_BYTES_ESTIMATE,disposed:this.disposed};}
 dispose(){if(this.disposed)return;this.invalidate();this.disposed=true;}
}
