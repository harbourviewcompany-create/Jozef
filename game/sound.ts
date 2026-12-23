import {weather} from './weather.js';
import type {ActorId,PhysicalWorld} from '../packages/world-kernel/contracts.js';

// Sound follows confirmed inventory and chapter transitions, never predicted input.
export function sound(button:HTMLButtonElement){
 let audio:AudioContext|undefined,enabled=false,voices=0;
 let ambient:GainNode|undefined;
 function startAmbience(bus:AudioContext){
  if(ambient)return;
  const buffer=bus.createBuffer(1,bus.sampleRate*2,bus.sampleRate),data=buffer.getChannelData(0);
  let seed=12345,last=0;
  for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;last=.94*last+.06*(seed/2147483648-1);data[i]=last;}
  const source=bus.createBufferSource(),filter=bus.createBiquadFilter(),gain=bus.createGain();
  source.buffer=buffer;source.loop=true;filter.type='lowpass';filter.frequency.value=850;gain.gain.value=0;
  source.connect(filter).connect(gain).connect(bus.destination);source.start();ambient=gain;
 }
 let previous:{stage:string;stock:number;grain:number}|undefined;
 function play(notes:readonly number[]){
  const bus=audio;
  if(!enabled||document.hidden||bus?.state!=='running')return;
  for(const [i,note] of notes.entries()){
   if(voices>=6)break;
   const tone=bus.createOscillator(),gain=bus.createGain(),at=bus.currentTime+.09*i;
   tone.type='sine';tone.frequency.value=note;
   gain.gain.setValueAtTime(.0001,at);
   gain.gain.exponentialRampToValueAtTime(.07,at+.012);
   gain.gain.exponentialRampToValueAtTime(.0001,at+.38);
   tone.connect(gain).connect(bus.destination);
   tone.onended=()=>{tone.disconnect();gain.disconnect();voices--;};
   voices++;tone.start(at);tone.stop(at+.4);
  }
 }
 function reflect(){
  button.setAttribute('aria-pressed',String(enabled));
  button.textContent=enabled?'Sound on':'Sound off';
 }
 function unavailable(){enabled=false;reflect();}
 let generation=0,closed=false,pageSuspended=false;
 async function reconcile(){
  const bus=audio,version=++generation;
  if(!bus||closed)return;
  try{
   if(enabled&&!document.hidden&&!pageSuspended){
    await bus.resume();
    if(version!==generation||closed||!enabled||document.hidden||pageSuspended)return;
    startAmbience(bus);
   }else await bus.suspend();
  }catch{
   if(version===generation&&!closed){unavailable();button.textContent='No audio';button.disabled=true;}
  }
 }
 button.onclick=()=>{
  if(closed)return;
  try{audio??=new AudioContext();}
  catch{unavailable();button.textContent='No audio';button.disabled=true;return;}
  enabled=!enabled;reflect();
  void reconcile();
 };
 document.addEventListener('visibilitychange',()=>{void reconcile();});
 window.addEventListener('pagehide',event=>{
  if(event.persisted){pageSuspended=true;void reconcile();return;}
  closed=true;++generation;enabled=false;reflect();
  if(audio)void audio.close().catch(()=>{});
 });
 window.addEventListener('pageshow',()=>{pageSuspended=false;void reconcile();});
 return (w:PhysicalWorld,id:ActorId)=>{
  if(enabled&&!document.hidden&&!pageSuspended&&audio?.state==='running'&&ambient){
   const {rain,wind}=weather(w.seed,w.clock);
   ambient.gain.setTargetAtTime(.015+rain*.12+Math.abs(wind)*.035,audio.currentTime,.25);
  }
  const stock=w.players[id].dirt+w.players[id].stone;
  const next={stage:w.settlement?.plan??w.beacon?.stage??'site',stock,grain:w.settlement?.grain??0};
  const old=previous;previous=next;
  if(!old||!enabled)return;
  try{
   if(next.stage!==old.stage)play(next.stage==='feast'?[330,415,494,659,988]:[247,330,494]);
   else if(next.grain>old.grain)play([554,659]);
   else if(stock!==old.stock)play(stock>old.stock?[196,294]:[147]);
  }catch{unavailable();}
 };
}
