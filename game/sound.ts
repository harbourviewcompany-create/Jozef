import type {ActorId,PhysicalWorld} from '../packages/world-kernel/contracts.js';

// Sound follows confirmed inventory and chapter transitions, never predicted input.
export function sound(button:HTMLButtonElement){
 let audio:AudioContext|undefined,enabled=false,voices=0;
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
 button.onclick=async()=>{
  try{
   audio??=new AudioContext();
   enabled=!enabled;reflect();
   if(enabled){await audio.resume();play([330,494,659]);}
   else await audio.suspend();
  }catch{unavailable();button.textContent='No audio';button.disabled=true;}
 };
 document.addEventListener('visibilitychange',()=>{
  if(audio&&enabled)void (document.hidden?audio.suspend():audio.resume()).catch(unavailable);
 });
 window.addEventListener('pagehide',event=>{
  if(!event.persisted&&audio){enabled=false;void audio.close().catch(unavailable);}
 });
 return (w:PhysicalWorld,id:ActorId)=>{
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
