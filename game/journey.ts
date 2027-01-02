import {foodStock,mushroomStock,goatBreeding,rootGarden,gardenYield,chicken,eggStock} from '../packages/world-kernel/survival.js';
import {hasHatchet} from '../packages/world-kernel/woodland.js';
import type {ActorId,PhysicalWorld,Position} from '../packages/world-kernel/contracts.js';
import {nearby,site} from '../packages/world-kernel/founding.js';
import {plans} from '../packages/world-kernel/content.js';
import {valleyDirection} from './valley-guidance.js';
export function chapterProgress(w:PhysicalWorld){
 const stage=w.settlement?.plan;
 return stage==='feast'?5:stage==='field'?4:stage==='cottage'?3:w.beacon?.stage==='lit'?2:w.beacon?1:0;
}
export function firstLightGuide(w:PhysicalWorld,actor:ActorId){
 const p=w.entities[actor].position,beacon=site(w.seed),stock=w.players[actor],completed=chapterProgress(w);
 if(completed>=2)return '';
 const cost=plans.get(completed===0?'kiln':'light').cost;
 const count=completed===0?stock.dirt:stock.stone,required=completed===0?cost.dirt:cost.stone;
 const material=completed===0?'Earth':'Stone';
 return count<required?material+' '+count+'/'+required:
  nearby(p,beacon)?'At the beacon':'Beacon · '+valleyDirection(p,beacon);
}
export function beaconBearing(p:Position,target:Position,yaw:number){
 const x=target.x-p.x,z=target.z-p.z;
 if(!x&&!z)return target.y===p.y?'At the beacon':(target.y>p.y?'↑ ':'↓ ')+'Beacon · '+Math.abs(target.y-p.y)+' levels';
 const angle=Math.atan2(x*Math.sin(yaw)-z*Math.cos(yaw),-x*Math.cos(yaw)-z*Math.sin(yaw));
 const sector=Math.round(angle/(Math.PI/4));
 const arrow=['↑','↗','→','↘','↓','↙','←','↖'][((sector%8)+8)%8];
 return arrow+' Beacon · '+(Math.abs(x)+Math.abs(z))+' blocks';
}
export function gameplayFeedback(before:PhysicalWorld,after:PhysicalWorld,actor:ActorId):string{
 if((after.settlement?.herdCare?.fed??0)>(before.settlement?.herdCare?.fed??0))return 'Rowan fed the herd · milk in 12s';
 if(after.revision<=before.revision)return '';
 const a=chapterProgress(before),b=chapterProgress(after);
 if(b>a)return ['','Kiln built!','Beacon lit!','Rowan has a home!','Barley planted!','First bread shared!'][b]??'';
 const previous=before.settlement,current=after.settlement;
 if((previous?.herdCare?.enabled??false)!==(current?.herdCare?.enabled??false))return current?.herdCare?.enabled?'Rowan assigned to herd care':'Rowan herd care paused';
 if(!previous?.market&&current?.market)return 'Mira has arrived!';
 if(!previous?.mill&&current?.mill)return 'Windmill built!';
 if(!previous?.mill?.pitch&&current?.mill?.pitch)return 'Football pitch opened!';
 if((current?.mill?.pitch?.scores[actor].attempts??0)>(previous?.mill?.pitch?.scores[actor].attempts??0))return 'Shot taken!';
 if(!hasHatchet(before,actor)&&hasHatchet(after,actor))return 'Stone hatchet crafted!';
 const wood=(after.woodland?.wood[actor]??0)-(before.woodland?.wood[actor]??0);
 if(wood>0)return '+'+wood+' wood';
 if(after.survival!==before.survival){
  const a=foodStock(before.survival,actor),b=foodStock(after.survival,actor);
  const prior=before.survival&&before.survival.version!==1?before.survival.nutrition[actor]:undefined,meal=after.survival&&after.survival.version!==1?after.survival.nutrition[actor]:undefined;
  if((meal?.berriesEaten??0)>(prior?.berriesEaten??0))return 'Berries eaten · nourished';
  if((meal?.rationsEaten??0)>(prior?.rationsEaten??0))return 'Ration eaten · nourished';
  const oldBird=chicken(before.survival,actor),bird=chicken(after.survival,actor);
  if(bird&&!oldBird)return 'Chicken domesticated!';
  if(bird&&oldBird&&bird.feeds>oldBird.feeds)return 'Chicken fed · egg in 10s';
  if(bird&&oldBird&&bird.eggMeals>oldBird.eggMeals)return 'Egg meal prepared · +1 ration';
  if(eggStock(after.survival,actor)>eggStock(before.survival,actor))return '+1 egg';
  if(b.berries>a.berries)return '+1 berries';
  const priorGarden=rootGarden(before.survival,actor),garden=rootGarden(after.survival,actor);
  if((garden?.harvests??0)>(priorGarden?.harvests??0))return 'Garden harvested · +'+gardenYield+' roots';
  if(garden?.plantedAt!==null&&garden?.plantedAt!==undefined&&(priorGarden?.plantedAt??null)===null)return 'Garden planted · roots in 20s';
  if(b.roots>a.roots)return '+1 roots';
  if(mushroomStock(after.survival,actor)>mushroomStock(before.survival,actor))return '+1 mushrooms';
  if((after.survival?.version===4||after.survival?.version===5||after.survival?.version===6)&&after.survival.pantry[actor].stews>((before.survival?.version===4||before.survival?.version===5||before.survival?.version===6)?before.survival.pantry[actor].stews:0))return 'Mushroom stew prepared · +1 ration';
  if(b.rations>a.rations)return 'Ration prepared!';
  if(goatBreeding(after.survival)&&!goatBreeding(before.survival))return 'Goat nursery started · kid in 20s';
  if(b.goats>a.goats)return 'Goat domesticated!';
  if((after.survival?.feeds??0)>(before.survival?.feeds??0))return 'Goat fed · milk in 12s';
 }
 if(previous&&current&&current.harvests>previous.harvests){
  const grain=current.grain-previous.grain,flour=(current.mill?.flour??0)-(previous.mill?.flour??0);
  if(grain>0)return 'Barley harvested · +'+grain+' shared barley';
  if(flour>0)return 'Barley milled · +'+flour+' shared flour';
 }
 const old=before.players[actor],next=after.players[actor];
 return (['dirt','stone'] as const).filter(m=>next[m]>old[m]).map(m=>'+'+(next[m]-old[m])+' '+(m==='dirt'?'earth':'stone')).join(' · ');
}
