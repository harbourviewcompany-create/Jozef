import {domesticPrefix} from './domestic-target.js';
import {createFieldSurvival,findFood,kitchenSurvival,type SurvivalIntent} from './survival-hud.js';
import {phoneHud} from "./phone-hud.js";
import {createTrailTracker,projectPin,farmForecast,survey,bearing,drawSurvey,type Pin} from './trail-map.js';
import {gateAction,readSite,campReport,doorwayCut,shelterStep,shelterSite} from './shelter.js';
import {createNearbyResources} from './nearby-resources.js';
import {nearestCollectibleRock} from '../packages/world-kernel/quarry.js';
import {nearestHarvestTree,canonicalTree,hasHatchet,canCraftHatchet} from '../packages/world-kernel/woodland.js';
import {soloBackup} from './backup.js';
import {elapsedClock,separateRuntimeTasks} from './runtime-scheduling.js';
import {MobileFrameQuality} from './mobile-frame-quality.js';
import {interactionOrigin} from '../packages/world-kernel/locomotion.js';
import {continuousPose} from './continuous-pose.js';
import {driveCadence,driveVector,preferContinuousLocomotion} from './drive-intent.js';
import {RenderingResources} from './render-resources.js';
import {RasterWorkerClient} from './raster-worker-client.js';
import {createFrontierGPU} from './frontier-gpu.js';
import {preferHardware3D} from './graphics-preference.js';
import {firstPersonPosition} from './first-person-motion.js';
import {createWorldRenderer} from './render.js';
import {createCamera} from './camera.js';
import {createHud} from './hud.js';
import {createPlacementReview} from './placement-review.js';
import {classicOutline,valleyOutline,perspectiveOutline} from './placement-outline.js';
import {canEquip,nextTerrainTool,terrainToolView,hotbarSlots} from './terrain-inventory.js';
import type {TerrainTool} from './terrain-inventory.js';
import {createHeldTool,terrainGesture,type TerrainGesture} from './held-tool.js';
import {woodlandGesture,chopPhase,CHOP_MS,type ChopGesture} from './woodland-gesture.js';
import {aimedTerrain,resolveAim,sameAim,aimContextCurrent,type AimSelection,type TerrainHit} from './aimed-terrain.js';
import {chapterProgress,firstLightGuide,beaconBearing,gameplayFeedback} from './journey.js';
import {resolveJournalSelection,createChapterJournal} from './chapter-journal.js';
import {adventureInput} from './input.js';
import {launchQuery,adventureLaunch,adventureTerrain,rollingValleyLaunch} from './adventure-profile.js';
import {gait} from './motion.js';
import {committedMotion,samePosition} from './motion-commit.js';
import {pendingPresentation} from './pending-presentation.js';
import {needsPresentation} from './presentation-demand.js';
import {frontierViewYaw,screenToGround,valleyToGround,movementSteps,MOVE_INTERVAL} from './steering.js';
import {diagnostics} from './diagnostics.js';
import {sound} from './sound.js';
import {explorer} from './explore.js';
import {join} from './shared.js';
import {createStage} from './stage.js';
import {createInputMode} from './input-mode.js';
import {createOverlay} from './overlay.js';
import {classicTileFromLogical} from '../packages/presentation/coordinates.js';
import type {ActorId} from '../packages/world-kernel/contracts.js';
import {Runtime} from '../packages/runtime/index.js';
import {restore} from '../packages/runtime/snapshot.js';
import {site} from '../packages/world-kernel/founding.js';
import {walkPosition} from '../packages/world-kernel/subcell.js';
import {createPhysicalWorld} from '../packages/world-kernel/physical.js';
import {loadLocal} from '../packages/persistence/local.js';
import {openWorldDB,openSession,classifyStorageFailure} from '../packages/persistence/indexed.js';
import type {PhysicalWorld,Position} from '../packages/world-kernel/contracts.js';
function element<T extends Element>(selector:string,kind:{new():T}):T{const e=document.querySelector(selector);if(!(e instanceof kind))throw Error('Missing element '+selector);return e;}
function message(e:unknown):string{return e instanceof Error?e.message:String(e);}
const listen=sound(element('#sound',HTMLButtonElement));
const profile=diagnostics();
const shared=location.pathname==='/shared';
const launchSearch=launchQuery(location.pathname,location.search,!!document.querySelector('meta[name="rolling-root"][content="1"]'));
let adventureMode=adventureLaunch(launchSearch);

