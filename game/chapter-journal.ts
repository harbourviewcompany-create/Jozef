import {plans} from '../packages/world-kernel/content.js';
import {site,nearby,kilnObstruction} from '../packages/world-kernel/founding.js';
import {constructionObstruction,plot} from '../packages/world-kernel/settlement.js';
import type {ActorId,PhysicalWorld,Position} from '../packages/world-kernel/contracts.js';
import {createRecipeIngredients,recipeIngredients} from './recipe-ingredients.js';
import {missingMaterials,valleyDirection} from './valley-guidance.js';

const ids=['kiln','light','cottage','field','feast'] as const;
export type RecipeId=typeof ids[number];
const names=['Kiln built','Beacon lit','Home for Rowan','Barley planted','First bread'] as const;
type Intent={type:'found'|'light'}|{type:'settle';plan:'cottage'|'field'|'feast'};
const labels={dirt:'Earth',stone:'Stone',grain:'Barley'} as const;
export function chapterJournal(w:PhysicalWorld,actor:ActorId){
 const village=w.settlement,stock=w.players[actor],p=w.entities[actor].position,beacon=site(w.seed);
 // All milestones are projections of the durable world, not a parallel quest save.
 const completed=village?.plan==='feast'?5:village?.plan==='field'?4:village?.plan==='cottage'?3:w.beacon?.stage==='lit'?2:w.beacon?1:0;
 const milestones=names.map((name,index)=>({name,done:index<completed}));
 const inventory='Personal · Earth '+stock.dirt+' · Stone '+stock.stone+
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
export function createChapterJournal(panel:HTMLElement,onCraft:()=>void){
 function get<T extends HTMLElement>(selector:string):T{
  const element=panel.querySelector<T>(selector);
  if(!element)throw Error('Missing journal element '+selector);
  return element;
 }
 const stock=get('#hud-stock'),progress=get('#journal-progress'),next=get('#journal-recipe'),
  cost=get('#journal-cost'),siteLabel=get('#journal-site'),status=get('#journal-readiness'),
  craft=get<HTMLButtonElement>('#journal-craft');
 const updateIngredients=createRecipeIngredients(get('#journal-materials'));
 const steps=Array.from(panel.querySelectorAll<HTMLElement>('#journal-steps li'));
 const set=(element:HTMLElement,value:string)=>{if(element.textContent!==value)element.textContent=value;};
 craft.onclick=onCraft;
 return function update(w:PhysicalWorld,actor:ActorId){
  const model=chapterJournal(w,actor),recipe=model.recipe;
  set(stock,model.inventory);
  set(progress,model.completed+'/5 · '+(recipe?'First Light and settlement':'First bread shared — valley established'));
  model.milestones.forEach((step,index)=>{const li=steps[index];if(li){set(li,(step.done?'✓ ':index===model.completed?'→ ':'○ ')+step.name);const state=step.done?'complete':index===model.completed?'current':'locked';if(li.dataset['state']!==state)li.dataset['state']=state;}});
  set(next,recipe?.label??'Continue exploring the valley');
  set(cost,recipe?.cost??'');
  updateIngredients(recipe?.ingredients??[]);
  set(siteLabel,recipe?.site??'');
  set(status,recipe?.issue??'Meet Mira, develop the windmill and open the football pitch.');
  if(craft.hidden!==!recipe)craft.hidden=!recipe;
  if(craft.disabled!==!recipe?.ready)craft.disabled=!recipe?.ready;
 };
}
