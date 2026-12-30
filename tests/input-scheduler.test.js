import test from 'node:test';
import assert from 'node:assert/strict';
import {adventureInput} from '../.typed-build/game/input.js';
import {movementSteps,screenToGround,frontierViewYaw,MOVE_INTERVAL} from '../.typed-build/game/steering.js';
import {createInputMode} from '../.typed-build/game/input-mode.js';

// Deterministic DOM/timer model; deliberately not native-device certification.
class Fake extends EventTarget {
 constructor(dataset={}){super();this.dataset=dataset;this.captures=new Set();this.props=new Map();this.style={setProperty:(k,v)=>this.props.set(k,v)};}
 getBoundingClientRect(){return {left:0,top:0,width:86,height:86,right:86,bottom:86};}
 setPointerCapture(id){this.captures.add(id);}
 hasPointerCapture(id){return this.captures.has(id);}
 releasePointerCapture(id){this.captures.delete(id);this.emit('lostpointercapture',{pointerId:id});}
 emit(type,fields={}){const e=new Event(type,{cancelable:true});for(const[k,v]of Object.entries(fields))Object.defineProperty(e,k,{value:v});this.dispatchEvent(e);}
}
function fixture(){
 let now=0,seq=0,yaw=0,third=false,last=-Infinity,reset=0,clockSkew=false;
 const jobs=new Map(),pad=new Fake(),button=new Fake({move:'-1,0'}),win=new Fake(),doc=new Fake(),moves=[],attempts=[];
 win.setTimeout=(fn,ms)=>{const id=++seq;jobs.set(id,{fn,at:now+ms});return id;};
 win.clearTimeout=id=>jobs.delete(id);
 doc.hidden=false;doc.querySelector=()=>pad;doc.querySelectorAll=()=>[button];
 globalThis.window=win;globalThis.document=doc;globalThis.HTMLElement=class HTMLElement extends Fake{};
 Object.defineProperty(globalThis,'performance',{configurable:true,value:{now:()=>now}});
 const advance=(elapsed,stall=false)=>{
  const end=now+elapsed;
  if(stall)now=end;
  while(true){const next=[...jobs].sort((a,b)=>a[1].at-b[1].at)[0];if(!next||next[1].at>end)break;jobs.delete(next[0]);now=stall?end:next[1].at;next[1].fn();}
  now=end;
 };
 const planner=movementSteps();
 const stop=adventureInput((dx,dz,continuous=false)=>{if(!mode.allowsGameplay()||doc.hidden||continuous&&now-last<MOVE_INTERVAL)return;last=now;moves.push({dx,dz,at:now,kind:'key'});},(x,y,at)=>{
  attempts.push(now);const admitted=at??(now+(clockSkew&&attempts.length%2?.7:0));if(!mode.allowsGameplay()||doc.hidden||admitted-last<MOVE_INTERVAL)return;
  const v=screenToGround(x,y,frontierViewYaw(yaw,third));const step=planner.next(v.x,v.z);if(step){last=admitted;moves.push({...step,at:admitted,kind:'stick'});}
 },()=>{reset++;planner.reset();});
 let mode=createInputMode({cancelCamera:()=>{},cancelMovement:stop,shared:false});
 const press=(x,y,id=1)=>pad.emit('pointerdown',{pointerId:id,button:0,clientX:43+x,clientY:43+y});
 const drag=(x,y,id=1)=>pad.emit('pointermove',{pointerId:id,clientX:43+x,clientY:43+y});
 const end=(type='pointerup',id=1)=>pad.emit(type,{pointerId:id});
 return {pad,button,win,doc,moves,attempts,jobs,advance,press,drag,end,stop,mode,set clockSkew(v){clockSkew=v;},set yaw(v){yaw=v;},set third(v){third=v;},get reset(){return reset;},get now(){return now;}};
}
function lifecycle(name,fn){
 test(name,()=>{
  const keys=['window','document','HTMLElement','performance'];
  const original=keys.map(key=>Object.getOwnPropertyDescriptor(globalThis,key));
  try{fn(fixture());}finally{
   keys.forEach((key,i)=>{if(original[i])Object.defineProperty(globalThis,key,original[i]);else delete globalThis[key];});
  }
 });
}
lifecycle('neutral contact never starts a repeat or world command',f=>{f.press(0,0);f.advance(120000);assert.equal(f.jobs.size,0);assert.equal(f.moves.length,0);f.end();assert.equal(f.pad.captures.size,0);});
lifecycle('full left and camera rotation in a single hold',f=>{f.press(-24,0);f.advance(190);assert.deepEqual(f.moves.map(m=>[m.dx,m.dz]),[[0,1],[0,1]]);f.yaw=Math.PI/2;f.advance(190);assert.deepEqual([f.moves.at(-1).dx,f.moves.at(-1).dz],[-1,0]);f.end();assert.equal(f.jobs.size,0);f.advance(6000);assert.equal(f.moves.length,3);});
lifecycle('pressure accelerates and decelerates without exceeding full cadence',f=>{f.press(12,0);assert.equal(f.moves.length,1);f.advance(80);f.drag(24,0);f.advance(109);assert.equal(f.moves.length,1);f.advance(1);assert.equal(f.moves.length,2);f.drag(12,0);f.advance(480);assert.equal(f.moves.length,2);f.advance(20);assert.equal(f.moves.length,3);assert.ok(f.moves.every((m,i)=>!i||m.at-f.moves[i-1].at>=190));});
lifecycle('non-owner pointer and button cannot steal a held gesture',f=>{f.press(-24,0);f.press(24,0,2);f.drag(24,0,2);f.end('pointercancel',2);f.button.emit('pointerdown',{pointerId:3,button:0});f.advance(570);assert.equal(f.moves.length,4);assert.ok(f.moves.every(m=>m.dx===0&&m.dz===1));f.end();assert.equal(f.pad.captures.size,0);});
lifecycle('neutral clears pending timeouts and diagonal residual',f=>{f.press(-17,-17);f.advance(190);f.drag(0,0);const count=f.moves.length;f.advance(5000);assert.equal(f.moves.length,count);assert.equal(f.jobs.size,0);f.drag(24,0);assert.deepEqual([f.moves.at(-1).dx,f.moves.at(-1).dz],[0,-1]);f.end();});
for(const [name,cancel]of [['pointercancel',f=>f.end('pointercancel')],['lost pointer capture',f=>f.pad.releasePointerCapture(1)],['blur',f=>f.win.emit('blur')],['pagehide',f=>f.win.emit('pagehide')],['hidden',f=>{f.doc.hidden=true;f.doc.emit('visibilitychange');}],['menu',f=>f.mode.setMode('menu')],['renderer loss',f=>f.mode.setMode('lost')],['presentation resize',f=>f.stop()]])lifecycle('interruption: '+name,f=>{f.press(-24,0);f.advance(190);cancel(f);const count=f.moves.length;f.advance(12000);assert.equal(f.moves.length,count);assert.equal(f.jobs.size,0);assert.equal(f.pad.captures.size,0);});
lifecycle('browser scheduling gap never submits catch-up burst',f=>{f.press(-24,0);f.advance(5000,true);assert.equal(f.moves.length,2);assert.equal(f.jobs.size,1);f.advance(189);assert.equal(f.moves.length,2);f.advance(1);assert.equal(f.moves.length,3);});
lifecycle('accessibility button and keyboard retain compass axes',f=>{f.yaw=Math.PI/2;f.button.emit('pointerdown',{pointerId:1,button:0});f.advance(330);f.button.emit('pointerup',{pointerId:1});assert.deepEqual(f.moves.map(m=>[m.dx,m.dz]),[[-1,0],[-1,0]]);f.win.emit('keydown',{key:'ArrowDown',repeat:false});assert.deepEqual([f.moves.at(-1).dx,f.moves.at(-1).dz],[0,1]);});
lifecycle('stress: 2000 gestures interrupted, no leaked capture/timeout or over-cadence',f=>{for(let i=0;i<2000;i++){f.yaw=i*.095;f.third=!!(i%2);f.press(Math.cos(i)*28,Math.sin(i)*28);f.advance(i%4?20:700);f.end(i%3?'pointerup':'pointercancel');assert.equal(f.jobs.size,0);assert.equal(f.pad.captures.size,0);}assert.ok(f.moves.every((m,i)=>!i||m.at-f.moves[i-1].at>=190));});

