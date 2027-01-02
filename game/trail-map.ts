import {domesticPrefix} from './domestic-target.js';
import {localSurvival,canonicalSurvival,availableSurvival,domesticAnimal,chicken,kidId,goatBreeding} from '../packages/world-kernel/survival.js';
import {works,barley} from '../packages/world-kernel/content.js';
import {marketSite} from '../packages/world-kernel/trade.js';
import {landmark} from '../packages/world-kernel/valley.js';
import {site} from '../packages/world-kernel/founding.js';
import {generatedElevation} from '../packages/world-kernel/geography.js';
import {interactionOrigin} from '../packages/world-kernel/locomotion.js';
import {supportsRootedVegetation} from '../packages/world-kernel/index.js';
import {treeCellRandom,treeSlots} from '../packages/world-kernel/woodland.js';
import {rockSlots} from '../packages/world-kernel/quarry.js';
import type {PhysicalWorld,ActorId} from '../packages/world-kernel/contracts.js';

type Point={x:number;z:number};
export type Pin=Point&{kind:'Tree'|'Stone'|'Beacon'|'Shelter'|'Market'|'Mill'|'Pitch'|'Field'|'Cottage'|'Berries'|'Roots'|'Mushrooms'|'Goat'|'Chicken'|'Herd goat'|'Young goat'|'Farm chicken';id:string};
export const radius=24;

