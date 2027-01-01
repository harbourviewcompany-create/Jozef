import {replaceCheckpoint,readImportBackup} from '../packages/persistence/indexed.js';
import type {TerrainGenerator} from '../packages/world-kernel/contracts.js';

// Solo saves live only in this browser, so ask it to keep them and let the
// player hold a copy. Imports replace only their own geography's save slot.
export function soloBackup(db:IDBDatabase,key:string,generator:TerrainGenerator,current:()=>string,ready:()=>boolean,say:(s:string)=>void){
 void navigator.storage?.persist?.().catch(()=>false);
 const before=document.querySelector('#hud-close');
 if(!before)return;
 const button=(id:string,label:string)=>{
  const b=document.createElement('button');b.id=id;b.type='button';b.textContent=label;before.before(b);return b;
 };
 const file=document.createElement('input');file.type='file';file.accept='.json,application/json';file.hidden=true;before.before(file);
 function download(raw:string,name:string){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
  link.download=name+'-'+new Date().toISOString().slice(0,10)+'.json';
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
 }
 button('hud-export','Export save').onclick=()=>download(current(),'jozef-save');
 const prior=button('hud-export-import-previous','Export pre-import save');prior.hidden=true;
 let verifiedPrior:string|null=null,menuGeneration=0;
 // Read only in the paused menu, not during gameplay/startup. Resolve before
 // the tap so Safari can download inside the player's direct activation.
 const menuChanged=(open:boolean)=>{
  const generation=++menuGeneration;verifiedPrior=null;prior.hidden=true;
  if(open)void readImportBackup(db,key).then(raw=>{
   if(generation===menuGeneration){verifiedPrior=raw;prior.hidden=raw===null;}
  },()=>{});
 };
 prior.onclick=()=>{if(verifiedPrior!==null)download(verifiedPrior,'jozef-pre-import');};
 const importer=button('hud-import','Import save');
 importer.onclick=()=>file.click();
 let importing=false;
 file.onchange=async()=>{
  const chosen=file.files?.[0];file.value='';
  if(!chosen||importing)return;
  if(!ready()){say('Finish saving or recover the current world before importing.');return;}
  if(!confirm('Replace the world on this device with the chosen save? The current saved world will become the latest pre-import recovery copy.'))return;
  importing=true;importer.disabled=true;
  try{const raw=await chosen.text();if(!ready())throw Error('Save pending');await replaceCheckpoint(db,key,raw,generator);location.reload();}
  catch(error){
   const reason=error instanceof Error?error.message:'';
   if(reason==='Different Valley geography')say('This save belongs to a different Valley geography. Nothing changed.');
   else if(/Save pending|World changed in another session|Current save|Current Valley|current journal/.test(reason))say('The current save could not be safely replaced. Nothing changed. Finish saving or reload to recover.');
   else say('That file is not a valid save. Nothing changed.');
  }finally{importing=false;importer.disabled=false;}
 };
 return menuChanged;
}
