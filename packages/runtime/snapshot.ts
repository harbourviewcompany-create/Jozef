import {canonicalSurvival,forageLimit,herdLimit,foodCapacity,plantCapacity,forageTicks,milkTicks,berryNourishmentTicks,rationNourishmentTicks,kidId,breedingBarley,breedingTicks,kidGrowthTicks,gardenTicks,gardenYield,eggTicks,eggCapacity} from '../world-kernel/survival.js';
import {canonicalRock,QUARRY_LIMIT} from '../world-kernel/quarry.js';
import {canonicalTree,WOODLAND_LIMIT,REGROW_TICKS} from '../world-kernel/woodland.js';
import {validateLocomotion} from '../world-kernel/locomotion.js';
import {validSubcellAt} from '../world-kernel/subcell.js';
import {additions,shotScores} from '../world-kernel/valley.js';
import {marketSite} from '../world-kernel/trade.js';
import {barley,plans,caravan,works} from '../world-kernel/content.js';
import {farmerPosition,plot} from '../world-kernel/settlement.js';
import type {Position} from '../world-kernel/contracts.js';
import {tick} from '../world-kernel/domain.js';
import type {World,PhysicalWorld} from '../world-kernel/contracts.js';
type State=World|PhysicalWorld;
const record=(x:unknown):x is Record<string,unknown>=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const integer=(x:unknown):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0;
const material=(v:unknown)=>v===null||v==='dirt'||v==='stone';
function coords(k:string,limit:number):[number,number,number]{const a=k.split(',').map(Number);const [x,y,z]=a;if(a.length!==3||a.join(',')!==k||x===undefined||y===undefined||z===undefined||!a.every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=limit))throw Error('Invalid coordinates');return [x,y,z];}
function hasBothPlayers(value:Record<string,unknown>):boolean{
 return Object.keys(value).length===2 && Object.hasOwn(value,'p1') && Object.hasOwn(value,'p2');
}
// Validate every economic balance from cumulative production, consumption and
// ownership, not just the shape of the optional state. Legacy saves omit it.
function validateSurvival(value:unknown,seed:number,clock:number,revision:number,settlement:unknown,residentFeeds=0,careChanges=0):number{
 if(!record(value)||!record(value['stock'])||!hasBothPlayers(value['stock'])||!record(value['herd'])||!record(value['regrowAt'])||!integer(value['feeds']))throw Error('Invalid survival state');
 const keys=Object.keys(value).sort().join(','),version=value['version'],nutrition=value['nutrition'],breeding=value['breeding'],pantry=value['pantry'],gardens=value['gardens'],poultry=value['poultry'];
 const hasPantry=version===4||version===5||version===6,hasGarden=version===5||version===6;
 const expected=version===1?'feeds,herd,nextRegrowth,regrowAt,stock,version':version===2?'feeds,herd,nextRegrowth,nutrition,regrowAt,stock,version':version===3?'breeding,feeds,herd,nextRegrowth,nutrition,regrowAt,stock,version':version===4?'breeding,feeds,herd,nextRegrowth,nutrition,pantry,regrowAt,stock,version':version===5?'breeding,feeds,gardens,herd,nextRegrowth,nutrition,pantry,regrowAt,stock,version':version===6?'breeding,feeds,gardens,herd,nextRegrowth,nutrition,pantry,poultry,regrowAt,stock,version':undefined;
 if(keys!==expected||(version!==1&&(!record(nutrition)||!hasBothPlayers(nutrition))))throw Error('Invalid survival version');
 if(hasPantry&&(!record(pantry)||!hasBothPlayers(pantry)))throw Error('Invalid pantry');
 if(hasGarden&&(!record(gardens)||!hasBothPlayers(gardens)||!record(settlement)||(settlement['plan']!=='field'&&settlement['plan']!=='feast')))throw Error('Invalid root gardens');
 if(version===6&&(!record(poultry)||!hasBothPlayers(poultry)))throw Error('Invalid poultry');
 let eaten=0,gardenActions=0,birdFeeds=0,birdCount=0;
 const birdIds=new Set<string>();
 const stock=value['stock'],herd=value['herd'],regrow=value['regrowAt'],feeds=value['feeds'];
 const goats=Object.entries(herd),plants=Object.entries(regrow);
 if(goats.length>herdLimit||plants.length>forageLimit||goats.length+plants.length>revision)throw Error('Invalid survival capacity');
 if(goats.length&&(!record(settlement)||(settlement['plan']!=='field'&&settlement['plan']!=='feast')))throw Error('Herd requires barley field');
 let birthCost=0,birthActions=0;
 if(version===3||(hasPantry&&breeding!==null)){
  if(!record(breeding)||Object.keys(breeding).sort().join(',')!=='bornAt,matureAt,owner,parentA,parentB,stage'||(breeding['owner']!=='p1'&&breeding['owner']!=='p2'))throw Error('Invalid goat breeding');
  const {parentA,parentB,bornAt,matureAt,stage}=breeding;
  if(typeof parentA!=='string'||typeof parentB!=='string'||parentA>=parentB||canonicalSurvival(seed,parentA)?.kind!=='Goat'||canonicalSurvival(seed,parentB)?.kind!=='Goat'||!Object.hasOwn(herd,parentA)||!Object.hasOwn(herd,parentB)||!integer(bornAt)||bornAt<breedingTicks||bornAt-breedingTicks>clock||!integer(matureAt)||matureAt-bornAt!==kidGrowthTicks)throw Error('Invalid breeding lineage or deadline');
  const expectedStage=clock<bornAt?'expecting':clock<matureAt?'kid':'adult';
  if(stage!==expectedStage||goats.length!==(stage==='expecting'?2:3)||Object.hasOwn(herd,kidId)!==(stage!=='expecting'))throw Error('Invalid breeding stage');
  const kid=herd[kidId];if(stage!=='expecting'&&(!record(kid)||kid['owner']!==breeding['owner']||(kid['ready']!==null&&(stage!=='adult'||!integer(kid['ready'])||kid['ready']-milkTicks<matureAt))))throw Error('Invalid young goat');
  if(stage==='expecting'&&goats.some(([,g])=>!record(g)||g['ready']!==null))throw Error('Breeding goats cannot produce milk yet');
  birthCost=breedingBarley;birthActions=1;
 }
 const tamed={p1:0,p2:0};let pending=0;
 for(const [id,g] of goats){
  if((canonicalSurvival(seed,id)?.kind!=='Goat'&&!(id===kidId&&birthActions===1))||!record(g)||Object.keys(g).sort().join(',')!=='owner,ready'||(g['owner']!=='p1'&&g['owner']!=='p2'))throw Error('Invalid goat');
  if(id!==kidId)tamed[g['owner']]++;
  if(g['ready']!==null){if(!integer(g['ready'])||g['ready']<=clock||g['ready']-clock>milkTicks)throw Error('Invalid milk deadline');pending++;}
 }
 let earliest:number|null=null,berries=0,roots=0,mushrooms=0;
 for(const [id,due] of plants){
  const n=canonicalSurvival(seed,id);if(!n||n.kind==='Goat'||n.kind==='Chicken'||(n.kind==='Mushrooms'&&!hasPantry)||!integer(due)||due<=clock||due-clock>forageTicks)throw Error('Invalid forage deadline');
  if(n.kind==='Berries')berries++;else if(n.kind==='Mushrooms')mushrooms++;else roots++;
  if(earliest===null||due<earliest)earliest=due;
 }
 if(value['nextRegrowth']!==earliest)throw Error('Invalid forage schedule');
 let milkMeals=0,actions=feeds-residentFeeds+careChanges+goats.length-(Object.hasOwn(herd,kidId)?1:0)+birthActions,pickedBerries=0,pickedRoots=0,pickedMushrooms=0,stewCost=0;
 for(const actor of ['p1','p2'] as const){
  const p=stock[actor];if(!record(p)||Object.keys(p).sort().join(',')!=='berriesPicked,meals,milkMeals,rootsPicked')throw Error('Invalid survival stock');
  const {berriesPicked,rootsPicked,meals,milkMeals:milk}=p;
  if(!integer(berriesPicked)||!integer(rootsPicked)||!integer(meals)||!integer(milk))throw Error('Invalid survival stock');
  let berriesEaten=0,rationsEaten=0,stews=0;
  if(hasPantry&&record(pantry)){const row=pantry[actor];if(!record(row)||Object.keys(row).sort().join(',')!=='mushroomsPicked,stews'||!integer(row['mushroomsPicked'])||!integer(row['stews']))throw Error('Invalid pantry stock');
   const m=row['mushroomsPicked']-row['stews'];stews=row['stews'];
   if(!integer(m)||m>plantCapacity||(stews&&(!record(settlement)||(settlement['plan']!=='field'&&settlement['plan']!=='feast'))))throw Error('Invalid mushroom balance');
   pickedMushrooms+=row['mushroomsPicked'];stewCost+=stews;actions+=row['mushroomsPicked']+stews;
  }
  if(version!==1&&record(nutrition)){
   const n=nutrition[actor];
   if(!record(n)||Object.keys(n).sort().join(',')!=='berriesEaten,fedUntil,lastFood,rationsEaten'||!integer(n['berriesEaten'])||!integer(n['rationsEaten']))throw Error('Invalid nourishment stock');
   berriesEaten=n['berriesEaten'];rationsEaten=n['rationsEaten'];
   const total=berriesEaten+rationsEaten,food=n['lastFood'],due=n['fedUntil'];
   if(!integer(total))throw Error('Invalid nourishment total');
   if(total===0){if(food!==null||due!==null)throw Error('Invalid untouched nourishment');}
   else{
    const duration=food==='berries'&&berriesEaten?berryNourishmentTicks:food==='ration'&&rationsEaten?rationNourishmentTicks:undefined;
    if(duration===undefined||!integer(due)||due<duration||due-duration>clock)throw Error('Invalid nourishment deadline');
   }
   eaten+=total;
  }
  let gardenRoots=0;
  if(hasGarden&&record(gardens)){
   const row=gardens[actor];if(!record(row)||Object.keys(row).sort().join(',')!=='harvests,plantedAt'||!integer(row['harvests'])||row['harvests']>Math.floor(Number.MAX_SAFE_INTEGER/gardenYield))throw Error('Invalid root garden stock');
   const {harvests,plantedAt}=row;
   const founded=record(settlement)?settlement['founded']:undefined;
   if(!integer(founded)||founded>clock||harvests>Math.floor((clock-founded)/gardenTicks))throw Error('Invalid garden harvest history');
   if(plantedAt!==null&&(!integer(plantedAt)||plantedAt>clock||plantedAt>Number.MAX_SAFE_INTEGER-gardenTicks||plantedAt<founded||harvests>Math.floor((plantedAt-founded)/gardenTicks)))throw Error('Invalid planting deadline');
   const active=plantedAt===null?0:1;
   if((harvests||active)&&rootsPicked<1)throw Error('Garden requires a wild root');
   gardenRoots=(gardenYield-1)*harvests-active;
   const count=harvests*2+active;
   gardenActions+=count;actions+=count;
  }
  let eggMeals=0,birdCost=0;
  if(version===6&&record(poultry)&&poultry[actor]!==null){
   const c=poultry[actor],founded=record(settlement)?settlement['founded']:undefined;
   if(!record(c)||Object.keys(c).sort().join(',')!=='eggMeals,feeds,id,ready'||typeof c['id']!=='string'||canonicalSurvival(seed,c['id'])?.kind!=='Chicken'||birdIds.has(c['id'])||!integer(c['feeds'])||!integer(c['eggMeals'])||!integer(founded))throw Error('Invalid chicken identity or ledger');
   const {id,feeds,ready}=c;eggMeals=c['eggMeals'];const pending=ready===null?0:1;
   if(ready!==null&&(!integer(ready)||ready<=clock||ready-clock>eggTicks||ready-eggTicks<founded||feeds-1>Math.floor((ready-eggTicks-founded)/eggTicks)))throw Error('Invalid egg deadline');
   if(feeds-pending>Math.floor((clock-founded)/eggTicks)||!integer(feeds-eggMeals-pending)||feeds-eggMeals>eggCapacity)throw Error('Invalid egg economy');
   birdCount++;birdIds.add(id);birdCost=1;birdFeeds+=feeds;actions+=1+feeds+eggMeals;
  }
  const b=berriesPicked-meals-milk-berriesEaten-eggMeals,r=rootsPicked-meals+gardenRoots-birdCost,food=meals+milk+stews+eggMeals-tamed[actor]-rationsEaten;
  if(!integer(b)||b>plantCapacity||!integer(r)||r>plantCapacity||!integer(food)||food>foodCapacity||((meals||milk)&&!record(settlement)))throw Error('Invalid food balance');
  actions+=berriesPicked+rootsPicked+meals+milk+berriesEaten+rationsEaten;pickedBerries+=berriesPicked;pickedRoots+=rootsPicked;milkMeals+=milk;
 }
 const milk=feeds-pending-milkMeals;
 if(residentFeeds>feeds||(version===2&&(!integer(eaten)||eaten<1))||!integer(actions)||actions>revision||actions<1||pickedBerries<berries||pickedRoots<roots||pickedMushrooms<mushrooms||(version===4&&pickedMushrooms<1)||(version===5&&gardenActions<1)||(version===6&&birdCount<1)||!integer(milk)||milk+pending>foodCapacity||(feeds&&!goats.length))throw Error('Invalid survival economy');
 return feeds+birthCost+stewCost+birdFeeds;
}
function validate(w:unknown):asserts w is State{
 if(!record(w))throw Error('Invalid snapshot');
 const {version,seed,revision,players,receipts,generator,clock,entities}=w;
 if((version!==1&&version!==2)||typeof seed!=='number'||!Number.isSafeInteger(seed)||!integer(revision)||!record(players)||!record(receipts))throw Error('Invalid snapshot');
 if(generator!==undefined&&generator!==1&&generator!==2)throw Error('Unsupported generator');
 if(!hasBothPlayers(players))throw Error('Invalid players');
 for(const p of Object.values(players))if(!record(p)||Object.keys(p).sort().join(',')!=='dirt,stone'||!integer(p['dirt'])||!integer(p['stone']))throw Error('Invalid inventory');
 if(version===2){const chunks=w['chunks'];if(Object.hasOwn(w,'edits')||!record(chunks))throw Error('Invalid chunk directory');for(const [k,chunk] of Object.entries(chunks)){const [x,y,z]=coords(k,6250);if(!record(chunk))throw Error('Invalid chunk');for(const [i,v] of Object.entries(chunk)){const n=Number(i);if(!Number.isSafeInteger(n)||String(n)!==i||n<0||n>=4096||!material(v))throw Error('Invalid chunk edit');if([x*16+n%16,y*16+Math.floor(n/16)%16,z*16+Math.floor(n/256)].some(a=>Math.abs(a)>100000))throw Error('Invalid chunk position');}}}
 else{const edits=w['edits'];if(!record(edits)||Object.hasOwn(w,'chunks'))throw Error('Invalid terrain');for(const [k,v] of Object.entries(edits)){coords(k,100000);if(!material(v))throw Error('Invalid terrain');}}
 const floor=w['receiptFloor']===undefined?0:w['receiptFloor'];
 if(!integer(floor)||floor>revision||(floor>0&&revision-floor<64))throw Error('Invalid receipt floor');
 if(Object.keys(receipts).length!==revision-floor)throw Error('Invalid revision history');for(const [k,v] of Object.entries(receipts))if(!/^[a-zA-Z0-9_-]{1,80}$/.test(k)||typeof v!=='string')throw Error('Invalid receipt');
 const quarried=w['quarried'];
 if(quarried!==undefined){
  if(generator!==2||!integer(clock)||!record(entities)||!record(quarried))throw Error('Invalid quarry');
  const entries=Object.entries(quarried);
  if(!entries.length||entries.length>QUARRY_LIMIT||entries.length>revision)throw Error('Invalid quarry capacity');
  for(const [id,who] of entries)if((who!=='p1'&&who!=='p2')||!canonicalRock(seed,id))throw Error('Invalid quarried stone');
 }
 const woodland=w['woodland'];
 if(woodland!==undefined){
  if(generator!==2||!integer(clock)||!record(entities)||!record(woodland)||(woodland['version']!==1&&woodland['version']!==2)||!record(woodland['wood'])||!hasBothPlayers(woodland['wood'])||!record(woodland['harvested']))throw Error('Invalid woodland');
  const entries=Object.entries(woodland['harvested']),counts={p1:0,p2:0};
  if((woodland['version']===1&&entries.length<1)||entries.length>WOODLAND_LIMIT||entries.length>revision)throw Error('Invalid woodland capacity');
  for(const [id,who] of entries){if((who!=='p1'&&who!=='p2')||!canonicalTree(seed,id))throw Error('Invalid harvested tree');counts[who]++;}
  const wood=woodland['wood'];
  if(woodland['version']===1){
   if(woodland['hatchets']!==undefined||wood['p1']!==counts.p1||wood['p2']!==counts.p2)throw Error('Invalid wood inventory');
  }else{
   const hatchets=woodland['hatchets'];
   if(hatchets!==undefined&&(!record(hatchets)||Object.keys(hatchets).length<1||Object.keys(hatchets).some(k=>(k!=='p1'&&k!=='p2')||!integer(hatchets[k]))))throw Error('Invalid hatchet inventory');
   let harvests=0,crafts=0;
   for(const actor of ['p1','p2'] as const){
    const balance=wood[actor],bonus=record(hatchets)?hatchets[actor]:undefined;
    if(!integer(balance))throw Error('Invalid wood inventory');
    const spent=bonus===undefined?0:1;
    if(bonus!==undefined&&!integer(bonus))throw Error('Invalid hatchet inventory');
    const total=balance-(bonus??0)+spent;
    if(!integer(total)||total<counts[actor]||(bonus!==undefined&&(total<1||bonus>total-1)))throw Error('Invalid wood inventory');
    harvests+=total;crafts+=spent;
   }
   if(!Number.isSafeInteger(harvests+crafts)||harvests+crafts>revision||harvests<1)throw Error('Invalid wood inventory');
   const deadlines=woodland['regrowAt'];if(!record(deadlines)||Object.keys(deadlines).length!==entries.length)throw Error('Invalid woodland deadlines');
   let earliest:number|null=null;
   for(const [id] of entries){const due=deadlines[id];if(!integer(due)||due<=clock||due-clock>REGROW_TICKS)throw Error('Invalid woodland deadline');if(earliest===null||due<earliest)earliest=due;}
   if(woodland['nextRegrowth']!==earliest)throw Error('Invalid next regrowth');
  }
 }
 const beacon=w['beacon'];
 if(beacon!==undefined){
  const actor=(x:unknown)=>x==='p1'||x==='p2';
  if(!integer(clock)||!record(beacon)||!actor(beacon['founder'])||
    !(beacon['stage']==='kiln'||(beacon['stage']==='lit'&&actor(beacon['keeper'])&&integer(beacon['at'])&&beacon['at']<=clock)))throw Error('Invalid beacon history');
 }
 const s=w['settlement'];
 let grainFed=0,residentFeeds=0,careChanges=0;
 const care=record(s)?s['herdCare']:undefined;
 if(care!==undefined){
  if(generator!==2||!record(s)||s['plan']==='cottage'||!integer(clock)||!record(care)||Object.keys(care).sort().join(',')!=='changes,enabled,fed,lastFed,started,version'||care['version']!==1||typeof care['enabled']!=='boolean'||!integer(care['changes'])||care['changes']<1||care['changes']>revision||care['enabled']!==(care['changes']%2===1)||!integer(care['started'])||!integer(s['founded'])||care['started']<s['founded']||care['started']>clock||!integer(care['fed'])||!integer(s['harvests'])||care['fed']>s['harvests']||!record(w['survival'])||!record(w['survival']['herd'])||Object.keys(w['survival']['herd']).length===0)throw Error('Invalid resident herd care');
  const last=care['lastFed'],fed=care['fed'];
  if(fed===0?last!==null:!integer(last)||last<=care['started']||last>clock||fed>Math.floor((last-care['started'])/barley.ticks)+1)throw Error('Invalid resident feed chronology');
  residentFeeds=fed;careChanges=care['changes'];
 }
 if(w['survival']!==undefined){
  if(generator!==2||!integer(clock)||!record(entities))throw Error('Survival requires Rolling Valley');
  grainFed=validateSurvival(w['survival'],seed,clock,revision,s,residentFeeds,careChanges);
 }
 const kinds=new Map<string,string>([['p1','player'],['p2','player']]);
 const positions=new Map<string,Position>();
 if(s!==undefined){
  const market=record(s)?s['market']:undefined;
  const mill=record(s)?s['mill']:undefined;
  let consumed=0;
  if(mill!==undefined){
   if(!record(market)||!integer(market['arrived'])||!integer(clock)||!record(mill)||mill['version']!==1||
     !integer(mill['built'])||mill['built']<market['arrived']||mill['built']>clock||
     !integer(mill['flour'])||mill['flour']>works.mill.capacity)throw Error('Invalid mill');
   consumed=mill['flour'];
   const pitch=mill['pitch'];
   if(pitch!==undefined){
    if(!record(pitch)||!integer(pitch['opened'])||pitch['opened']<mill['built']||pitch['opened']>clock||
       !record(pitch['scores'])||!hasBothPlayers(pitch['scores']))throw Error('Invalid pitch');
    consumed+=works.pitch.flour;
    for(const score of Object.values(pitch['scores'])){
     if(!record(score))throw Error('Invalid score');
     const {attempts,goals,streak,best,last}=score;
     if(!integer(attempts)||!integer(goals)||!integer(streak)||!integer(best)||goals>attempts||
        streak>best||best>goals||attempts>revision||(goals>0&&best===0)||
        (attempts===0?last!==undefined:!integer(last)||last>clock||last<pitch['opened']+20*(attempts-1)||
          shotScores(last)!==(streak>0)))throw Error('Invalid score');
    }
   }
   for(const e of additions(seed,pitch!==undefined)){kinds.set(e.id,e.kind);positions.set(e.id,e.position);}
  }
  let traded=0;
  if(market!==undefined){
   if(!record(s)||s['plan']!=='feast'||!record(market)||market['version']!==1||
      !integer(s['founded'])||!integer(clock)||!integer(market['arrived'])||
      market['arrived']<s['founded']||market['arrived']>clock||
      !integer(market['stone'])||market['stone']>caravan.stone||
      !integer(market['grain'])||market['grain']!==(caravan.stone-market['stone'])*caravan.barleyPerStone)
    throw Error('Invalid market');
   traded=market['grain'];
   kinds.set('mira','citizen');positions.set('mira',marketSite(seed));
  }
  if(!record(s)||s['version']!==1||!record(beacon)||beacon['stage']!=='lit'||!integer(beacon['at'])||
   !integer(clock)||!integer(s['founded'])||s['founded']<beacon['at']||s['founded']>clock||
   (s['builder']!=='p1'&&s['builder']!=='p2')||
   (s['plan']!=='cottage'&&s['plan']!=='field'&&s['plan']!=='feast')||
   !integer(s['grain'])||s['grain']>barley.capacity||!integer(s['progress'])||s['progress']>=barley.ticks||
   !integer(s['harvests'])||s['harvests']!==s['grain']+traded+consumed+grainFed+(s['plan']==='feast'?plans.get('feast').cost.grain:0)||
   (s['grain']===barley.capacity&&(!record(mill)||mill['flour']===works.mill.capacity)&&s['progress']!==0)||
   (s['plan']==='cottage'&&(s['grain']!==0||s['progress']!==0)))throw Error('Invalid settlement');
  kinds.set('cottage','building');positions.set('cottage',plot(seed,'cottage'));
  kinds.set('rowan','citizen');positions.set('rowan',farmerPosition(seed,{plan:s['plan'],progress:tick(s['progress'])}));
  if(s['plan']!=='cottage'){kinds.set('barley','building');positions.set('barley',plot(seed,'field'));}
 }
 if(clock!==undefined||entities!==undefined){
  if(!integer(clock)||!record(entities)||Object.keys(entities).length!==kinds.size)throw Error('Invalid physical state');
  for(const [id,kind] of kinds){
   const e=entities[id];
   if(!record(e)||e['id']!==id||e['kind']!==kind||!record(e['position']))throw Error('Invalid physical state');
   const p=e['position'],expected=positions.get(id);
   for(const k of ['x','y','z'] as const){
    const n=p[k];
    if(typeof n!=='number'||!Number.isSafeInteger(n)||Math.abs(n)>100000||(expected&&expected[k]!==n))throw Error('Invalid position');
   }
   if(Object.hasOwn(e,'subcell')&&(kind!=='player'||!validSubcellAt(p['x'] as number,p['z'] as number,e['subcell'])))throw Error('Invalid subcell');
  }
 }
 if(w['locomotion']!==undefined){if(!integer(clock)||!record(entities))throw Error('Locomotion requires physical state');validateLocomotion(w as unknown as PhysicalWorld);}

}
export function restore(raw:string):State{const w:unknown=JSON.parse(raw);validate(w);return w;}
export function encode(world:State):string{const raw=JSON.stringify(world);restore(raw);return raw;}