// Isolated JW400 preview; not a production protocol/default change.
const mobileGameplay=preferHardware3D(null,null,matchMedia('(pointer: coarse)').matches,navigator.maxTouchPoints,navigator.userAgent);
const params=new URLSearchParams(launchSearch);
const continuousPreview=preferContinuousLocomotion(params.get('locomotion'),params.get('frontier'),shared,mobileGameplay);
// Isolated Adventure release lane; legacy diagnostics and shared authority remain unchanged.
const independentScheduling=!shared&&(params.get('schedule')==='independent'||(adventureMode&&params.get('schedule')!=='legacy'));
const simulationClock=elapsedClock();
let actor:ActorId='p1',remote:PhysicalWorld|undefined,send:Awaited<ReturnType<typeof join>>|undefined;
let travel:{from:Position;to:Position;started:number}|undefined;
function peerAt(now:number):Position|undefined{
 if(!travel)return;
 const t=Math.max(0,Math.min(1,(now-travel.started)/130));
 const {from,to}=travel;
 if(t>=1){travel=undefined;return to;}
 return {x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,z:from.z+(to.z-from.z)*t};
}
const rollingValley=rollingValleyLaunch(launchSearch,shared);
const key=rollingValley?'jozef-reborn-rolling-valley-v2':'jozef-reborn-world-v2',canvas=element('#world',HTMLCanvasElement),status=element('#status',HTMLElement);
const placement=createPlacementReview(element('main',HTMLElement),confirmPlacement);
let reviewPlacement=false;
const context=canvas.getContext('2d',{alpha:false});if(!context)throw Error('Canvas unavailable');const ctx:CanvasRenderingContext2D=context;
let committedWorld:PhysicalWorld|undefined;
let session:Awaited<ReturnType<typeof openSession>>,runtime:Runtime,tool:TerrainTool='mine',view:'classic'|'valley'='classic',projection:{x:number;y:number;z:number}|undefined,last:number|undefined,dirty=true;
const syncStatus=element('#hud-sync',HTMLElement);
function say(s:string,quiet=false){
 // Stable autosave feedback must not replace text, restart CSS animation or
 // synchronously flush layout on every movement receipt.
 if(status.textContent!==s){status.textContent=s;
  if(s==='World saved')status.dataset['transient']='';else delete status.dataset['transient'];
 }
 const quietSave=s==='World saved'&&quiet;
 if(quietSave&&!status.hasAttribute('data-quiet'))status.dataset['quiet']='';
 else if(!quietSave&&status.hasAttribute('data-quiet'))delete status.dataset['quiet'];
 const label=(shared?'Shared valley · ':'Solo valley · ')+s;
 if(syncStatus.textContent!==label)syncStatus.textContent=label;
}
if(shared){
 element('#save',HTMLElement).hidden=true;
 element('main p',HTMLElement).textContent='Shared valley · Progress saves automatically';
 say('Connecting…');
}
async function connectShared(){
 try{
  send=await join((id,state)=>{
   const peer=id==='p1'?'p2':'p1';
   const prior=remote?walkPosition(remote.entities[peer]):undefined,to=walkPosition(state.entities[peer]);
   if(prior&&(prior.x!==to.x||prior.y!==to.y||prior.z!==to.z)){
    const now=performance.now(),from=peerAt(now)??prior;
    travel=Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z)<=3?{from,to,started:now}:undefined;
   }
   actor=id;remote=state;dirty=true;
   canvas.dataset['revision']=String(state.revision);
  },say,profile,recordTerrainGesture);
 }catch(e){say(message(e));}
}
let backupMenu:((open:boolean)=>void)|undefined;
if(!shared)try{
 const db=await openWorldDB();
 session=await openSession(db,key,()=>new Runtime(loadLocal(localStorage,key)??createPhysicalWorld(17,rollingValley?2:1)).save());
 if(rollingValley&&session.world.generator!==2)throw Error('Rolling Valley save identity mismatch');
 // Publish the actual admitted world, not the requested query or build stamp.
 // The world name remains accurate even if WebGL is unavailable.
 const admittedRolling=session.world.generator===2;
 element('main',HTMLElement).dataset['worldProfile']=admittedRolling?'rolling':'founding';
 if(admittedRolling){
  document.title='Jozef’s World Reborn — Rolling Valley';
  element('main>header h1',HTMLElement).textContent='Rolling Valley';
 }
 runtime=new Runtime(session.world);
 if('entities' in session.world)committedWorld=session.world;
 runtime.start();
 backupMenu=soloBackup(db,key,rollingValley?2:1,()=>runtime.save(),()=>!saving&&!pending.length&&!failed&&!runtimeFailed,say);
 if(session.recovered)say('World recovered and verified');
}catch(e){say('Cannot load world: '+message(e)+' — saved data was not reset.');throw e;}
type CommandOutcome={status:'rejected';reason:string}|{status:'forwarded'}|{status:'submitted';id:string;revision:number};
type PendingSave={raw:string;input:unknown;receipt?:{id:string;revision:number};motionAdmission?:{epoch:number;from:Position;duration?:number|undefined}|undefined};
const motion=committedMotion();
const pendingView=pendingPresentation();
const pending:PendingSave[]=[];
let activeBatch:PendingSave[]|undefined;
function acknowledge(receipt:NonNullable<PendingSave['receipt']>){
 canvas.dataset['committedCommand']=receipt.id;
 canvas.dataset['committedRevision']=String(receipt.revision);
 if(profile&&committedWorld)profile.movementCommitted(receipt.id,receipt.revision,walkPosition(committedWorld.entities[actor]));
}
let residentCheckpoint=false;
let saving=false,failed=false,runtimeFailed=false,lastSave=0,saveNoticeRequested=false;
let retryTimer:ReturnType<typeof setTimeout>|undefined,retryCount=0;
function cancelRetry(){if(retryTimer!==undefined){clearTimeout(retryTimer);retryTimer=undefined;}}
function scheduleRetry(){if(retryCount>=3||retryTimer!==undefined||document.hidden||runtimeFailed)return;
 const delay=500*2**retryCount++;retryTimer=setTimeout(()=>{retryTimer=undefined;if(!document.hidden&&!runtimeFailed)void flush();},delay);
}
async function flush(announce=false){
 if(announce&&!runtimeFailed){saveNoticeRequested=true;say('Saving…');}
 if(saving)return;
 cancelRetry();
 saving=true;
 canvas.dataset['saveState']='pending';
 try{
  while(pending.length){
   const batch=activeBatch??=pending.slice();
   await session.commitBatch(batch.slice(),()=>{
    for(const next of batch)if(next.receipt){canvas.dataset['acceptedCommand']=next.receipt.id;canvas.dataset['acceptedRevision']=String(next.receipt.revision);}
   },raw=>{
    const next=pending[0];
    if(!next||next.raw!==raw)throw Error('Committed queue order mismatch');
    const committed=restore(raw);
    pendingView.retire();
    const before=committedWorld;
    if('entities' in committed){committedWorld=committed;if(before&&next.receipt)recordTerrainGesture(before,committed,actor,next.input);}
    const revision=next.receipt?.revision;
    motion.publish(next.motionAdmission?.epoch,revision!==undefined&&revision===committedWorld?.revision?revision:-1,next.motionAdmission?.from,committedWorld?walkPosition(committedWorld.entities[actor]):undefined,performance.now(),committedWorld?.clock,next.motionAdmission?.duration);
    pending.shift();batch.shift();dirty=true;
    if(next.receipt)acknowledge(next.receipt);
   });
   if(batch.length)throw Error('Incomplete batch finalization');
   activeBatch=undefined;
  }
  if(failed&&!runtimeFailed&&!document.hidden&&inputMode.allowsGameplay()){simulationClock.reset();last=undefined;runtime.start();}
  failed=false;retryCount=0;
  canvas.dataset['saveState']='saved';
  if(!runtimeFailed)say('World saved',!saveNoticeRequested);
  saveNoticeRequested=false;
 }catch(e){
  saveNoticeRequested=false;
  failed=true;
  canvas.dataset['saveState']='failed';
  pendingView.retire();
  motion.invalidate();
  runtime.suspend();
  cancelMovement();
  if(!runtime.actorSettled(actor))driveControl.disarmOnNextFrame();
  const kind=classifyStorageFailure(e);
  say('Save failed: '+message(e)+' — play paused');
  if(kind==='transient')scheduleRetry();
 }finally{saving=false;}
}
function save(input:unknown=null,announce=false){
 if(!failed&&!runtimeFailed&&pending.length<32&&(input!==null||pending.length===0)){
  const raw=runtime.save();
  pendingView.begin(pending.length,runtime.revision,presented);
  pending.push({raw,input});
  lastSave=runtime.tick;
 }
 return flush(announce);
}
function command(c:Record<string,unknown>,motionDuration?:number):CommandOutcome{
 placement.clear();
 function reject(reason:string):CommandOutcome{say(reason);return {status:'rejected',reason};}
 if(!inputMode.allowsGameplay())return {status:'rejected',reason:'Gameplay input unavailable'};
 if(shared){if(!send)return reject('Shared world still connecting');send(c);return {status:'forwarded'};}
 if(runtimeFailed)return {status:'rejected',reason:'Simulation paused'};
 if(failed)return reject('Save failed — use Save to retry before continuing');
 if(pending.length>=32)return reject('Saving backlog — wait before continuing');
 try{
  const input={...c,id:Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join(''),actor,revision:runtime.revision};
  // Read the exact synchronous command origin, not the older durable save:
  // autonomous gravity may already have changed the actor's height. This
  // metadata cannot be consumed before the matching journal finalization.
  const from=walking&&c['type']==='move'?runtime.actorPosition(actor):undefined;
  const motionAdmission=from?{epoch:motion.admission(),from,duration:motionDuration}:undefined;
  const prepared=runtime.dispatchPrepared(input);
  pendingView.begin(pending.length,input.revision,presented);
  pending.push({raw:prepared.raw,input,receipt:{id:input.id,revision:prepared.revision},motionAdmission});
  lastSave=runtime.tick;
  // The pending view may be exactly the already submitted picture. Only a
  // changed selection needs a new draw before durable publication.
  if(pendingView.select(committedWorld)!==presentedWorld)dirty=true;
  void flush();
  return {status:'submitted',id:input.id,revision:prepared.revision};
 }catch(e){return reject(message(e));}
}
let presented:PhysicalWorld|undefined,presentedTick=-1,presentedRevision=-1;
function currentWorld():PhysicalWorld|undefined{
 if(shared)return remote;
 if(pending.length||failed)return pendingView.select(committedWorld);
 if(presented&&presentedTick===runtime.tick&&presentedRevision===runtime.revision)return presented;
 const state=runtime.presentationSnapshot();
 if(!('entities' in state))throw Error('Physical world required');
 presented=state;presentedTick=runtime.tick;presentedRevision=runtime.revision;
 return state;
}
const quest=element('#quest',HTMLElement),action=element('#action',HTMLButtonElement);
const climbButton=element('#climb',HTMLButtonElement);
const sell=element('#sell',HTMLButtonElement);
const project=element('#project',HTMLButtonElement);
const gatherWood=element('#gather-wood',HTMLButtonElement),hotbarWood=element('#hotbar-wood',HTMLButtonElement);
let displayedTree:string|undefined;
for(const button of [gatherWood,hotbarWood]){
 let pressedTree:string|undefined;
 button.onpointerdown=e=>{if(e.isPrimary)pressedTree=displayedTree;};
 button.onpointercancel=button.onblur=()=>{pressedTree=undefined;};
 button.onclick=e=>{
  const id=e.detail>0?pressedTree:displayedTree;pressedTree=undefined;
  const w=currentWorld();
  if(!w||button.disabled||button.hidden||!inputMode.allowsGameplay()||pending.length||failed||runtimeFailed)return;
  if(id==='renew'&&w.woodland?.version===1)command({type:'renew-woodland'});
  else if(id&&id===nearestHarvestTree(w,actor))command({type:hasHatchet(w,actor)?'chop-hatchet':'harvest-renewable',tree:id});
 };
}
const nearbyResources=createNearbyResources();
function updateWoodland(w:PhysicalWorld){
 const visible=!shared&&w.generator===2;
 const id=visible?(w.woodland?.version===1?'renew':nearbyResources.tree(w,actor)):undefined;
 displayedTree=id;
 const tree=id?canonicalTree(w.seed,id):undefined;
 const due=w.woodland?.version===2?w.woodland.nextRegrowth:null;
 const equipped=hasHatchet(w,actor),yieldText=equipped?'+2':'+1';
 const label=id==='renew'?'Renew forest growth':tree?'Chop '+(tree.variant>.78?'birch':'pine')+' ('+yieldText+' wood)':due!==null?'Tree in '+Math.ceil((due-w.clock)/20)+'s':'Find a nearby tree';
 const short=id==='renew'?'Renew forest':tree?'Chop '+yieldText:due!==null?Math.ceil((due-w.clock)/20)+'s':'Find tree';
 const disabled=!id||!!pending.length||failed||runtimeFailed||!inputMode.allowsGameplay();
 for(const [button,show,text] of [[gatherWood,visible,label],[hotbarWood,visible&&rollingValley,short]] as const){
  if(button.hidden===show)button.hidden=!show;
  if(button.disabled!==disabled)button.disabled=disabled;
  if(button.textContent!==text)button.textContent=text;
 }
 if(visible&&hotbarWood.getAttribute('aria-label')!==label)hotbarWood.setAttribute('aria-label',label);
}
// Accessible nearby-resource fallback for a reachable rendered boulder.
const gatherStone=element('#gather-stone',HTMLButtonElement);
let displayedRock:{id:string;actor:ActorId}|undefined,pressedRock:typeof displayedRock;
gatherStone.onpointerdown=e=>{if(e.isPrimary)pressedRock=displayedRock;};
gatherStone.onpointercancel=gatherStone.onblur=()=>{pressedRock=undefined;};
gatherStone.onclick=e=>{
 const target=e.detail>0?pressedRock:displayedRock;pressedRock=undefined;
 const w=currentWorld();
 if(!target||!w||shared||!rollingValley||!walking||target.actor!==actor||
  gatherStone.hidden||gatherStone.disabled||!inputMode.allowsGameplay()||document.hidden||pending.length||failed||runtimeFailed)return;
 if(target.id===nearestCollectibleRock(w,actor))command({type:'collect-stone',rock:target.id});
};
const planSite=element('#shelter-site',HTMLButtonElement),buildPart=element('#shelter-step',HTMLButtonElement);
planSite.hidden=!rollingValley;
let baseSite:Position|undefined,partKey='',pressedPart='';
const bookmarkKey=key+'-camp-v1';
const report=document.createElement('p');
report.hidden=true;report.id='camp-report';planSite.before(report);
let temporary=false;
if(rollingValley){
 try{baseSite=readSite(localStorage.getItem(bookmarkKey));}catch{temporary=true;}
}
function showCamp(w:PhysicalWorld){
 report.hidden=!baseSite;
 report.textContent=baseSite?campReport(w,baseSite)+(temporary?' · Plan only available this session':''):'';
 planSite.textContent=baseSite?'Stop shelter plan · keep blocks':'Plan 3×3 shelter here · entrance south';
}
planSite.onclick=()=>{
 const w=currentWorld();
 if(!rollingValley||shared||!overlay.isOpen||!w||pending.length||failed||runtimeFailed)return;
 baseSite=baseSite?undefined:shelterSite(w,actor);
 try{
  if(baseSite)localStorage.setItem(bookmarkKey,JSON.stringify(baseSite));
  else localStorage.removeItem(bookmarkKey);
  temporary=false;
 }catch{temporary=true;}
 showCamp(w);
 placement.clear();clearAim();overlay.close();dirty=true;
};
function shelterAction(w:PhysicalWorld){
 if(!baseSite||!rollingValley||shared)return;
 const gate=gateAction(w,actor,baseSite,tool);
 if(gate)return {...gate,key:gate.position?JSON.stringify([actor,w.revision,tool,gate.position,'gate']):''};
 if(tool==='mine'){
  const position=doorwayCut(w,actor,baseSite);
  if(!position)return;
  return {label:'Mine south doorway · 1 block',position,key:JSON.stringify([actor,w.revision,tool,position])};
 }
 const step=shelterStep(w,actor,baseSite,tool);
 const position=step.position;
 return {...step,key:position?JSON.stringify([actor,w.revision,tool,position]):''};
}
function updateShelter(w:PhysicalWorld){
 if(buildPart.hidden===!!baseSite)buildPart.hidden=!baseSite;
 if(!baseSite)return;
 const action=shelterAction(w);
 partKey=action?.key??'';
 const disabled=!partKey||!!pending.length||failed||runtimeFailed||!inputMode.allowsGameplay();
 if(buildPart.disabled!==disabled)buildPart.disabled=disabled;
 const label=action?.label??'Shelter · select Earth or Stone';
 if(buildPart.textContent!==label)buildPart.textContent=label;
}
buildPart.onpointerdown=e=>{if(e.isPrimary)pressedPart=partKey;};
buildPart.onpointercancel=buildPart.onblur=()=>{pressedPart='';};
buildPart.onclick=e=>{
 const key=e.detail?pressedPart:partKey;pressedPart='';
 const w=currentWorld();
 if(!key||!w||buildPart.disabled||buildPart.hidden||document.hidden||pending.length||failed||runtimeFailed||!inputMode.allowsGameplay())return;
 const action=shelterAction(w);
 if(action?.position&&key===action.key){
  clearAim();const size=logicalSize();terrainInteraction(w,action.position,{x:size.width/2,y:size.height/2});dirty=true;
 }
};
const fieldCraft=element('#field-hatchet',HTMLButtonElement);
let craftActor:ActorId|undefined;
fieldCraft.onpointerdown=e=>{if(e.isPrimary)craftActor=actor;};
fieldCraft.onpointercancel=fieldCraft.onblur=()=>{craftActor=undefined;};
fieldCraft.onclick=e=>{
 const selected=e.detail>0?craftActor:actor;craftActor=undefined;
 const w=currentWorld();
 if(!w||selected!==actor||!rollingValley||shared||fieldCraft.hidden||fieldCraft.disabled||
    !inputMode.allowsGameplay()||document.hidden||pending.length||failed||runtimeFailed)return;
 const intent=resolveJournalSelection(w,actor,{actor,id:'hatchet'});
 if(intent)command(intent);
};
function updateNearbyStone(w:PhysicalWorld){
 const craftable=walking&&!!frontier&&!shared&&canCraftHatchet(w,actor);
 if(fieldCraft.hidden===craftable)fieldCraft.hidden=!craftable;
 const blocked=!craftable||!!pending.length||failed||runtimeFailed||!inputMode.allowsGameplay();
 if(fieldCraft.disabled!==blocked)fieldCraft.disabled=blocked;
 const id=rollingValley&&walking&&!!frontier&&!shared?nearbyResources.rock(w,actor):undefined;
 displayedRock=id?{id,actor}:undefined;
 const disabled=!id||!!pending.length||failed||runtimeFailed||!inputMode.allowsGameplay();
 if(gatherStone.hidden===!!id)gatherStone.hidden=!id;
 if(gatherStone.disabled!==disabled)gatherStone.disabled=disabled;
}
const survivalButton=element('#survival-action',HTMLButtonElement),survivalJournal=element('#survival-journal',HTMLElement);
const fieldSurvival=createFieldSurvival();
const encounterHint=element('#field-encounter',HTMLElement),discover=element('#survival-discover',HTMLButtonElement);
let displayedDiscovery:string|undefined,pressedDiscovery:string|undefined;
function discoveryKey(){
 const wildlife=fieldSurvival.encounter();
 return wildlife?(destination?.id===wildlife.node.id?'stop:':'track:')+wildlife.node.id:
  destination&&['Berries','Roots','Mushrooms','Goat','Chicken'].includes(destination.kind)?'stop-food':'find-food';
}
discover.onpointerdown=e=>{if(e.isPrimary)pressedDiscovery=displayedDiscovery;};
discover.onpointercancel=discover.onblur=()=>{pressedDiscovery=undefined;};
discover.onclick=e=>{
 const selected=e.detail>0?pressedDiscovery:displayedDiscovery;pressedDiscovery=undefined;
 const w=currentWorld();
 if(!w||!selected||discover.hidden||discover.disabled||shared||!rollingValley||survivalBusy()||!inputMode.allowsGameplay())return;
 if(fieldSurvival(w,actor,destination?.id)||selected!==discoveryKey())return;
 const wildlife=fieldSurvival.encounter();
 if(selected.startsWith('stop:')||selected==='stop-food')destination=undefined;
 else if(wildlife)destination=wildlife.node;
 else{
  const food=findFood(w,actor);
  if(!food){say('No harvestable food nearby · explore further or use your supplies.');return;}
  destination=food;
 }
 dirty=true;
};
let displayedSurvival:SurvivalIntent|undefined,pressedSurvival:SurvivalIntent|undefined;
function sameSurvival(a:SurvivalIntent|undefined,b:SurvivalIntent|undefined){return !!a&&!!b&&a.type===b.type&&('node' in a?'node' in b&&a.node===b.node:'crop' in a?'crop' in b&&a.crop===b.crop:'recipe' in b&&a.recipe===b.recipe);}
function survivalBusy(){return !!pending.length||failed||runtimeFailed||document.hidden;}
survivalButton.onpointerdown=e=>{if(e.isPrimary)pressedSurvival=displayedSurvival;};
survivalButton.onpointercancel=survivalButton.onblur=()=>{pressedSurvival=undefined;};
survivalButton.onclick=e=>{
 const selected=e.detail>0?pressedSurvival:displayedSurvival;pressedSurvival=undefined;
 const w=currentWorld();if(!w||!selected||survivalBusy()||shared||!rollingValley||survivalButton.hidden||survivalButton.disabled||!inputMode.allowsGameplay())return;
 const live=fieldSurvival(w,actor,destination?.id);
 if(sameSurvival(selected,live?.intent))command(selected);
};
function updateSurvival(w:PhysicalWorld){
 const field=fieldSurvival(w,actor,destination?.id),wildlife=fieldSurvival.encounter();
 const hint=wildlife?.hint??'';
 if(encounterHint.hidden===!!hint)encounterHint.hidden=!hint;
 if(encounterHint.textContent!==hint)encounterHint.textContent=hint;
 const discovery=!field?discoveryKey():undefined;
 displayedDiscovery=discovery;
 if(discover.hidden===!!discovery)discover.hidden=!discovery;
 const discoverBlocked=!discovery||survivalBusy()||!inputMode.allowsGameplay();
 if(discover.disabled!==discoverBlocked)discover.disabled=discoverBlocked;
 const discoverLabel=discovery?.startsWith('stop')?'Stop tracking':wildlife?'Track '+wildlife.node.kind.toLowerCase():'Find food';
 if(discover.textContent!==discoverLabel)discover.textContent=discoverLabel;
 displayedSurvival=field?.intent;
 if(survivalButton.hidden===!!field)survivalButton.hidden=!field;
 const blocked=!field||survivalBusy()||!inputMode.allowsGameplay();
 if(survivalButton.disabled!==blocked)survivalButton.disabled=blocked;
 if(field&&survivalButton.textContent!==field.label)survivalButton.textContent=field.label;
}
const survivalButtons=[['#eat-berries','berries'],['#eat-ration','ration'],['#cook-trail','trail'],['#cook-milk','milk'],['#cook-stew','stew'],['#cook-egg','egg'],['#feed-chicken','feedChicken'],['#feed-goat','feed'],['#breed-goats','breed'],['#root-garden','garden'],['#resident-care','care']] as const;
for(const [selector,key] of survivalButtons){
 const b=element(selector,HTMLButtonElement);
 b.onclick=()=>{const w=currentWorld();if(!w||shared||!rollingValley||!overlay.isOpen||survivalBusy()||b.disabled)return;
  const intent=kitchenSurvival(w,actor)[key];if(intent){overlay.close();command(intent);}
 };
}
function updateSurvivalJournal(w:PhysicalWorld){
 if(!rollingValley)return;
 survivalJournal.hidden=false;
 const model=kitchenSurvival(w,actor);
 for(const selector of ['#resident-care','#resident-care-status']){const e=element(selector,HTMLElement);if(e.hidden===model.careVisible)e.hidden=!model.careVisible;}
 for(const [selector,value] of [['#survival-stock',model.stock],['#survival-hint',model.hint],['#survival-nutrition',model.nutrition],['#survival-herd',model.herdStatus],['#survival-poultry',model.poultryStatus],['#survival-garden',model.gardenStatus],['#root-garden',model.gardenLabel],['#resident-care-status',model.careStatus],['#resident-care',model.careLabel]] as const){const e=element(selector,HTMLElement);if(e.textContent!==value)e.textContent=value;}
 for(const [selector,key] of survivalButtons){const e=element(selector,HTMLButtonElement),disabled=!model[key]||survivalBusy();if(e.disabled!==disabled)e.disabled=disabled;}
}
const updateHud=createHud({quest,action,climbButton,sell,project,inventory:element('#inventory',HTMLElement)},command);
let eyes:ReturnType<typeof explorer>|undefined,walking=false;
const renderingResources=new RenderingResources();
let renderer=createWorldRenderer(renderingResources);
const frontierQuery=params.get('frontier');
const terrainGeometry=adventureTerrain(launchSearch,shared);
const naturalTerrain=terrainGeometry==='surface';
const terrainLabel=element('#hud-terrain-style',HTMLElement);
terrainLabel.hidden=!naturalTerrain;
// New geometry uses the reference compositor until optimized composition is
// independently qualified. All other URLs retain the certified voxel options.
function frontierOptions():NonNullable<Parameters<typeof createFrontierGPU>[2]>{
 return naturalTerrain?{terrainGeometry,streamRegionalPacking:true,prewarmRegions:true}:
 {shaderMode:'fog-day',opaqueMode:'extended-depth-sky',earlyOpaqueDepth:true,omitProvedColorClear:true,cacheDrawUniforms:true,staticOcclusion:true,refineStaticOcclusion:true,compactStaticOcclusion:true,cacheVerticalGenerations:true,streamRegionalPacking:true,prewarmRegions:frontierQuery===null||continuousPreview};
}
const adaptiveGPU=(frontierQuery===null||continuousPreview||adventureMode)&&mobileGameplay;
// Start adaptive mobile voxel views at 560; only repeated preview-budget
// misses admit a bounded 480px emergency backing. Natural terrain is unchanged.
const gpuQuality=new MobileFrameQuality(adaptiveGPU&&!naturalTerrain?2:0,adaptiveGPU&&!naturalTerrain);let previousGPUFrame=false;
const graphicsKey='jozef-detailed-graphics-v1';
function storedGraphics(){try{return localStorage.getItem(graphicsKey);}catch{return null;}}
let frontierRequested=preferHardware3D(frontierQuery,adventureMode?'true':storedGraphics(),matchMedia('(pointer: coarse)').matches,navigator.maxTouchPoints,navigator.userAgent);
function rememberGraphics(enabled:boolean){try{localStorage.setItem(graphicsKey,String(enabled));}catch{/* Session preference remains available. */}}
let rasterWorker:RasterWorkerClient|undefined;
function prepareRasterWorker(){if(!frontierRequested){rasterWorker??=new RasterWorkerClient(renderingResources,()=>{dirty=true;});rasterWorker.warm();}return rasterWorker;}
prepareRasterWorker();
const frontierCanvas=document.createElement('canvas');frontierCanvas.id='frontier';frontierCanvas.hidden=true;
frontierCanvas.setAttribute('aria-hidden','true');frontierCanvas.style.pointerEvents='none';
canvas.after(frontierCanvas);
let frontier:ReturnType<typeof createFrontierGPU>;
let frontierThird=adventureMode||frontierQuery==='1',overlook=false;
let closed=false,presentationSuspended=false,canvasContextLost=false;
const frontierView=document.createElement('button');frontierView.id='frontier-view';frontierView.type='button';frontierView.textContent='First person';frontierView.hidden=true;
function syncFrontierPerspective(){
 frontier?.setThirdPerson(frontierThird);
 frontier?.setAdventureFigures(adventureMode);
 frontier?.setArmStyle(adventureMode?(overlook?'overlook':'explore'):'standard');
 frontierView.textContent=adventureMode?(frontierThird?(overlook?'First person':'Overlook'):'Explore'):(frontierThird?'First person':'Third person');
}
frontierView.onclick=()=>{
 if(adventureMode){if(!frontierThird){frontierThird=true;overlook=false;}else if(!overlook)overlook=true;else{frontierThird=false;overlook=false;}}
 else frontierThird=!frontierThird;
 syncFrontierPerspective();if(adventureMode)cameraControls();else invalidatePresentation();canvas.tabIndex=0;canvas.focus({preventScroll:true});
};
element('main',HTMLElement).append(frontierView);
if(frontierQuery==='1'){try{frontier=createFrontierGPU(frontierCanvas,renderingResources,frontierOptions());syncFrontierPerspective();}catch(error){say('Frontier graphics unavailable: '+message(error));}}
function recoverFrontierLoss(){
 camera.cancel();cancelMovement();const wasActive=!!frontier&&walking;frontier?.dispose();frontier=undefined;
 delete frontierCanvas.dataset['renderedRevision'];delete frontierCanvas.dataset['submittedProjection'];delete frontierCanvas.dataset['terrainGeometry'];
 if(naturalTerrain)terrainLabel.textContent=(rollingValley?'Rolling Valley trial':'Natural terrain trial')+' · not currently presented';
 if(presentationSuspended||closed||!wasActive)return;
 profile?.loss();walking=false;cameraControls();say('Graphics interrupted. Classic view preserves your world.');
}
frontierCanvas.addEventListener('webglcontextlost',event=>{event.preventDefault();recoverFrontierLoss();});
// Do not recreate a hidden or inactive GPU renderer merely because its old
// context restored. Explicit perspective entry or foreground recovery owns it.
frontierCanvas.addEventListener('webglcontextrestored',()=>{if(!closed&&!presentationSuspended)dirty=true;});
const walk=element('#explore',HTMLButtonElement),toggle=element('#view',HTMLButtonElement);
const help=element('main p',HTMLElement),original=help.textContent;
let stage:ReturnType<typeof createStage>|undefined;
const logicalSize=()=>stage?.size??{width:canvas.width,height:canvas.height};
const tapMarker=element('#adventure-target',HTMLElement);
const aimButton=element('#aim-action',HTMLButtonElement),journeyProgress=element('#journey-progress',HTMLElement),journeyGuide=element('#journey-guide',HTMLElement),reward=element('#gameplay-feedback',HTMLElement);
let aimSelection:AimSelection|undefined,pressedAim:AimSelection|undefined,feedbackWorld:PhysicalWorld|undefined,feedbackActor:ActorId|undefined,feedbackTimer:number|undefined;
let aimKey:string|undefined,aimHarvested:NonNullable<PhysicalWorld['woodland']>['harvested']|undefined;
let tappedPoint:{x:number;y:number}|undefined,tapHint='Tap a block';
const adventureTapAim=()=>adventureMode&&walking&&!!frontier&&frontierThird;
const hand=createHeldTool(element('#held-tool',HTMLElement),element('#aim-reticle',HTMLElement));
let queuedGesture:{gesture:TerrainGesture|ChopGesture;actor:ActorId;revision:number}|undefined;
let activeChop:{actor:ActorId;start:number}|undefined;
function recordTerrainGesture(before:PhysicalWorld,after:PhysicalWorld,id:ActorId,action:unknown){
 if(!walking||document.hidden||!inputMode.allowsGameplay())return;
 const gesture=woodlandGesture(before,after,id,action)??(!(frontier&&frontierThird)?terrainGesture(before,after,id,action):undefined);
 if(gesture)queuedGesture={gesture,actor:id,revision:after.revision};
}
function retireHand(){queuedGesture=undefined;activeChop=undefined;delete frontierCanvas.dataset['chopPhase'];hand.present(false,tool,false);hand.cancel();}
function paintHand(w:PhysicalWorld,visible:boolean){
 hand.present(visible&&inputMode.allowsGameplay(),tool,!!aimSelection);
 const queued=queuedGesture;
 if(queued&&w.revision>=queued.revision){
  queuedGesture=undefined;
  if(visible&&inputMode.allowsGameplay()&&queued.actor===actor&&w.revision===queued.revision&&
    (queued.gesture.kind==='chop'||(queued.gesture.kind==='mine'?tool==='mine':tool===queued.gesture.material)))hand.play(queued.gesture,reducedMotion.matches);
 }
}
function clearAim(label='Aim at terrain'){
 aimKey=undefined;aimSelection=undefined;pressedAim=undefined;tappedPoint=undefined;tapHint='Tap a block';
 if(!tapMarker.hidden)tapMarker.hidden=true;
 if(!aimButton.disabled)aimButton.disabled=true;
 if(aimButton.textContent!==label)aimButton.textContent=label;
}
function hideFeedback(){window.clearTimeout(feedbackTimer);feedbackTimer=undefined;reward.hidden=true;}
function updateJourney(w:PhysicalWorld){
 const completed=chapterProgress(w),progress='First Light & settlement · '+completed+'/5';
 if(journeyProgress.textContent!==progress)journeyProgress.textContent=progress;
 let guide=firstLightGuide(w,actor);
 if(walking&&(!frontier||!frontierThird)&&guide.startsWith('Beacon · '))guide=beaconBearing(w.entities[actor].position,site(w.seed),camera.yaw);
 if(journeyGuide.hidden===!!guide)journeyGuide.hidden=!guide;
 if(journeyGuide.textContent!==guide)journeyGuide.textContent=guide;
 if(feedbackWorld&&feedbackActor===actor&&inputMode.allowsGameplay()){
  const message=gameplayFeedback(feedbackWorld,w,actor);
  if(message){window.clearTimeout(feedbackTimer);reward.textContent=message;reward.hidden=false;feedbackTimer=window.setTimeout(hideFeedback,1400);}
 }
 feedbackWorld=w;feedbackActor=actor;
}
const camera=createCamera(canvas,()=>{placement.clear();clearAim();if(adventureTapAim())presentedWorld=undefined;hand.present(walking&&(!frontier||!frontierThird)&&inputMode.allowsGameplay(),tool,false);dirty=true;},logicalSize);
function aimView(){return {yaw:camera.yaw,pitch:camera.pitch,...logicalSize()};}
function pointHit(point:{x:number;y:number}):TerrainHit|undefined{const {width,height}=logicalSize();return frontier?frontier.pick(point.x*frontierCanvas.width/width,point.y*frontierCanvas.height/height):eyes?.pick(point.x,point.y);}
function centerHit(){const {width,height}=logicalSize();return pointHit({x:width/2,y:height/2});}
function updateAim(w:PhysicalWorld,moving:boolean){
 const tap=adventureTapAim(),first=walking&&(!frontier||!frontierThird),visible=first||tap;
 if(aimButton.hidden===visible)aimButton.hidden=!visible;
 if(!visible||!inputMode.allowsGameplay()||moving||(!shared&&(pending.length||failed||runtimeFailed))){clearAim(moving?'Hold still to aim':tap?'Tap a block':'Aim at terrain');paintHand(w,first);return;}
 // Regrowth changes the rendered forest without incrementing command revision.
 // Invalidate the aimed result only on a changed harvested map, not each tick.
 if(w.woodland?.harvested!==aimHarvested){
  aimHarvested=w.woodland?.harvested;
  if(tap&&aimSelection)clearAim('Tap a block');else aimKey=undefined;
 }
 if(tap){
  paintHand(w,false);
  if(aimSelection&&!aimContextCurrent(w,actor,tool,aimView(),aimSelection))clearAim('Tap a block');
  if(!aimSelection&&aimButton.textContent!==tapHint)aimButton.textContent=tapHint;
  return;
 }
 const lens=aimView(),p=w.entities[actor].position;
 const key=[actor,w.revision,p.x,p.y,p.z,lens.yaw,lens.pitch,lens.width,lens.height,tool].join('/');
 if(key===aimKey){paintHand(w,visible);return;}
 aimKey=key;
 const model=aimedTerrain(w,actor,tool,lens,centerHit());
 aimSelection=model.selection;
 if(aimButton.textContent!==model.label)aimButton.textContent=model.label;
 if(aimButton.disabled===!!model.selection)aimButton.disabled=!model.selection;
 paintHand(w,visible);
 const guide=firstLightGuide(w,actor);
 if(guide.startsWith('Beacon · ')){
  const text=beaconBearing(p,site(w.seed),lens.yaw);
  if(journeyGuide.textContent!==text)journeyGuide.textContent=text;
 }
}