lifecycle('held joystick uses the same admission timestamp despite timer/handler clock drift',f=>{
 f.clockSkew=true;f.press(-24,0);f.advance(1900);
 assert.equal(f.attempts.length,11);assert.equal(f.moves.length,11);
 assert.ok(f.moves.every((m,i)=>!i||m.at-f.moves[i-1].at===190));f.end();
});
lifecycle('crossing neutral and reversing within one cadence resumes at the next legal step',f=>{
 f.press(-24,0);f.advance(80);f.drag(0,0);f.drag(24,0);
 f.advance(109);assert.equal(f.moves.length,1);f.advance(1);
 assert.deepEqual(f.moves.map(m=>[m.dx,m.dz]),[[0,1],[0,-1]]);f.end();
});
lifecycle('capture refusal still supports outside-control drag and release; second touch cannot steal it',f=>{
 f.pad.setPointerCapture=()=>{throw Error('capture refused');};
 f.press(-24,0);f.advance(190);
 f.win.emit('pointermove',{pointerId:1,clientX:90,clientY:43});
 f.win.emit('pointerup',{pointerId:2});
 f.advance(190);assert.deepEqual(f.moves.map(m=>[m.dx,m.dz]),[[0,1],[0,1],[0,-1]]);
 f.win.emit('pointerup',{pointerId:1});f.advance(5000);
 assert.equal(f.moves.length,3);assert.equal(f.jobs.size,0);assert.equal(f.pad.props.get('--jx'),'0px');
});
lifecycle('silently revoked established capture retires the held joystick safely',f=>{
 f.press(-24,0);f.pad.captures.clear();f.advance(5000);
 assert.equal(f.moves.length,1);assert.equal(f.jobs.size,0);
 assert.equal(f.pad.props.get('--jx'),'0px');
});
