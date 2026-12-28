// Founding Valley's first chapter is a read-only projection of canonical state.
// No secondary quest flags, resource ledger, timers, or reward mutations.
import {plans} from '../packages/world-kernel/content.js';
import {foundingBlocker} from '../packages/world-kernel/founding.js';
import {settlementBlocker} from '../packages/world-kernel/settlement.js';
import type {ActorId,PhysicalWorld} from '../packages/world-kernel/contracts.js';
const sequence=['kiln','light','cottage','field','feast'] as const;
export type ChapterStep=typeof sequence[number];
export function openingChapter(w:PhysicalWorld,actor:ActorId){
 const completed=w.settlement?.plan==='feast'?5:w.settlement?.plan==='field'?4:w.settlement?.plan==='cottage'?3:w.beacon?.stage==='lit'?2:w.beacon?.stage==='kiln'?1:0;
 const next=completed===5?undefined:sequence[completed];
 if(!next)return {completed,next,heading:'Founding Valley · First harvest complete',supplies:'Trade with Mira and explore the west road.',blocker:undefined};
 const recipe=plans.get(next),stock=w.players[actor];
 const values={dirt:stock.dirt,stone:stock.stone,grain:w.settlement?.grain??0};
 const names={dirt:'Earth',stone:'Stone',grain:'Barley (shared)'};
 const supplies=(['dirt','stone','grain'] as const).filter(k=>recipe.cost[k]>0).map(k=>names[k]+' '+values[k]+'/'+recipe.cost[k]).join(' · ');
 const blocker=next==='kiln'||next==='light'?foundingBlocker(w,actor,next==='kiln'?'found':'light'):settlementBlocker(w,actor,next);
 return {completed,next,heading:recipe.label,supplies,blocker};
}