function invalidatePresentation(){
 gpuQuality.resetSamples();previousGPUFrame=false;
 placement.clear();clearAim();retireHand();
 pendingView.retire();
 motion.invalidate();
 profile?.movementInterrupted();delete canvas.dataset['movementSubmittedRevision'];
 camera.cancel();
 cancelMovement();
 projection=undefined;
 picks=[];
 presentedWorld=undefined;
 delete frontierCanvas.dataset['renderedRevision'];delete frontierCanvas.dataset['submittedProjection'];delete frontierCanvas.dataset['terrainGeometry'];
 if(naturalTerrain)terrainLabel.textContent=(rollingValley?'Rolling Valley trial':'Natural terrain trial')+' · not currently presented';
 dirty=true;
}
function cameraControls(){
 if(!walking&&frontier){frontier.dispose();frontier=undefined;}
 const cinematic=!!frontier&&walking&&!presentationSuspended;
 frontierCanvas.hidden=!cinematic;frontierView.hidden=!cinematic;canvas.style.opacity=cinematic?'0':'1';
 stage?.setBackingActive(!cinematic&&!presentationSuspended);
 document.body.classList.toggle('frontier-active',cinematic);
 canvas.dataset['renderer']=cinematic?'webgl2':walking?'canvas-compatibility':'canvas-2d';
 document.body.classList.toggle('valley-adventure',adventureMode&&cinematic);
 if(!walking){eyes?.dispose();eyes=undefined;}
 aimButton.hidden=!walking||!!frontier&&frontierThird&&!adventureTapAim();
 profile?.change();
 walk.textContent=walking?'Exit 3D':'Walk 3D';
 toggle.textContent=walking||view==='valley'?'Classic 2D':'Valley view';
 help.textContent=walking?'Drag to look. Joystick moves relative to your view. Aim and use the action button, or tap a face.':original;
 canvas.setAttribute('aria-label',walking?(adventureMode&&cinematic&&frontierThird?'Third-person adventure':cinematic||!rasterWorker?'First-person world':'Preparing first-person world'):view==='valley'?'Valley view':'Classic world view');
 canvas.setAttribute('aria-busy',String(walking&&!cinematic&&!!rasterWorker));
 if(!presentationSuspended&&!document.hidden){
  if(!cinematic&&canvasContextLost)inputMode.setMode('lost');
  else if(cinematic&&inputMode.mode==='lost')inputMode.setMode(overlay.isOpen?'menu':'gameplay');
 }
 invalidatePresentation();
}
function prepareExplorer(first=false){
 if(first){frontierThird=false;overlook=false;}
 if(frontierRequested&&!frontier){
  eyes?.dispose();eyes=undefined;rasterWorker?.dispose();rasterWorker=undefined;
  try{frontier=createFrontierGPU(frontierCanvas,renderingResources,frontierOptions());}
  catch{frontier=undefined;}
  if(!frontier){frontierRequested=false;rememberGraphics(false);say('Detailed 3D unavailable — compatibility view retained.');}
 }
 syncFrontierPerspective();
 if(frontier){eyes?.dispose();eyes=undefined;rasterWorker?.dispose();rasterWorker=undefined;renderer.dispose();renderer=createWorldRenderer(renderingResources);}
 if(!frontier){const worker=prepareRasterWorker();eyes??=explorer(renderingResources,worker?{worker}:{});}
}
walk.onclick=()=>{
 try{if(!walking)prepareExplorer();}catch{say('3D unavailable. Other views are ready.');return;}
 walking=!walking;cameraControls();canvas.tabIndex=0;canvas.focus({preventScroll:true});
};
const actors={p1:gait(),p2:gait()};
const continuousPoses={p1:continuousPose('p1'),p2:continuousPose('p2')};
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 reducedMotion.addEventListener('change',()=>{motion.invalidate();dirty=true;});
let animating=false;
let presentedWorld:PhysicalWorld|undefined;
let picks:{x:number;y:number;position:Position}[]=[];
let lastHudWorld:PhysicalWorld|undefined,lastHudActor:ActorId|undefined,lastHud:ReturnType<typeof updateHud>|undefined;
let lastConstructionWorld:PhysicalWorld|undefined,lastConstructionActor:ActorId|undefined;
function movementFrame(revision:number,visual:Position){
 const submitted=profile?.movementFrame(revision,visual);
 if(submitted!==undefined)canvas.dataset['movementSubmittedRevision']=String(submitted);
}
function draw(w=currentWorld()){
 if(!w)return;
 listen(w,actor);
 const now=performance.now(),reduced=reducedMotion.matches;
 const interpolatedPeer=peerAt(now);
 const peerPosition=reduced?undefined:interpolatedPeer;
 const anchor=motion.take(w.revision,walkPosition(w.entities[actor]),w.clock);
 const poses={p1:continuousPoses.p1(w,now,reduced,actors.p1.sample(walkPosition(w.entities.p1),now,reduced,actor==='p1'?anchor:undefined,!!w.entities.p1.subcell)),p2:continuousPoses.p2(w,now,reduced,actors.p2.sample(walkPosition(w.entities.p2),now,reduced,actor==='p2'?anchor:undefined,!!w.entities.p2.subcell))};
 const locomotionPosition=w.locomotion?.[actor]?.position;
 if(locomotionPosition){const value=JSON.stringify(locomotionPosition);if(canvas.dataset['locomotionPosition']!==value)canvas.dataset['locomotionPosition']=value;}
 else if(canvas.dataset['locomotionPosition']!==undefined)delete canvas.dataset['locomotionPosition'];
 const localPose=poses[actor],otherPose=poses[actor==='p1'?'p2':'p1'];
 if(frontier&&frontierThird&&adventureMode){
  const queued=queuedGesture;
  if(queued&&queued.gesture.kind==='chop'&&w.revision>=queued.revision){
   queuedGesture=undefined;
   if(w.revision===queued.revision&&queued.actor===actor&&inputMode.allowsGameplay()&&!reduced)
    activeChop={actor,start:now};
  }
 }
 if(activeChop&&(activeChop.actor!==actor||now-activeChop.start>=CHOP_MS||!inputMode.allowsGameplay()||reduced||!walking||!frontierThird))activeChop=undefined;
 const strike=activeChop?chopPhase(now-activeChop.start):0;
 animating=localPose.moving||otherPose.moving||!!activeChop;
 placement.refresh(w,actor,tool,localPose.moving);
 const hud=lastHudWorld===w&&lastHudActor===actor&&lastHud?lastHud:updateHud(w,actor);
 lastHudWorld=w;lastHudActor=actor;lastHud=hud;
 if(rollingValley){updateBearing(w);updateWoodland(w);updateNearbyStone(w);updateSurvival(w);if(baseSite||!buildPart.hidden)updateShelter(w);}
 if(lastConstructionWorld!==w||lastConstructionActor!==actor||shownTapMode!==adventureTapAim()){
  updateConstruction(w);updateJourney(w);lastConstructionWorld=w;lastConstructionActor=actor;
 }
 if(overlay.isOpen){updateJournal(w,actor);updateSurvivalJournal(w);}
 profile?.rendererStart();
 if(frontier&&walking){
  const {width,height}=logicalSize(),ratio=Math.min(1,(adaptiveGPU?gpuQuality.pixels:720)/Math.max(width,height));
  frontier.resize(Math.round(width*ratio),Math.round(height*ratio));
  const pose=frontierThird||w.locomotion?.[actor]?localPose:{...localPose,visual:firstPersonPosition(w,w.entities[actor].position,localPose.visual,reduced)};
  frontier.render(w,actor,camera.yaw,camera.pitch,hud.target,pose,otherPose,reduced,strike,destination?.id);
  if(strike){const phase=String(strike);if(frontierCanvas.dataset['chopPhase']!==phase)frontierCanvas.dataset['chopPhase']=phase;}
  else if(frontierCanvas.dataset['chopPhase']!==undefined)delete frontierCanvas.dataset['chopPhase'];
  if(frontierCanvas.dataset['terrainGeometry']!==terrainGeometry)frontierCanvas.dataset['terrainGeometry']=terrainGeometry;
  if(naturalTerrain){const label=rollingValley?'Rolling Valley trial · active':'Natural terrain trial · active';if(terrainLabel.textContent!==label)terrainLabel.textContent=label;}
  profile?.rendererEnd();
  projection=undefined;picks=[];presentedWorld=w;
  updateAim(w,localPose.moving);
  movementFrame(w.revision,pose.visual);
  // A world revision alone cannot certify a newly resized/switched camera.
  // Publish the submitted projection only after successful GPU submission;
  // resize, loss, suspension and perspective invalidation retire it. This
  // is not a compositor acknowledgement (a browser screenshot must confirm).
  const submittedProjection=(frontierThird?'third':'first')+':'+frontierCanvas.width+'x'+frontierCanvas.height;
  if(frontierCanvas.dataset['submittedProjection']!==submittedProjection)frontierCanvas.dataset['submittedProjection']=submittedProjection;
  if(adaptiveGPU){const quality=String(gpuQuality.pixels);if(frontierCanvas.dataset['qualityPixels']!==quality)frontierCanvas.dataset['qualityPixels']=quality;}
  if(profile){const usage=renderingResources.report();profile.resources(usage.bytes,usage.peakBytes,usage.allocations,'frontier');profile.gpu(frontier.report());if(stage)profile.displayBacking(stage.report());}
  return true;
 }
 const rendered=renderer.render(ctx,{w,actor,reduced,peerPosition,localPose,otherPose,hud,walking,eyes,view,yaw:camera.yaw,pitch:camera.pitch,tracked:destination?.id});
 profile?.rendererEnd();
 if(profile?.traceActive&&walking&&eyes)profile.raster(eyes.resourceUsage().rebuilds);
 if(rendered.rendered){if(rendered.movementPosition)movementFrame(w.revision,rendered.movementPosition);projection=rendered.projection;picks=rendered.picks;presentedWorld=w;updateAim(w,localPose.moving);if(walking){if(canvas.getAttribute('aria-label')!=='First-person world')canvas.setAttribute('aria-label','First-person world');if(canvas.getAttribute('aria-busy')!=='false')canvas.setAttribute('aria-busy','false');}}
 if(profile){profile.opaqueUnderlay(renderer.omittedUnderlayPixels);const usage=renderingResources.report();profile.resources(usage.bytes,usage.peakBytes,usage.allocations,walking?'canvas-first':view);if(stage)profile.displayBacking(stage.report());}
 return rendered.rendered;
}
let lastMovement=-Infinity;
const steps=movementSteps();
function movementAllowed(now:number,continuous:boolean){
 return !document.hidden&&inputMode.allowsGameplay()&&(!continuous||now-lastMovement>=MOVE_INTERVAL);
}
function submitMovement(dx:number,dz:number,now:number,duration?:number){
 lastMovement=now;
 const started=profile?performance.now():0;
 const outcome=command({type:'move',dx,dz},duration);
 if(profile){
  profile.input(started);
  if(!walking)return;
  if(outcome.status==='submitted')profile.movementAccepted(outcome.id,outcome.revision,started,dx,dz);
  else if(outcome.status==='forwarded')profile.movementForwarded();
  else profile.movementRejected();
 }
}
function requestMovement(dx:number,dz:number,continuous=false,now=performance.now()){
 if(!movementAllowed(now,continuous)||!Number.isInteger(dx)||!Number.isInteger(dz)||Math.abs(dx)+Math.abs(dz)!==1)return;
 submitMovement(dx,dz,now);
}
function requestStickMovement(x:number,y:number,now:number,duration:number){
 if(!movementAllowed(now,true))return;
 const vector=walking?screenToGround(x,y,frontierViewYaw(camera.yaw,!!frontier&&frontierThird)):view==='valley'?valleyToGround(x,y):{x,z:y};
 // Advance on admitted attempts, even if terrain blocks one axis, so a
 // diagonal can still attempt the other axis at the next legal cadence.
 const step=steps.next(vector.x,vector.z);
 if(step)submitMovement(step.dx,step.dz,now,duration);
}
const driveControl=driveCadence();
let analogX=0,analogY=0,jumpRequested=false,settleCheckpoint=false;
if(!shared&&committedWorld?.locomotion?.[actor])driveControl.disarmOnNextFrame();
const useAnalog=()=>!shared&&params.get('locomotion')!=='0'&&(continuousPreview||adventureMode)&&walking&&!!frontier;
const cancelMovement=adventureInput(requestMovement,requestStickMovement,()=>{steps.reset();analogX=analogY=0;jumpRequested=false;},{enabled:()=>useAnalog()&&inputMode.allowsGameplay()&&!failed&&!runtimeFailed,sample:(x,y)=>{analogX=x;analogY=y;}},()=>adventureMode&&walking&&!!frontier,()=>inputMode.allowsGameplay()&&!failed&&!runtimeFailed);
const jumpButton=element('#jump',HTMLButtonElement);
jumpButton.onclick=()=>{if(useAnalog()&&inputMode.allowsGameplay())jumpRequested=true;};
window.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&e.target===canvas&&useAnalog()&&inputMode.allowsGameplay()){e.preventDefault();jumpRequested=true;}});
function admitDrive(now:number):boolean{
 const enabled=useAnalog();
 if(jumpButton.hidden===enabled)jumpButton.hidden=!enabled;
 if(shared||!inputMode.allowsGameplay()||runtimeFailed||failed)return false;
 const v=enabled?screenToGround(analogX,analogY,frontierViewYaw(camera.yaw,!!frontier&&frontierThird)):{x:0,z:0};
 const next=driveVector(v.x,v.z),jump=enabled&&jumpRequested;
 if(!driveControl.due(next,now,jump))return true;
 const outcome=command({type:'drive',x:next.x,z:next.z,jump,step:true});
 if(outcome.status==='submitted'){driveControl.accepted(next,now);jumpRequested=false;settleCheckpoint=true;return true;}
 // Do not advance an old held lease while a neutral release is blocked.
 return !!(next.x||next.z);
}