export function domesticPin(w:PhysicalWorld,actor:ActorId,id:string):Pin|undefined{
 if(!id.startsWith(domesticPrefix))return undefined;
 const node=id.slice(domesticPrefix.length);
 const goat=w.survival&&Object.hasOwn(w.survival.herd,node),bird=chicken(w.survival,actor);
 if(!goat&&bird?.id!==node)return undefined;
 const animal=domesticAnimal(w,node);
 if(!animal)return undefined;
 const kind=goat?(node===kidId&&goatBreeding(w.survival)?.stage==='kid'?'Young goat':'Herd goat'):'Farm chicken';
 return {...animal.position,kind,id};
}
export function survey(w:PhysicalWorld,actor:ActorId,base?:Point){
 const p=interactionOrigin(w,actor),pins:Pin[]=[];
 const distance=(a:Point)=>Math.hypot(a.x-p.x,a.z-p.z);
 if(w.generator!==2)return pins;
 function add(kind:'Tree'|'Stone',node:Point&{id:string}){
  if(distance(node)>radius||Math.hypot(node.x,node.z)<8)return;
  if(Object.hasOwn((kind==='Tree'?w.woodland?.harvested:w.quarried)??{},node.id))return;
  const x=Math.floor(node.x),z=Math.floor(node.z);
  if(supportsRootedVegetation(w,x,z,generatedElevation(w.seed,x,z,2)))pins.push({kind,id:node.id,x,z});
 }
 // Four cells per axis at most. Consume the same random draws as the renderer.
 for(let x=Math.max(-6250,Math.floor((p.x-radius)/16));x<=Math.min(6249,Math.floor((p.x+radius)/16));x++)
 for(let z=Math.max(-6250,Math.floor((p.z-radius)/16));z<=Math.min(6249,Math.floor((p.z+radius)/16));z++){
  const cell=treeCellRandom(w.seed,x,z);
  for(const t of treeSlots(cell,x,z))add('Tree',t);
  for(const r of rockSlots(cell,x,z))add('Stone',r);
 }
 pins.push(...localSurvival(w,actor,radius));
 const bird=chicken(w.survival,actor);
 for(const node of [...Object.keys(w.survival?.herd??{}),...(bird?[bird.id]:[])]){
  const pin=domesticPin(w,actor,domesticPrefix+node);if(pin&&distance(pin)<=radius)pins.push(pin);
 }
 pins.push({...site(w.seed),kind:'Beacon',id:'home'});
 for(const [id,kind] of [['cottage','Cottage'],['barley','Field'],['mira','Market'],['mill','Mill'],['pitch','Pitch']] as const){
  const entity=w.entities[id];
  if(entity)pins.push({...entity.position,id,kind});
 }
 if(base)pins.push({...base,kind:'Shelter',id:'plan'});
 return pins.sort((a,b)=>distance(a)-distance(b));
}
// Keep a gathering route useful after the selected resource disappears.
// The world is immutable: cache the root proof against terrain identity, not
// simulation clocks or camera frames. Only scan the local map when retargeting.
export function createTrailTracker(){
 let checked:Pin|undefined,terrain:object|undefined,seed:number|undefined,supported=false,survival:PhysicalWorld['survival'];
 return (w:PhysicalWorld,actor:ActorId,pin:Pin,base?:Point):Pin|undefined=>{
  if(w.generator!==2)return undefined;
  if(pin.id==='project')return projectPin(w,actor);
  if(pin.id.startsWith(domesticPrefix))return domesticPin(w,actor,pin.id);
  if(pin.kind==='Shelter')return base?{...base,kind:'Shelter',id:'plan'}:undefined;
  if(pin.kind==='Berries'||pin.kind==='Roots'||pin.kind==='Mushrooms'||pin.kind==='Goat'||pin.kind==='Chicken'){
   const edits=w.version===2?w.chunks:w.edits;
   if(checked!==pin||terrain!==edits||seed!==w.seed||survival!==w.survival){
    checked=pin;terrain=edits;seed=w.seed;survival=w.survival;
    const node=canonicalSurvival(w.seed,pin.id);supported=!!node&&availableSurvival(w,node);
   }
   if(supported)return pin;
   return survey(w,actor,base).find(next=>next.kind===pin.kind);
  }
  if(pin.kind!=='Stone'&&pin.kind!=='Tree')return pin;
  const kind=pin.kind,edits=w.version===2?w.chunks:w.edits;
  if(checked!==pin||terrain!==edits||seed!==w.seed){
   checked=pin;terrain=edits;seed=w.seed;
   supported=supportsRootedVegetation(w,pin.x,pin.z,generatedElevation(w.seed,pin.x,pin.z,2));
  }
  const depleted=Object.hasOwn((kind==='Tree'?w.woodland?.harvested:w.quarried)??{},pin.id);
  if(supported&&!depleted)return pin;
  return survey(w,actor,base).find(next=>next.kind===kind);
 };
}
export function bearing(p:Point,q:Pin,yaw:number){
 const x=q.x-p.x,z=q.z-p.z,d=Math.hypot(x,z);
 if(d<.75)return q.kind+' · here';
 const a=Math.atan2(x*Math.sin(yaw)-z*Math.cos(yaw),-x*Math.cos(yaw)-z*Math.sin(yaw));
 return ['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(a*4/Math.PI)+8)%8]+' '+q.kind+' · '+Math.round(d)+' blocks';
}
export function drawSurvey(canvas:HTMLCanvasElement,w:PhysicalWorld,actor:ActorId,pins:Pin[]){
 const c=canvas.getContext('2d');if(!c)return;
 const p=interactionOrigin(w,actor);
 const ox=Math.round(p.x),oz=Math.round(p.z);
 const height=(x:number,z:number)=>generatedElevation(w.seed,Math.min(100000,Math.max(-100000,x)),Math.min(100000,Math.max(-100000,z)),2);
 const h=height(ox,oz);
 for(let z=-24;z<=24;z++)for(let x=-24;x<=24;x++){
  const y=height(ox+x,oz+z);
  c.fillStyle='hsl(147 26% '+Math.max(18,Math.min(52,33+(y-h)*2))+'%)';
  c.fillRect((x+24)*8,(z+24)*8,8,8);
 }
 for(const pin of [...pins].reverse()){
  const x=196+(pin.x-ox)*8,y=196+(pin.z-oz)*8;
  c.fillStyle=pin.kind==='Tree'?'#b5de86':pin.kind==='Stone'?'#e9eef4':pin.kind==='Berries'?'#f98199':pin.kind==='Roots'?'#e2a161':pin.kind==='Mushrooms'?'#d9a9ec':(pin.kind==='Goat'||pin.kind==='Chicken')?'#fff0c9':pin.kind==='Shelter'?'#ff9867':pin.kind==='Beacon'?'#ffda76':'#bbacff';
  c.strokeStyle='#183934';c.lineWidth=2;c.beginPath();
  if(pin.id.startsWith(domesticPrefix)){c.fillStyle='#f8dd8b';c.arc(x,y,6,0,Math.PI*2);}
  else if(pin.kind==='Tree'){c.moveTo(x,y-8);c.lineTo(x+6,y+5);c.lineTo(x-6,y+5);c.closePath();}
  else if(pin.kind==='Berries'||pin.kind==='Roots'||pin.kind==='Mushrooms'||pin.kind==='Goat'||pin.kind==='Chicken'){c.moveTo(x,y-7);c.lineTo(x+7,y);c.lineTo(x,y+7);c.lineTo(x-7,y);c.closePath();}
  else if(pin.kind==='Stone')c.arc(x,y,6,0,Math.PI*2);
  else c.rect(x-8,y-8,16,16);
  c.fill();c.stroke();
 }
 c.beginPath();c.arc(196+(p.x-ox)*8,196+(p.z-oz)*8,9,0,Math.PI*2);
 c.fillStyle='#35d9ff';c.fill();c.strokeStyle='white';c.stroke();
 c.fillStyle='#132d30';c.fillRect(8,8,40,38);c.fillStyle='white';c.font='bold 24px system-ui';c.fillText('N',18,36);
}

// Route to the interaction point, which can differ from the building footprint.
export function projectPin(w:PhysicalWorld,actor:ActorId):Pin{
 const village=w.settlement;
 if(!village?.market)return {...site(w.seed),kind:'Beacon',id:'project'};
 if(village.mill)return {...landmark(w.seed,'pitch'),kind:'Pitch',id:'project'};
 if(w.players[actor].stone<works.mill.stone&&village.market.stone>0)
  return {...marketSite(w.seed),kind:'Market',id:'project'};
 return {...landmark(w.seed,'mill'),kind:'Mill',id:'project'};
}

export function farmForecast(w:PhysicalWorld){
 const farm=w.settlement;
 if(!farm||farm.plan==='cottage')return '';
 const milling=farm.mill&&farm.mill.flour<works.mill.capacity;
 const paused=!milling&&farm.grain===barley.capacity;
 const stock='Barley '+farm.grain+'/'+barley.capacity+(farm.mill?' · Flour '+farm.mill.flour+'/'+works.mill.capacity:'');
 return stock+' · '+(paused?'Storage full':Math.floor(100*farm.progress/barley.ticks)+'% grown · Next harvest → '+(milling?'flour':'barley'));
}
