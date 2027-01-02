import {missingMaterials,valleyDirection} from './valley-guidance.js';
import {landmark,shotScores,valleyProjectObstruction} from '../packages/world-kernel/valley.js';
import {works,plans,barley,caravan} from '../packages/world-kernel/content.js';
import {marketSite,marketObstruction} from '../packages/world-kernel/trade.js';
import {climbTarget} from '../packages/world-kernel/physical.js';
import {constructionObstruction} from '../packages/world-kernel/settlement.js';
import {site,nearby,kilnObstruction} from '../packages/world-kernel/founding.js';
import {foodStock,mushroomStock,eggStock} from '../packages/world-kernel/survival.js';
import type {PhysicalWorld,ActorId} from '../packages/world-kernel/contracts.js';
// The climb hint depends on terrain and collision bodies, not the clock.
 // Reuse one proof only across identical immutable terrain/entity directories.
 // No cached value authorizes movement: the command gateway checks again.
export function createClimbHint(compute=climbTarget){
 let last:{world:PhysicalWorld;actor:ActorId;value:ReturnType<typeof climbTarget>}|undefined;
 return (w:PhysicalWorld,actor:ActorId)=>{
  const prior=last?.world;
  if(last?.actor===actor&&prior&&prior.seed===w.seed&&prior.generator===w.generator&&prior.version===w.version&&
   (prior.version===2?prior.chunks:prior.edits)===(w.version===2?w.chunks:w.edits)&&prior.entities===w.entities)return last.value;
  const value=compute(w,actor);last={world:w,actor,value};return value;
 };
}
type Controls={quest:HTMLElement;inventory:HTMLElement;action:HTMLButtonElement;climbButton:HTMLButtonElement;sell:HTMLButtonElement;project:HTMLButtonElement};
export function createHud(controls:Controls,command:(c:Record<string,unknown>)=>void){
 const {quest,inventory,action,climbButton,sell,project}=controls;
 climbButton.onclick=()=>command({type:'climb'});
 sell.onclick=()=>command({type:'trade',offer:'sell'});
 let actionIntent:Record<string,unknown>|undefined,projectIntent:Record<string,unknown>|undefined;
 const climbHint=createClimbHint();
 let survivalStock:PhysicalWorld['survival'],survivalActor:ActorId|undefined,supplies='';
 action.onclick=()=>{if(!action.hidden&&!action.disabled&&actionIntent)command(actionIntent);};
 project.onclick=()=>{if(!project.hidden&&!project.disabled&&projectIntent)command(projectIntent);};
 return function update(w:PhysicalWorld,actor:ActorId){
 const p=w.entities[actor].position,stock=w.players[actor],target=site(w.seed);
 let projectHidden=true,projectDisabled=false,projectLabel=project.textContent;
 let nextProject:Record<string,unknown>|undefined;
 const ledge=climbHint(w,actor);
 if(climbButton.hidden!==!ledge)climbButton.hidden=!ledge;
 if(ledge&&climbButton.textContent!=='Climb '+(ledge.y-p.y)+' ↑')climbButton.textContent='Climb '+(ledge.y-p.y)+' ↑';
 const stage:NonNullable<PhysicalWorld['beacon']>['stage']|'site'=w.beacon?.stage??'site';
 const lit=stage==='lit';
 const blueprint=plans.get(stage==='site'?'kiln':'light');
 const enough=stock.dirt>=blueprint.cost.dirt&&stock.stone>=blueprint.cost.stone;
 const close=nearby(p,target);
 const dx=target.x-p.x,dz=target.z-p.z;
 const guide=valleyDirection(p,target);
 let objective=lit?'First Light · Your beacon shines. You can return from anywhere.':
  !enough?(stage==='site'?(w.generator===2?'First Light · Select Mine and gather two earth for a kiln.':'First Light · Mine two brown earth blocks for a kiln.'):(w.generator===2?'Collect a grey boulder to kindle the beacon.':'Find a blue stone below the earth to kindle the beacon.')):
  !close?'Reach the gold marker · '+guide:'The valley is waiting for its first light.';
 const blockedKiln=stage==='site'&&close&&enough?kilnObstruction(w):undefined;
 if(blockedKiln)objective=blockedKiln==='foundation'?'Build a block under the gold marker.':'Clear the two spaces above the gold marker.';
 const actionHidden=!lit&&(!close||!enough);
 if(action.disabled!==!!blockedKiln)action.disabled=!!blockedKiln;
 if(action.hidden!==actionHidden)action.hidden=actionHidden;
 const label=lit?'Return home':blueprint.label;
 if(action.textContent!==label)action.textContent=label;
 actionIntent={type:lit?'home':stage==='site'?'found':'light'};
 const village=w.settlement;
 const progress=village?(village.grain===barley.capacity?1:village.progress/barley.ticks):0;
 const feast=village?.plan==='feast';
 const market=village?.market;
 const rate=caravan.barleyPerStone;
 const stall=marketSite(w.seed),atStall=nearby(p,stall);
 const sellHidden=!village||!market||!atStall||stock.stone<1||market.grain<rate||village.grain+rate>barley.capacity;
 if(sell.hidden!==sellHidden)sell.hidden=sellHidden;
 if(!lit)projectHidden=true;
 if(feast&&village){
  const button=market?'Buy stone':'Invite Mira';
  if(!market||atStall){
   projectLabel=button;
   projectHidden=market?market.stone===0||village.grain<rate:!close;
  }
  nextProject={type:'trade',offer:market?'buy':'invite'};
  if(!market){
   objective='Bread for the valley! '+(close?'Invite a stone trader.':'Return home to invite Mira.');
   if(close){const blocked=marketObstruction(w);if(blocked){projectDisabled=true;objective='Bread for the valley! Restore Mira’s trading site · '+valleyDirection(p,blocked);}}
  }
  else if(!atStall){
   const offset=stall.x-p.x;
   const way=stall.z!==p.z?Math.abs(p.z-stall.z)+(p.z>stall.z?' north':' south'):
    Math.abs(offset)>1?Math.abs(offset)+(offset<0?' west':' east'):'Climb to the surface';
   objective='Meet Mira by the striped cart · '+way;
  }else objective='Mira · '+market.stone+' stone in stock · '+rate+' barley per stone'+
   (village.grain<rate?' · Waiting for harvest':'');
 }else if(lit){
  const next=!village?'cottage':village.plan==='cottage'?'field':'feast';
  const recipe=plans.get(next);
  const cost=recipe.cost;
  const available=stock.dirt>=cost.dirt&&stock.stone>=cost.stone&&(village?.grain??0)>=cost.grain;
  projectLabel=recipe.label;
  projectHidden=feast||!close||!available;
  nextProject={type:'settle',plan:next};
  const need=missingMaterials(cost,{...stock,grain:village?.grain??0});
  objective=!village?(available?'Your beacon shines. Build a home for Rowan.':'Your beacon shines. Gather '+need+' to build Rowan’s home.'):
   village.plan==='cottage'?(available?'Rowan has arrived. Plant barley.':'Gather '+need+' to plant barley.'):
   available?'The first harvest is in. Bake bread at the beacon.':
   'Rowan is tending barley · '+village.grain+'/'+cost.grain+' harvested · '+Math.floor(progress*100)+'% grown';
  if(!close&&available&&!feast)objective+=' Return home to continue.';
  if(close&&available){
   const blocked=constructionObstruction(w,next);
   if(blocked){
    projectDisabled=true;
    objective='Clear two spaces above solid ground at the building site · '+valleyDirection(p,blocked);
   }
  }
 }
 const mill=village?.mill,field=mill?.pitch;
 if(market){
  const millSite=landmark(w.seed,'mill'),goal=landmark(w.seed,'pitch');
  const next=mill?goal:millSite;
  const guideWest=next.z!==p.z?'Return to the beacon, then follow the west road.':
    Math.abs(next.x-p.x)+' steps '+(next.x<p.x?'west':'east');
  // The stall and mill interaction radii overlap. Keep the mill accessible
  // when the player has the stone required for construction.
  if(!atStall||(!mill&&stock.stone>=works.mill.stone&&nearby(p,millSite))){
   const canUse=mill?nearby(p,goal)&&(!!field||mill.flour>=works.pitch.flour):nearby(p,millSite)&&stock.stone>0;
   projectHidden=!canUse;
   if(!mill){
    if(stock.stone)objective='Raise the windmill · '+guideWest;
    if(nearby(p,millSite)&&stock.stone){
     objective='Build a windmill with one stone. Ellis will grind the barley.';
     projectHidden=false;nextProject={type:'mill'};
     projectLabel='Build mill';
     const blocked=valleyProjectObstruction(w,'mill');if(blocked){projectDisabled=true;objective='Clear the mill site · '+valleyDirection(p,blocked);}
    }
   }else if(!field){
    objective=mill.flour<works.pitch.flour?'Ellis is milling the next harvest · '+mill.flour+'/2 flour for the opening picnic.':
     'Open the football pitch · '+guideWest;
    if(nearby(p,goal)&&mill.flour>=works.pitch.flour){
     objective='Share two sacks of flour at the opening picnic.';
     projectHidden=false;nextProject={type:'pitch'};
     projectLabel='Open pitch';
     const blocked=valleyProjectObstruction(w,'pitch');if(blocked){projectDisabled=true;objective='Clear the football site · '+valleyDirection(p,blocked);}
    }
   }else if(nearby(p,goal)){
    const score=field.scores[actor];
    const last=score.last;
    const playing=last!==undefined&&w.clock-last<20;
    const outcome=last===undefined?'Shoot down the middle when the keeper moves aside.':
      playing&&w.clock-last<12?'In flight…':shotScores(last)?'Goal!':'Saved!';
    objective=outcome+' · '+score.goals+'/'+score.attempts+' · Best streak '+score.best;
    projectHidden=false;projectDisabled=playing;nextProject={type:'kick'};
    projectLabel='Shoot';
   }else objective='Valley football · '+guideWest;
  }else if(stock.stone&&!mill)objective+=' · Walk west to build a mill.';
 }
 
 projectIntent=projectHidden?undefined:nextProject;
 if(project.hidden!==projectHidden)project.hidden=projectHidden;
 if(project.disabled!==projectDisabled)project.disabled=projectDisabled;
 if(project.textContent!==projectLabel)project.textContent=projectLabel;
 if(quest.textContent!==objective)quest.textContent=objective;
 if(survivalStock!==w.survival||survivalActor!==actor){
 survivalStock=w.survival;survivalActor=actor;
 const food=w.generator===2&&w.survival?foodStock(w.survival,actor):undefined;
 supplies=food?([['Berries',food.berries],['Roots',food.roots],['Mushrooms',mushroomStock(w.survival,actor)],['Rations',food.rations],['Milk',food.milk],['Eggs',eggStock(w.survival,actor)]] as const).filter(([,n])=>n>0).map(([name,n])=>name+' '+n).join(' · '):'';
 }
 const resources='Earth '+stock.dirt+' · Stone '+stock.stone+(w.generator===2?' · Wood '+(w.woodland?.wood[actor]??0):'')+(village?' · Barley '+village.grain:'')+(mill?' · Flour '+mill.flour:'')+(supplies?' · '+supplies:'');
 if(inventory.textContent!==resources)inventory.textContent=resources;

 return {target,stage,lit,progress,feast,market,field,dx,dz};
 };
}