const shell=element('main',HTMLElement);

const inputMode=createInputMode({
 cancelCamera:()=>camera.cancel(),
 cancelMovement,
 shared,
 suspendSolo:()=>{simulationClock.reset();runtime.suspend();},
 resumeSolo:()=>{simulationClock.reset();last=undefined;if(!failed&&!runtimeFailed&&!document.hidden)runtime.start();},
 onChange:()=>{placement.clear();clearAim();retireHand();hideFeedback();pendingView.retire();motion.invalidate();dirty=true;},
});

stage=createStage(shell,canvas,{
 onResize:()=>invalidatePresentation(),
});
canvas.dataset['presentationState']='active';

const updateJournal=createChapterJournal(element('#hud-panel',HTMLElement),selection=>{
 if(!overlay.isOpen||document.hidden)return;
 const w=currentWorld();if(!w)return;
 const intent=resolveJournalSelection(w,actor,selection);
 if(!intent){updateJournal(w,actor);say('The project changed — review the journal and choose again.');return;}
 // Resume through the same input gate and route through durable command admission.
 overlay.close();command(intent);
});
const trail=element('#trail',HTMLElement),mapToggle=element('#map-toggle',HTMLButtonElement);
const mapBody=element('#map-body',HTMLElement),routes=element('#routes',HTMLElement),direction=element('#bearing',HTMLElement);
let destination:Pin|undefined;
const trackedTarget=createTrailTracker();
trail.hidden=!rollingValley;
function closeMap(){mapBody.hidden=true;mapToggle.setAttribute('aria-expanded','false');}
mapToggle.onclick=()=>{
 if(!rollingValley||!overlay.isOpen)return;
 if(!mapBody.hidden){closeMap();return;}
 const w=currentWorld();if(!w)return;
 mapBody.hidden=false;mapToggle.setAttribute('aria-expanded','true');
 const pins=survey(w,actor,baseSite),origin=interactionOrigin(w,actor);
 drawSurvey(element('#trail-map',HTMLCanvasElement),w,actor,pins);
 routes.replaceChildren();
 function route(label:string,target?:Pin){
  const b=document.createElement('button');b.type='button';b.textContent=label;
  b.onclick=()=>{destination=target;overlay.close();dirty=true;};
  routes.append(b);
 }
 const projectTarget=projectPin(w,actor);
 route('Follow projects · '+projectTarget.kind,projectTarget);
 const forecast=farmForecast(w);
 if(forecast){
  const note=document.createElement('p');note.style.gridColumn='1 / -1';note.textContent=forecast;routes.append(note);
 }
 for(const kind of ['Stone','Tree','Berries','Roots','Mushrooms','Goat','Chicken','Beacon','Shelter','Cottage','Field','Market','Mill','Pitch'] as const){
  const target=pins.find(pin=>pin.kind===kind);
  if(target)route('Track '+kind.toLowerCase()+' · '+Math.round(Math.hypot(target.x-origin.x,target.z-origin.z))+' blocks',target);
 }
 let goatNumber=0;
 for(const target of pins.filter(pin=>pin.id.startsWith(domesticPrefix)).sort((a,b)=>a.id.localeCompare(b.id))){
  const name=target.kind.toLowerCase()+(target.kind==='Herd goat'?' '+(++goatNumber):'');
  route('Track '+name+' · '+Math.round(Math.hypot(target.x-origin.x,target.z-origin.z))+' blocks',target);
 }
 if(destination)route('Stop tracking');
};
function updateBearing(w:PhysicalWorld){
 const q=destination;
 const target=q?trackedTarget(w,actor,q,baseSite):undefined;
 if(q&&!target){
  destination=undefined;
  if(q.id.startsWith(domesticPrefix))say('Animal unavailable · clear its pasture and reopen the map.');
  else if(['Tree','Stone','Berries','Roots','Mushrooms','Goat','Chicken'].includes(q.kind))say('No more nearby '+q.kind.toLowerCase()+' · explore and reopen the map.');
 }else if(q&&target&&q.id!=='project'&&q.id!==target.id){
  // Keep following the next live resource without opening the menu again.
  destination=target;
 }
 const visible=!!target&&walking;
 if(direction.hidden===visible)direction.hidden=!visible;
 if(visible&&target){
  if(direction.dataset['target']!==target.id)direction.dataset['target']=target.id;
  const label=bearing(interactionOrigin(w,actor),target,frontier?frontierViewYaw(camera.yaw,frontierThird):camera.yaw);
  if(direction.textContent!==label)direction.textContent=label;
 }else if(direction.dataset['target']!==undefined)delete direction.dataset['target'];
}
const overlay=createOverlay(shell,{
 onOpenChange:open=>{
  backupMenu?.(open);
  inputMode.setMode(open?'menu':document.hidden?'hidden':'gameplay');
  closeMap();
  if(open){const w=currentWorld();if(w){updateJournal(w,actor);updateSurvivalJournal(w);if(rollingValley)showCamp(w);}}
 },
 onPerspective:next=>{
  if(next==='adventure'){
   adventureMode=true;frontierRequested=true;frontierThird=true;overlook=false;
   try{prepareExplorer();}catch{say('3D unavailable');return;}
   walking=true;
  }else{
   if(next==='first'){adventureMode=false;try{prepareExplorer(true);}catch{say('3D unavailable');return;}}
   walking=next==='first';if(next!=='first')view=next;
  }
  cameraControls();
 },
 onObjectives:()=>{dirty=true;},
 onAccessibleMovement:()=>{cancelMovement();dirty=true;},
 inventoryText:()=>element('#inventory',HTMLElement).textContent??'',
 lookInverted:axis=>camera.inverted(axis),
 onLookInversion:(axis,value)=>camera.setInversion(axis,value),
 detailedGraphics:()=>frontierRequested,
 onDetailedGraphics:enabled=>{
  frontierRequested=enabled;
  if(!enabled){frontier?.dispose();frontier=undefined;}
  if(walking){
   try{
    if(enabled){eyes?.dispose();eyes=undefined;rasterWorker?.dispose();rasterWorker=undefined;}
    prepareExplorer(!adventureMode);
    if(enabled&&!frontier)throw Error('WebGL2 unavailable');
   }catch{
    frontier?.dispose();frontier=undefined;frontierRequested=false;rememberGraphics(false);
    try{prepareExplorer();}catch{walking=false;}
    cameraControls();say('Detailed 3D unavailable — compatibility view retained.');return false;
   }
   cameraControls();
  }
  rememberGraphics(frontierRequested);
  return frontierRequested;
 },
});

