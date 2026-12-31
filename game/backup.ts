import {replaceCheckpoint} from '../packages/persistence/indexed.js';

// Solo saves live only in this browser, so ask it to keep them and let the
// player hold a copy.
export function soloBackup(db:IDBDatabase,key:string,current:()=>string,say:(s:string)=>void){
 void navigator.storage?.persist?.().catch(()=>false);
 const before=document.querySelector('#hud-close');
 if(!before)return;
 const button=(id:string,label:string)=>{
  const b=document.createElement('button');b.id=id;b.type='button';b.textContent=label;before.before(b);return b;
 };
 const file=document.createElement('input');file.type='file';file.accept='.json,application/json';file.hidden=true;before.before(file);
 button('hud-export','Export save').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([current()],{type:'application/json'}));
  link.download='jozef-save-'+new Date().toISOString().slice(0,10)+'.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
 };
 button('hud-import','Import save').onclick=()=>file.click();
 file.onchange=async()=>{
  const chosen=file.files?.[0];file.value='';
  if(!chosen||!confirm('Replace the world on this device with the chosen save?'))return;
  try{await replaceCheckpoint(db,key,await chosen.text());location.reload();}
  catch{say('That file is not a valid save. Nothing changed.');}
 };
}
