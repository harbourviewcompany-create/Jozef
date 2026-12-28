import {runFrontierCertification} from './frontier-certification.js';
const element=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const start=element<HTMLButtonElement>('start'),cancel=element<HTMLButtonElement>('cancel'),download=element<HTMLButtonElement>('export');
const status=element('status'),host=element('display'),result=element('result');
let controller:AbortController|undefined,report:string|undefined,reverse=false;
start.onclick=async()=>{
 if(controller)return;controller=new AbortController();start.disabled=true;cancel.disabled=false;download.disabled=true;report=undefined;result.textContent='';status.textContent='Measuring — keep the page visible.';
 try{
  const value=await runFrontierCertification(host,controller.signal,reverse);
  reverse=!reverse;
  report=JSON.stringify(value,null,2);result.textContent=report;download.disabled=false;status.textContent='Diagnostic completed. Export and retain the whole report; release certification is separate.';
 }catch(error){status.textContent='Not certified: '+String(error);}
 finally{controller=undefined;start.disabled=false;cancel.disabled=true;}
};
cancel.onclick=()=>controller?.abort();
document.addEventListener('visibilitychange',()=>{if(document.hidden)controller?.abort();});
download.onclick=()=>{if(!report)return;const url=URL.createObjectURL(new Blob([report],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='frontier-gpu-certification.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
