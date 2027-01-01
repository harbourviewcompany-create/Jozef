import {canCraftHatchet,hasHatchet} from '../packages/world-kernel/woodland.js';
import {plans} from '../packages/world-kernel/content.js';
import {site,nearby,kilnObstruction} from '../packages/world-kernel/founding.js';
import {constructionObstruction,plot} from '../packages/world-kernel/settlement.js';
import type {ActorId,PhysicalWorld,Position} from '../packages/world-kernel/contracts.js';
import {createRecipeIngredients,recipeIngredients} from './recipe-ingredients.js';
import {missingMaterials,valleyDirection} from './valley-guidance.js';
import {chapterProgress} from './journey.js';
import {westRoadJournal,type RoadActionId} from './west-road-journal.js';

const ids=['kiln','light','cottage','field','feast'] as const;
export type RecipeId=typeof ids[number];
const names=['Kiln built','Beacon lit','Home for Rowan','Barley planted','First bread'] as const;
type Intent={type:'craft-hatchet'}|{type:'found'|'light'}|{type:'settle';plan:'cottage'|'field'|'feast'}|{type:'trade';offer:'invite'|'buy'}|{type:'mill'|'pitch'|'kick'};
const labels={dirt:'Earth',stone:'Stone',grain:'Barley'} as const;
export function chapterJournal(w:PhysicalWorld,actor:ActorId){
 const village=w.settlement,stock=w.players[actor],p=w.entities[actor].position,beacon=site(w.seed);
 // All milestones are projections of the durable world, not a parallel quest save.
 const completed=chapterProgress(w);
 const milestones=names.map((name,index)=>({name,done:index<completed}));
 const inventory='Personal · Earth '+stock.dirt+' · Stone '+stock.stone+(w.generator===2?' · Wood '+(w.woodland?.wood[actor]??0):'')+
  ' | Shared · Barley '+(village?.grain??0)+' · Flour '+(village?.mill?.flour??0);
 if(completed===5)return {completed,milestones,inventory,recipe:undefined};
 const id=ids[completed];
 const blueprint=plans.get(id);
 const quantities={...stock,grain:village?.grain??0};
 const missing=missingMaterials(blueprint.cost,quantities);
 const ingredients=recipeIngredients(blueprint.cost,quantities);
 const cost=(['dirt','stone','grain'] as const).filter(key=>blueprint.cost[key]>0)
  .map(key=>labels[key]+' '+quantities[key]+'/'+blueprint.cost[key]).join(' · ');
 const location:Position=id==='cottage'||id==='field'?plot(w.seed,id):beacon;
 const obstructed=id==='kiln'?kilnObstruction(w):id==='cottage'||id==='field'||id==='feast'?constructionObstruction(w,id):undefined;
 const close=nearby(p,beacon);
 const issue=obstructed==='foundation'?'Restore the foundation beneath the gold marker.':
  obstructed==='clearance'?'Clear the two spaces above the gold marker.':
  obstructed?'Clear two spaces above solid ground · '+valleyDirection(p,obstructed):
  missing?'Gather '+missing+'.':!close?'Reach the beacon · '+valleyDirection(p,beacon):'Ready at the beacon.';
 const intent:Intent=id==='kiln'?{type:'found'}:id==='light'?{type:'light'}:{type:'settle',plan:id};
 return {completed,milestones,inventory,recipe:{id,label:blueprint.label,cost,ingredients,site:'Site · '+valleyDirection(p,location),
  issue,ready:!missing&&close&&!obstructed,intent}};
}
// A displayed action is an explicit identity, not permission to execute
// whatever happens to be the next recipe at the moment of activation.
export type JournalSelection=Readonly<{actor:ActorId;id:RecipeId|RoadActionId|'hatchet'}>;
export function resolveJournalSelection(w:PhysicalWorld,actor:ActorId,selection:JournalSelection):Intent|undefined{
 if(actor!==selection.actor)return;
 if(selection.id==='hatchet')return canCraftHatchet(w,actor)?{type:'craft-hatchet'}:undefined;
 const recipe=chapterJournal(w,actor).recipe;
 if(recipe?.ready&&recipe.id===selection.id)return recipe.intent;
 const road=westRoadJournal(w,actor)?.action;
 if(road?.ready&&road.id===selection.id)return road.intent;
 return undefined;
}
export function createChapterJournal(panel:HTMLElement,onCraft:(selection:JournalSelection)=>void){
 function get<T extends HTMLElement>(selector:string):T{
  const element=panel.querySelector<T>(selector);
  if(!element)throw Error('Missing journal element '+selector);
  return element;
 }
 const hatchet=get<HTMLButtonElement>('#journal-hatchet'),hatchetRecipe=get('#journal-hatchet-recipe');
 let hatchetSelection:JournalSelection|undefined,hatchetPressed:JournalSelection|undefined;
 hatchet.onpointerdown=e=>{if(e.isPrimary)hatchetPressed=hatchetSelection;};
 hatchet.onpointercancel=hatchet.onblur=()=>{hatchetPressed=undefined;};
 hatchet.onclick=e=>{const selection=e.detail>0?hatchetPressed:hatchetSelection;hatchetPressed=undefined;if(selection&&!hatchet.hidden&&!hatchet.disabled)onCraft(selection);};
 const stock=get('#hud-stock'),progress=get('#journal-progress'),next=get('#journal-recipe'),
  cost=get('#journal-cost'),siteLabel=get('#journal-site'),status=get('#journal-readiness'),
  craft=get<HTMLButtonElement>('#journal-craft');
 const craftingTitle=get('#journal-crafting-title'),craftingProject=get('#journal-project');
 const updateIngredients=createRecipeIngredients(get('#journal-materials'));
 const steps=Array.from(panel.querySelectorAll<HTMLElement>('#journal-steps li'));
 const road=get('#journal-road'),roadProgress=get('#journal-road-progress'),
  roadNext=get('#journal-road-next'),roadSteps=Array.from(panel.querySelectorAll<HTMLElement>('#journal-road-steps li')),
  roadFinale=get('#journal-finale'),roadStats=get('#journal-finale-stats');
 const roadAction=get<HTMLButtonElement>('#journal-road-action'),roadCost=get('#journal-road-cost');
 let displayed:JournalSelection|undefined,pressed:JournalSelection|undefined;
 craft.onpointerdown=e=>{if(e.isPrimary)pressed=displayed;};
 craft.onpointercancel=()=>{pressed=undefined;};
 craft.onblur=()=>{pressed=undefined;};
 const set=(element:HTMLElement,value:string)=>{if(element.textContent!==value)element.textContent=value;};
 craft.onclick=e=>{
  const selection=e.detail>0?pressed:displayed;pressed=undefined;
  if(selection&&!craft.hidden&&!craft.disabled)onCraft(selection);
 };
 let roadDisplayed:JournalSelection|undefined,roadPressed:JournalSelection|undefined;
 roadAction.onpointerdown=e=>{if(e.isPrimary)roadPressed=roadDisplayed;};
 roadAction.onpointercancel=roadAction.onblur=()=>{roadPressed=undefined;};
 roadAction.onclick=e=>{
  const selection=e.detail>0?roadPressed:roadDisplayed;roadPressed=undefined;
  if(selection&&!roadAction.hidden&&!roadAction.disabled)onCraft(selection);
 };
 return function update(w:PhysicalWorld,actor:ActorId){
  const model=chapterJournal(w,actor),recipe=model.recipe;
  set(stock,model.inventory);
  if(hatchetRecipe.hidden!==(w.generator!==2))hatchetRecipe.hidden=w.generator!==2;
  const equipped=hasHatchet(w,actor),ready=canCraftHatchet(w,actor);
  hatchetSelection=ready?{actor,id:'hatchet'}:undefined;
  if(hatchet.disabled!==!ready)hatchet.disabled=!ready;
  set(hatchet,equipped?'Stone hatchet equipped · +2 wood':w.woodland?.version===1?'Renew forest growth first':'Craft stone hatchet · 1 wood + 1 stone');
  set(progress,model.completed+'/5 · '+(recipe?'First Light and settlement':'First bread shared — valley established'));
  model.milestones.forEach((step,index)=>{const li=steps[index];if(li){set(li,(step.done?'✓ ':index===model.completed?'→ ':'○ ')+step.name);const state=step.done?'complete':index===model.completed?'current':'locked';if(li.dataset['state']!==state)li.dataset['state']=state;}});
  displayed=recipe?.ready?{actor,id:recipe.id}:undefined;
  set(next,recipe?.label??'Continue exploring the valley');
  set(cost,recipe?.cost??'');
  updateIngredients(recipe?.ingredients??[]);
  set(siteLabel,recipe?.site??'');
  set(status,recipe?.issue??'First Light complete. Follow the West Road to finish the valley.');
  set(craft,recipe?'Make: '+recipe.label:'Make recipe');
  const western=westRoadJournal(w,actor);
  if(road.hidden!==!western)road.hidden=!western;
  const complete=western?.complete===true;
  if(roadFinale.hidden!==!complete)roadFinale.hidden=!complete;
  if(craftingTitle.hidden!==!recipe)craftingTitle.hidden=!recipe;
  if(craftingProject.hidden!==!recipe)craftingProject.hidden=!recipe;
  roadDisplayed=western?.action.ready?{actor,id:western.action.id}:undefined;
  if(roadAction.disabled!==!western?.action.ready)roadAction.disabled=!western?.action.ready;
  if(roadAction.hidden!==!western)roadAction.hidden=!western;
  set(roadAction,western?.action.label??'Continue');set(roadCost,western?.action.cost??'');
  if(western){
   set(roadProgress,western.completed+'/4 · '+(western.complete?'Founding Valley complete':'The West Road'));
   set(roadNext,western.guide);
   western.milestones.forEach((step,index)=>{const li=roadSteps[index];if(li){set(li,(step.done?'✓ ':index===western.completed?'→ ':'○ ')+step.name);const state=step.done?'complete':index===western.completed?'current':'locked';if(li.dataset['state']!==state)li.dataset['state']=state;}});
   set(roadStats,western.complete?'Your shots '+western.personalShots+' · Valley shots '+western.totalShots:'');
  }
  if(!western)set(roadStats,'');
  if(craft.hidden!==!recipe)craft.hidden=!recipe;
  if(craft.disabled!==!recipe?.ready)craft.disabled=!recipe?.ready;
 };
}
