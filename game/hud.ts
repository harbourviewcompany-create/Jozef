import {openingChapter} from './chapter.js';
import {landmark,shotScores} from '../packages/world-kernel/valley.js';
import {works,plans,barley,caravan} from '../packages/world-kernel/content.js';
import {marketSite} from '../packages/world-kernel/trade.js';
import {climbTarget} from '../packages/world-kernel/physical.js';
import {site,nearby} from '../packages/world-kernel/founding.js';
import type {PhysicalWorld,ActorId} from '../packages/world-kernel/contracts.js';
type Controls={quest:HTMLElement;inventory:HTMLElement;action:HTMLButtonElement;climbButton:HTMLButtonElement;sell:HTMLButtonElement;project:HTMLButtonElement;chapterTitle:HTMLElement;chapterSupplies:HTMLElement;chapterStatus:HTMLElement;chapterProgress:HTMLProgressElement};
export function createHud(controls:Controls,command:(c:Record<string,unknown>)=>void){
 const {quest,inventory,action,climbButton,sell,project}=controls;
 climbButton.onclick=()=>command({type:'climb'});
 sell.onclick=()=>command({type:'trade',offer:'sell'});
 let actionIntent:Record<string,unknown>|undefined,projectIntent:Record<string,unknown>|undefined;
 action.onclick=()=>{if(!action.hidden&&!action.disabled&&actionIntent)command(actionIntent);};
 project.onclick=()=>{if(!project.hidden&&!project.disabled&&projectIntent)command(projectIntent);};
 return function update(w:PhysicalWorld,actor:ActorId){
 const p=w.entities[actor].position,stock=w.players[actor],target=site(w.seed);
 const chapter=openingChapter(w,actor);
 const status=chapter.next?(chapter.blocker??'Ready · resume and use the action in the world.'):'First Light and first harvest completed.';
 for(const [node,value] of [[controls.chapterTitle,chapter.heading],[controls.chapterSupplies,chapter.supplies],[controls.chapterStatus,status]] as const)if(node.textContent!==value)node.textContent=value;
 if(controls.chapterProgress.value!==chapter.completed)controls.chapterProgress.value=chapter.completed;
 let projectHidden=true,projectDisabled=false,projectLabel=project.textContent;
 let nextProject:Record<string,unknown>|undefined;
 const ledge=climbTarget(w,actor);
 if(climbButton.hidden!==!ledge)climbButton.hidden=!ledge;
 if(ledge&&climbButton.textContent!=='Climb '+(ledge.y-p.y)+' ↑')climbButton.textContent='Climb '+(ledge.y-p.y)+' ↑';
 const stage:NonNullable<PhysicalWorld['beacon']>['stage']|'site'=w.beacon?.stage??'site';
 const lit=stage==='lit';
 const blueprint=plans.get(stage==='site'?'kiln':'light');
 const enough=stock.dirt>=blueprint.cost.dirt&&stock.stone>=blueprint.cost.stone;
 const close=nearby(p,target);
 const dx=target.x-p.x,dz=target.z-p.z;
 const guide=dz?Math.abs(dz)+(dz<0?' north':' south'):Math.abs(dx)>1?Math.abs(dx)+(dx<0?' left':' right'):'Climb to the surface';
 let objective=lit?'First Light · Your beacon shines. You can return from anywhere.':
  !enough?(stage==='site'?'First Light · Mine two brown earth blocks for a kiln ('+stock.dirt+'/2).':'Find a blue stone below the earth to kindle the beacon.'):
  !close?'Reach the gold marker · '+guide:'The valley is waiting for its first light.';
 const actionHidden=!lit&&(!close||!enough);
 if(action.hidden!==actionHidden)action.hidden=actionHidden;
 const actionBlocked=!lit&&!actionHidden&&!!chapter.blocker;
 if(action.disabled!==actionBlocked)action.disabled=actionBlocked;
 if(actionBlocked)objective=chapter.blocker!;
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
  if(!market)objective='Bread for the valley! '+(close?'Invite a stone trader.':'Return home to invite Mira.');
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
  projectDisabled=!projectHidden&&!!chapter.blocker;
  nextProject={type:'settle',plan:next};
  const need=[cost.dirt?cost.dirt+' earth':'',cost.stone?cost.stone+' stone':'',cost.grain?cost.grain+' barley':''].filter(Boolean).join(' and ');
  objective=!village?'Your beacon shines. Build a home for Rowan with '+need+'.':
   village.plan==='cottage'?'Rowan has arrived. Prepare a field with '+need+'.':
   available?'The first harvest is in. Bake bread at the beacon.':
   'Rowan is tending barley · '+village.grain+'/'+cost.grain+' harvested · '+Math.floor(progress*100)+'% grown';
  if(!close&&available&&!feast)objective+=' Return home to continue.';
  if(projectDisabled)objective=chapter.blocker!;
 }
 const mill=village?.mill,field=mill?.pitch;
 if(market){
  const millSite=landmark(w.seed,'mill'),goal=landmark(w.seed,'pitch');
  const next=mill?goal:millSite;
  const guideWest=next.z!==p.z?'Return to the beacon, then follow the west road.':
    Math.abs(next.x-p.x)+' steps '+(next.x<p.x?'west':'east');
  if(!atStall){
   const canUse=mill?nearby(p,goal)&&(!!field||mill.flour>=works.pitch.flour):nearby(p,millSite)&&stock.stone>0;
   projectHidden=!canUse;
   if(!mill){
    if(stock.stone)objective='Raise the windmill · '+guideWest;
    if(nearby(p,millSite)&&stock.stone){
     objective='Build a windmill with one stone. Ellis will grind the barley.';
     projectHidden=false;nextProject={type:'mill'};
     projectLabel='Build mill';
    }
   }else if(!field){
    objective=mill.flour<works.pitch.flour?'Ellis is milling the next harvest · '+mill.flour+'/2 flour for the opening picnic.':
     'Open the football pitch · '+guideWest;
    if(nearby(p,goal)&&mill.flour>=works.pitch.flour){
     objective='Share two sacks of flour at the opening picnic.';
     projectHidden=false;nextProject={type:'pitch'};
     projectLabel='Open pitch';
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
 if(market&&(!field||!nearby(p,landmark(w.seed,'pitch'))))projectDisabled=false;
 projectIntent=projectHidden?undefined:nextProject;
 if(project.hidden!==projectHidden)project.hidden=projectHidden;
 if(project.disabled!==projectDisabled)project.disabled=projectDisabled;
 if(project.textContent!==projectLabel)project.textContent=projectLabel;
 if(quest.textContent!==objective)quest.textContent=objective;
 const resources='Earth '+stock.dirt+' · Stone '+stock.stone+(village?' · Barley '+village.grain:'')+(mill?' · Flour '+mill.flour:'');
 if(inventory.textContent!==resources)inventory.textContent=resources;

 return {target,stage,lit,progress,feast,market,field,dx,dz};
 };
}