const toolButtons={mine:element('#hud-mine',HTMLButtonElement),dirt:element('#hud-earth',HTMLButtonElement),stone:element('#hud-stone',HTMLButtonElement)};
const hotbar=element('#hotbar',HTMLElement);
const hotbarButtons={mine:element('#hotbar-mine',HTMLButtonElement),dirt:element('#hotbar-earth',HTMLButtonElement),stone:element('#hotbar-stone',HTMLButtonElement)};
const modeButton=element('#mode',HTMLButtonElement),toolNote=element('#hud-build-note',HTMLElement);
hotbar.hidden=!rollingValley;modeButton.hidden=rollingValley;
let shownTool:TerrainTool|undefined,shownEarth=-1,shownStone=-1,shownTapMode=false;
function updateConstruction(w:PhysicalWorld){
 const stock=w.players[actor];
 const tap=adventureTapAim();
 if(shownTool===tool&&shownEarth===stock.dirt&&shownStone===stock.stone&&shownTapMode===tap)return;
 shownTool=tool;shownEarth=stock.dirt;shownStone=stock.stone;shownTapMode=tap;
 const model=terrainToolView(tool,stock);
 for(const slot of model.slots){
  const button=toolButtons[slot.id],pressed=String(slot.selected);
  if(button.disabled===slot.available)button.disabled=!slot.available;
  if(button.textContent!==slot.label)button.textContent=slot.label;
  if(button.getAttribute('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed);
 }
 if(rollingValley)for(const slot of hotbarSlots(tool,stock)){
  const button=hotbarButtons[slot.id],pressed=String(slot.selected);
  if(button.disabled===slot.available)button.disabled=!slot.available;
  if(button.textContent!==slot.short)button.textContent=slot.short;
  if(button.getAttribute('aria-label')!==slot.label)button.setAttribute('aria-label',slot.label);
  if(button.getAttribute('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed);
 }
 const label=tap?'Tool: '+model.label:model.label,note=tap?'Tap a terrain block, then use the highlighted action.':model.note;
 if(modeButton.textContent!==label)modeButton.textContent=label;
 if(toolNote.textContent!==note)toolNote.textContent=note;
}
function selectTool(next:TerrainTool){
 const w=currentWorld();
 if(!w||!canEquip(next,w.players[actor]))return;
 placement.clear();clearAim();tool=next;updateConstruction(w);dirty=true;
 if(overlay.isInventoryShortcut)overlay.close();
}
for(const choice of ['mine','dirt','stone'] as const){
 toolButtons[choice].onclick=()=>selectTool(choice);
 hotbarButtons[choice].onclick=e=>{if(rollingValley&&inputMode.allowsGameplay()&&!hotbarButtons[choice].disabled){selectTool(choice);if(e.detail>0)canvas.focus({preventScroll:true});}};
}
window.addEventListener('keydown',e=>{
 if(!rollingValley||e.target!==canvas||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||!inputMode.allowsGameplay())return;
 const choice=e.code==='Digit1'?'mine':e.code==='Digit2'?'dirt':e.code==='Digit3'?'stone':undefined;
 if(choice){e.preventDefault();selectTool(choice);}
});
modeButton.onclick=()=>{
 const w=currentWorld();
 if(w)selectTool(nextTerrainTool(tool,w.players[actor]));
};
const reviewButton=element('#hud-review-placement',HTMLButtonElement);
reviewButton.onclick=()=>{
 placement.clear();reviewPlacement=!reviewPlacement;
 reviewButton.setAttribute('aria-pressed',String(reviewPlacement));
 reviewButton.textContent=reviewPlacement?'Placement review on':'Placement review off';
};
function confirmPlacement(){
 if(!inputMode.allowsGameplay()||document.hidden||(!shared&&(pending.length||failed||runtimeFailed))){placement.clear();return;}
 const w=currentWorld();if(!w){placement.clear();return;}
 const intent=placement.take(w,actor,tool);
 if(intent)command(intent);
}
function terrainInteraction(w:PhysicalWorld,position:Position,point:{x:number;y:number}){
 if(tool==='mine'){command({type:'mine',position});return;}
 if(!reviewPlacement){command({type:'build',position,material:tool});return;}
 // A tap marker identifies the selected face on the submitted view; it
 // deliberately does not pretend to be a world-space block mesh.
 if(!shared&&(pending.length||failed||runtimeFailed))return;
 const {width,height}=logicalSize();
 const outline=walking?(frontier?perspectiveOutline(position,q=>frontier?.project(q),frontierCanvas.width,frontierCanvas.height):perspectiveOutline(position,q=>eyes?.project(q),width,height)):
  view==='classic'&&projection?classicOutline(position,projection,width,height):view==='valley'?valleyOutline(position,w.entities[actor].position,width,height):undefined;
 placement.select(w,actor,position,tool,point.x/width,point.y/height,outline);
}
aimButton.onpointerdown=e=>{if(e.isPrimary)pressedAim=aimSelection;};
aimButton.onpointercancel=()=>{pressedAim=undefined;};
aimButton.onblur=()=>{pressedAim=undefined;};
aimButton.onclick=e=>{
 const selection=e.detail>0?pressedAim:aimSelection;pressedAim=undefined;
 if(!selection||!sameAim(selection,aimSelection)||!inputMode.allowsGameplay()||document.hidden||(!shared&&(pending.length||failed||runtimeFailed)))return;
 const w=currentWorld();if(!w)return;
 if(adventureTapAim()&&(!presentedWorld||animating||w.revision!==presentedWorld.revision||!samePosition(interactionOrigin(w,actor),interactionOrigin(presentedWorld,actor)))){clearAim('Tap a block');dirty=true;return;}
 const lens=aimView(),point=adventureTapAim()?tappedPoint:{x:lens.width/2,y:lens.height/2};
 const position=point?resolveAim(w,actor,tool,lens,pointHit(point),selection):undefined;
 if(position&&point){clearAim();if(selection.tree!==undefined)command({type:hasHatchet(w,actor)?'chop-hatchet':'harvest-renewable',tree:selection.tree});else if(selection.rock!==undefined)command({type:'collect-stone',rock:selection.rock});else terrainInteraction(w,position,point);dirty=true;}
 else{clearAim(adventureTapAim()?'Tap a block':'Aim at terrain');dirty=true;}
 canvas.tabIndex=0;canvas.focus({preventScroll:true});
};
window.addEventListener('blur',()=>{placement.clear();clearAim();retireHand();hideFeedback();dirty=true;});
toggle.onclick=()=>{view=walking||view==='valley'?'classic':'valley';walking=false;cameraControls();canvas.tabIndex=0;canvas.focus({preventScroll:true});};
element('#save',HTMLElement).onclick=()=>{retryCount=0;return save(null,true);};
canvas.addEventListener('pointerdown',e=>{if(inputMode.allowsGameplay()){placement.clear();camera.begin(e,walking);}});
canvas.addEventListener('pointerup',e=>{
 const point=camera.finish(e);
 // A pending cosmetic redraw is not a geometry invalidation. Resize and
 // perspective changes clear presentedWorld; authoritative revision and actor
 // coordinates are checked below before using the last rendered hit map.
 if(!point||!inputMode.allowsGameplay()||!presentedWorld)return;
 const current=currentWorld();
 if(!current||current.revision!==presentedWorld.revision||!samePosition(interactionOrigin(current,actor),interactionOrigin(presentedWorld,actor))||(current.locomotion?.[actor]&&animating))return;
 const {x,y}=point;
 if(walking){
  const {width,height}=logicalSize();
  const hit=pointHit(point);
  if(adventureTapAim()){
   // An explicit tap selects, not mutates. The same presented screen point,
   // revision, actor, tool and canonical face must survive until activation.
   clearAim('Tap a block');
   if(!shared&&(pending.length||failed||runtimeFailed))return;
   const model=aimedTerrain(current,actor,tool,aimView(),hit);
   aimHarvested=current.woodland?.harvested;aimSelection=model.selection;tapHint=hit?model.label:'Tap a block';
   aimButton.textContent=tapHint;aimButton.disabled=!model.selection;
   if(model.selection){tappedPoint={...point};tapMarker.style.left=x/width*100+'%';tapMarker.style.top=y/height*100+'%';tapMarker.hidden=false;}
   dirty=true;return;
  }
  if(hit?.tree!==undefined){const model=aimedTerrain(current,actor,tool,aimView(),hit);if(model.selection)command({type:hasHatchet(current,actor)?'chop-hatchet':'harvest-renewable',tree:hit.tree});else say(model.label);}
  else if(hit?.rock!==undefined){const model=aimedTerrain(current,actor,tool,aimView(),hit);if(model.selection)command({type:'collect-stone',rock:hit.rock});else say(model.label);}
  else if(hit)terrainInteraction(current,tool==='mine'?hit.position:hit.adjacent,point);
  return;
 }
 let position:Position;
 if(view==='classic'){
  if(!projection)return;
  position=classicTileFromLogical(projection,x,y);
 }else{
  const hit=[...picks].reverse().find(t=>Math.abs(t.x-x)/19+Math.abs(t.y-y)/10<=1);
  if(!hit)return;
  position={...hit.position,y:hit.position.y+(tool==='mine'?0:1)};
 }
 terrainInteraction(current,position,point);
});
canvas.addEventListener('contextlost',event=>{
 event.preventDefault();canvasContextLost=true;renderer.dispose();eyes?.dispose();eyes=undefined;rasterWorker?.dispose();rasterWorker=undefined;
 if(presentationSuspended||closed||(walking&&frontier))return;
 inputMode.setMode('lost');profile?.loss();profile?.movementInterrupted();invalidatePresentation();say('Restoring picture…');
});
canvas.addEventListener('contextrestored',()=>{
 canvasContextLost=false;if(presentationSuspended||closed)return;
 renderer.dispose();renderer=createWorldRenderer(renderingResources);
 if(walking&&frontier)return; // the inactive input canvas is not the visible GPU view
 eyes?.dispose();eyes=undefined;walking=false;cameraControls();
 inputMode.setMode(document.hidden?'hidden':overlay.isOpen?'menu':'gameplay');say('Picture restored');
});
function suspendPresentation(){
 if(presentationSuspended)return;presentationSuspended=true;profile?.movementInterrupted();invalidatePresentation();
 renderer.dispose();eyes?.dispose();eyes=undefined;rasterWorker?.dispose();rasterWorker=undefined;frontier?.dispose();frontier=undefined;
 frontierCanvas.hidden=true;frontierView.hidden=true;stage?.setBackingActive(false);
 canvas.dataset['presentationState']='suspended';canvas.dataset['suspendedRenderBytes']=String(renderingResources.report().bytes);
 delete frontierCanvas.dataset['gpuBytes'];delete frontierCanvas.dataset['target'];
 if(profile&&stage)profile.displayBacking(stage.report());
}
function resumePresentation(){
 if(closed||!presentationSuspended||document.hidden)return;
 renderer=createWorldRenderer(renderingResources);presentationSuspended=false;prepareRasterWorker();
 // Reconstruct only the desired perspective against the currently committed
 // world. Never restore a serialized/cached hit map or resume old pointer input.
 if(walking){try{prepareExplorer();}catch(error){frontier?.dispose();frontier=undefined;eyes?.dispose();eyes=undefined;walking=false;say('3D recovery interrupted. Other views are ready.');}}
 cameraControls();canvas.dataset['presentationState']='active';
 if(profile&&stage)profile.displayBacking(stage.report());
}
window.addEventListener('pagehide',event=>{
 inputMode.setMode('hidden');suspendPresentation();
 if(independentScheduling){runtimeTasks.stop();simulationClock.reset();}
 if(!event.persisted){closed=true;stage?.dispose();}
});
window.addEventListener('pageshow',event=>{
 if(!event.persisted||document.hidden)return;resumePresentation();
 if(independentScheduling){simulationClock.reset();runtimeTasks.start();}
 inputMode.setMode(canvasContextLost&&!(walking&&frontier)?'lost':overlay.isOpen?'menu':'gameplay');
});
// Snapshot admission, physics and checkpoint scheduling remain serialized on
// the JS task queue, but Adventure progress no longer depends on rAF delivery.
function simulate(now:number,elapsed:number,inFrame:boolean){
 const started=profile?performance.now():0;
 let n=0;
 if(!shared&&!runtimeFailed&&!failed&&inputMode.allowsGameplay()&&!document.hidden){
  try{if(admitDrive(now)){const care=runtime.residentHerdFeeds();n=runtime.advance(elapsed);if(runtime.residentHerdFeeds()>care)residentCheckpoint=true;}}
  catch(error){runtimeFailed=true;pendingView.retire();motion.invalidate();runtime.suspend();cancelMovement();profile?.error();say('Simulation paused: '+message(error)+' — reload to recover the last saved world.');}
 }
 if(!shared)profile?.simulation(started,inFrame);
 return n;
}
function checkpointIfDue(){
 if(!shared&&!runtimeFailed&&!failed&&!saving&&!pending.length){
  // Checkpoint only settled input or the existing periodic tick threshold.
  // Discrete commands still enter the durable journal immediately.
  if(residentCheckpoint){residentCheckpoint=false;void save();}
  else if(settleCheckpoint&&runtime.actorSettled(actor)){settleCheckpoint=false;void save();}
  else if(runtime.tick-lastSave>=600)void save();
 }
}
const runtimeTasks=separateRuntimeTasks({
 schedule:(delay,work)=>window.setTimeout(work,delay),cancel:handle=>window.clearTimeout(handle)
},()=>{
 const now=performance.now();
 const active=!closed&&!document.hidden&&!failed&&!runtimeFailed&&inputMode.allowsGameplay();
 const elapsed=simulationClock.sample(now,active);
 if(active)simulate(now,elapsed,false);
},()=>{if(!closed&&!document.hidden)checkpointIfDue();});
let lastObservedSimulationTick=-1;
function frame(now:number){
 if(closed)return;
 profile?.frame(now);
 const elapsed=last===undefined||now<last?0:now-last;
 if(adaptiveGPU&&previousGPUFrame&&walking&&frontier&&!document.hidden&&!presentationSuspended&&inputMode.allowsGameplay()&&gpuQuality.observe(elapsed))dirty=true;
 previousGPUFrame=false;
 let n=0;
 if(independentScheduling){
  // Only request presentation of a newly observed canonical tick; render
  // interpolation and camera changes retain their own existing dirty paths.
  if(runtime.tick!==lastObservedSimulationTick){lastObservedSimulationTick=runtime.tick;n=1;}
 }else{
  n=simulate(now,elapsed,true);
  checkpointIfDue();
 }
 last=now;
 if(!document.hidden&&!presentationSuspended&&inputMode.mode!=='lost'&&(n||dirty||travel||animating)){
  const start=profile?performance.now():0;
  try{const w=currentWorld();if(needsPresentation(w,presentedWorld,dirty,!!travel,animating)){const rendered=draw(w);dirty=false;previousGPUFrame=rendered===true&&walking&&!!frontier;if(rendered)profile?.draw(walking?'walking':view,start);}}
  catch(error){
   // A draw can observe CONTEXT_LOST_WEBGL before the queued DOM loss event.
   // Both signal orders share the same disposal/recovery and user status.
   if(walking&&frontier?.isLost()){recoverFrontierLoss();}
   else if(walking){profile?.error();eyes?.dispose();eyes=undefined;walking=false;cameraControls();say('3D interrupted. Returned to the previous view.');}
   else{profile?.error();say('Drawing interrupted. '+message(error));dirty=false;}
  }
 }
 profile?.finishFrame();
 requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  overlay.close();inputMode.setMode('hidden');suspendPresentation();
  if(independentScheduling){runtimeTasks.stop();simulationClock.reset();}
  if(!shared){cancelRetry();void save();}
 }else{
  if(independentScheduling){simulationClock.reset();runtimeTasks.start();}
  resumePresentation();inputMode.setMode(canvasContextLost&&!(walking&&frontier)?'lost':overlay.isOpen?'menu':'gameplay');
 }
});
if(shared)void connectShared();
requestAnimationFrame(frame);

if(adventureMode){
 try{prepareExplorer();walking=true;cameraControls();}catch{walking=false;cameraControls();say('Adventure graphics unavailable — use other views.');}
}else if(frontierQuery==='1'&&frontierRequested&&frontier){walking=true;cameraControls();}
if(document.hidden){inputMode.setMode('hidden');suspendPresentation();}
else if(independentScheduling)runtimeTasks.start();
phoneHud();
