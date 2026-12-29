import type {ActorId,Command,PhysicalWorld,Position,Score,Settlement} from './contracts.js';
import {entity} from './entities.js';
import {nextRevision,resourceQuantity} from './domain.js';
import {nearby,site} from './founding.js';
import {elevation} from './geography.js';
import {voxel} from './index.js';
import {works} from './content.js';

export function landmark(seed:number,id:keyof typeof works):Position{
 const x=site(seed).x+works[id].offset;
 return {x,y:elevation(seed,x,0)+1,z:0};
}
export function additions(seed:number,pitch:boolean){
 return [entity('mill','building',landmark(seed,'mill')),entity('ellis','citizen',landmark(seed,'ellis')),
  ...(pitch?[entity('pitch','building',landmark(seed,'pitch'))]:[])];
}
// Existing fixed-site footprint validation, exposed as read-only guidance.
export function valleyProjectObstruction(w:PhysicalWorld,project:'mill'|'pitch'):Position|undefined{
 for(const e of additions(w.seed,project==='pitch')){
  const p=e.position;
  if(!voxel(w,{...p,y:p.y-1})||voxel(w,p)||voxel(w,{...p,y:p.y+1}))return p;
 }
 return undefined;
}
const zero=resourceQuantity(0);
const blank:Score={attempts:zero,goals:zero,streak:zero,best:zero};
// Deterministic keeper shuttle. Shots cross the line after 12 simulation ticks.
export const flight=12;
export function keeper(clock:number){return Math.abs(clock%100-50)-25;}
export function shotScores(clock:number){return Math.abs(keeper(clock+flight))>10;}
export function volley(w:PhysicalWorld,c:Extract<Command,{type:'mill'|'pitch'|'kick'}>):PhysicalWorld{
 const fp=JSON.stringify([c.type,c.actor,c.revision]);
 if(Object.hasOwn(w.receipts,c.id)){
  if(w.receipts[c.id]!==fp)throw Error('Command ID conflict');
  return w;
 }
 if(c.revision!==w.revision)throw Error('Stale valley command');
 const s=w.settlement;
 if(!s?.market||s.plan!=='feast')throw Error('Open the west road first');
 const pos=w.entities[c.actor].position,stock=w.players[c.actor];
 const next={...w,revision:nextRevision(w.revision),receipts:{...w.receipts,[c.id]:fp}};
 if(c.type==='kick'){
  const mill=s.mill,pitch=mill?.pitch;
  if(!mill||!pitch||!nearby(pos,landmark(w.seed,'pitch')))throw Error('Approach the goal');
  const previous=pitch.scores[c.actor];
  if(previous.last!==undefined&&w.clock-previous.last<20)throw Error('Ball still in play');
  const goal=shotScores(w.clock);
  const streak=resourceQuantity(goal?previous.streak+1:0);
  const score:Score={attempts:resourceQuantity(previous.attempts+1),goals:resourceQuantity(previous.goals+Number(goal)),
   streak,best:resourceQuantity(Math.max(previous.best,streak)),last:w.clock};
  const scores:Record<ActorId,Score>={...pitch.scores,[c.actor]:score};
  return {...next,settlement:{...s,mill:{...mill,pitch:{...pitch,scores}}}};
 }
 const opening=c.type==='pitch';
 if(!nearby(pos,landmark(w.seed,c.type)))throw Error('Move closer to the site');
 if(opening?(!s.mill||s.mill.pitch||s.mill.flour<works.pitch.flour):!!s.mill)throw Error('Project unavailable');
 const cost=works[c.type].stone;
 if(stock.stone<cost)throw Error('Gather stone first');
 const blocked=valleyProjectObstruction(w,c.type);
 if(blocked)throw Error('Restore ground at x '+blocked.x+', y '+(blocked.y-1)+' and clear the two spaces above');
 const entities={...w.entities};
 for(const e of additions(w.seed,opening))entities[e.id]=e;
 const mill:NonNullable<Settlement['mill']>=s.mill?
  {...s.mill,flour:resourceQuantity(s.mill.flour-works.pitch.flour),
   pitch:{opened:w.clock,scores:{p1:blank,p2:blank}}}:
  {version:1,built:w.clock,flour:zero};
 return {...next,entities,settlement:{...s,mill},players:{...w.players,[c.actor]:{...stock,stone:resourceQuantity(stock.stone-cost)}}};
}
