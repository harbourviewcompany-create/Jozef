import {caravan,works} from '../packages/world-kernel/content.js';
import {site,nearby} from '../packages/world-kernel/founding.js';
import {marketSite,marketObstruction} from '../packages/world-kernel/trade.js';
import {landmark,valleyProjectObstruction} from '../packages/world-kernel/valley.js';
import type {ActorId,PhysicalWorld} from '../packages/world-kernel/contracts.js';
import {valleyDirection} from './valley-guidance.js';
const names=['Mira invited','Windmill built','Football pitch opened','First shot taken'] as const;
export function westRoadJournal(w:PhysicalWorld,actor:ActorId){
 const v=w.settlement;if(v?.plan!=='feast')return;
 const mill=v.mill,pitch=mill?.pitch,stock=w.players[actor],p=w.entities[actor].position;
 const totalShots=(pitch?.scores.p1.attempts??0)+(pitch?.scores.p2.attempts??0);
 const completed=totalShots>0?4:pitch?3:mill?2:v.market?1:0;
 const personalShots=pitch?.scores[actor].attempts??0;
 const milestones=names.map((name,index)=>({name,done:index<completed}));
 let guide:string;
 if(completed===0){
  const obstruction=marketObstruction(w);
  guide=obstruction?'Restore the trading site · '+valleyDirection(p,obstruction):
   nearby(p,site(w.seed))?'Invite Mira from the beacon.':'Return home to invite Mira · '+valleyDirection(p,site(w.seed));
 }else if(completed===1){
  const blocked=valleyProjectObstruction(w,'mill');
  if(blocked)guide='Clear solid ground at the mill site · '+valleyDirection(p,blocked);
  else if(stock.stone<works.mill.stone){
   const m=v.market!;
   guide=m.stone<1?'Mine one stone to build the mill.':
    v.grain<caravan.barleyPerStone?'Gather '+(caravan.barleyPerStone-v.grain)+' more barley for Mira, or mine a stone.':
     'Trade '+caravan.barleyPerStone+' barley for a stone · '+valleyDirection(p,marketSite(w.seed));
  }else guide='Build the windmill with one stone · '+valleyDirection(p,landmark(w.seed,'mill'));
 }else if(completed===2){
  const blocked=valleyProjectObstruction(w,'pitch');
  guide=blocked?'Clear the football site · '+valleyDirection(p,blocked):
   mill!.flour<works.pitch.flour?'Ellis is milling flour · '+mill!.flour+'/'+works.pitch.flour:
    'Open the football pitch with two flour · '+valleyDirection(p,landmark(w.seed,'pitch'));
 }else if(completed===3)guide='Take a first shot with your family · '+valleyDirection(p,landmark(w.seed,'pitch'));
 else guide='The valley is yours. Keep building, farming, exploring and playing football.';
 return {completed,complete:completed===4,milestones,guide,personalShots,totalShots};
}
