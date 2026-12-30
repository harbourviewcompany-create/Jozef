import {caravan,works} from '../packages/world-kernel/content.js';
import {site,nearby} from '../packages/world-kernel/founding.js';
import {marketSite,marketObstruction} from '../packages/world-kernel/trade.js';
import {landmark,valleyProjectObstruction} from '../packages/world-kernel/valley.js';
import type {ActorId,PhysicalWorld} from '../packages/world-kernel/contracts.js';
import {valleyDirection} from './valley-guidance.js';
export type RoadActionId='invite-mira'|'buy-mill-stone'|'build-mill'|'open-pitch'|'take-shot';
type RoadIntent={type:'trade';offer:'invite'|'buy'}|{type:'mill'|'pitch'|'kick'};
type RoadAction={id:RoadActionId;label:string;cost:string;ready:boolean;intent:RoadIntent};
const names=['Mira invited','Windmill built','Football pitch opened','First shot taken'] as const;
export function westRoadJournal(w:PhysicalWorld,actor:ActorId){
 const v=w.settlement;if(v?.plan!=='feast')return;
 const mill=v.mill,pitch=mill?.pitch,stock=w.players[actor],p=w.entities[actor].position;
 const totalShots=(pitch?.scores.p1.attempts??0)+(pitch?.scores.p2.attempts??0);
 const completed=totalShots>0?4:pitch?3:mill?2:v.market?1:0;
 const personalShots=pitch?.scores[actor].attempts??0;
 const milestones=names.map((name,index)=>({name,done:index<completed}));
 let guide:string;
 let action:RoadAction;
 if(completed===0){
  const obstruction=marketObstruction(w);
  action={id:'invite-mira',label:'Invite Mira',cost:'No materials required',ready:!obstruction&&nearby(p,site(w.seed)),intent:{type:'trade',offer:'invite'}};
  guide=obstruction?'Restore the trading site · '+valleyDirection(p,obstruction):
   nearby(p,site(w.seed))?'Invite Mira from the beacon.':'Return home to invite Mira · '+valleyDirection(p,site(w.seed));
 }else if(completed===1){
  const blocked=valleyProjectObstruction(w,'mill');
  const market=v.market!;
  action=stock.stone<works.mill.stone&&market.stone>0?
   {id:'buy-mill-stone',label:'Buy stone from Mira',cost:'Shared barley '+v.grain+'/'+caravan.barleyPerStone+' · Mira’s stone '+market.stone,ready:nearby(p,marketSite(w.seed))&&v.grain>=caravan.barleyPerStone,intent:{type:'trade',offer:'buy'}}:
   {id:'build-mill',label:'Build windmill',cost:'Personal stone '+stock.stone+'/'+works.mill.stone,ready:stock.stone>=works.mill.stone&&!blocked&&nearby(p,landmark(w.seed,'mill')),intent:{type:'mill'}};
  if(stock.stone<works.mill.stone){
   const m=v.market!;
   guide=m.stone<1?'Mine one stone to build the mill.':
    v.grain<caravan.barleyPerStone?'Gather '+(caravan.barleyPerStone-v.grain)+' more barley for Mira, or mine a stone. Resume to let the crop grow.':
     'Trade '+caravan.barleyPerStone+' barley for a stone · '+valleyDirection(p,marketSite(w.seed));
  }else if(blocked)guide='Clear solid ground at the mill site · '+valleyDirection(p,blocked);
  else guide='Build the windmill with one stone · '+valleyDirection(p,landmark(w.seed,'mill'));
 }else if(completed===2){
  const blocked=valleyProjectObstruction(w,'pitch');
  action={id:'open-pitch',label:'Open football pitch',cost:'Shared flour '+mill!.flour+'/'+works.pitch.flour,ready:!blocked&&mill!.flour>=works.pitch.flour&&nearby(p,landmark(w.seed,'pitch')),intent:{type:'pitch'}};
  guide=blocked?'Clear the football site · '+valleyDirection(p,blocked):
   mill!.flour<works.pitch.flour?'Ellis is milling flour · '+mill!.flour+'/'+works.pitch.flour+' · Resume to continue milling.':
    'Open the football pitch with two flour · '+valleyDirection(p,landmark(w.seed,'pitch'));
 }else{
  const goal=landmark(w.seed,'pitch'),last=pitch!.scores[actor].last;
  const cooling=last!==undefined&&w.clock-last<20,close=nearby(p,goal);
  action={id:'take-shot',label:'Shoot',cost:'No materials required',ready:close&&!cooling,intent:{type:'kick'}};
  guide=cooling?'Ball still in play. Resume and wait for the next shot.':completed===3?
   'Take a first shot with your family · '+valleyDirection(p,goal):
   close?'Keep playing football together.':'The valley is yours. Keep building, farming, exploring and playing football · '+valleyDirection(p,goal);
 }
 return {completed,complete:completed===4,milestones,guide,personalShots,totalShots,action};
}
