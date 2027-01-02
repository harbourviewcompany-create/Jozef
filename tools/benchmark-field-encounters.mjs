import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
async function load(root){
 const get=p=>import(pathToFileURL(resolve(root,p)).href);
 const {createPhysicalWorld}=await get('packages/world-kernel/physical.js');
 const {canonicalSurvival,survivalPosition}=await get('packages/world-kernel/survival.js');
 const {createFieldSurvival}=await get('game/survival-hud.js');
 const w=createPhysicalWorld(17,2),worlds=[];
 for(const i of [0,1,2,3,4]){
  const n=canonicalSurvival(w.seed,'1,1,'+i),p=survivalPosition(w,n);
  for(let dx=-5;dx<=5;dx++)for(let dz=-3;dz<=3;dz++)worlds.push({...w,entities:{...w.entities,p1:{...w.entities.p1,position:{...p,x:p.x+dx,z:p.z+dz}}}});
 }
 return ()=>{
  const select=createFieldSurvival(),hash=createHash('sha256'),start=performance.now();let encounters=0;
  for(let i=0;i<5000;i++){
   const selected=select(worlds[i%worlds.length],'p1');
   hash.update(JSON.stringify(selected??null));
   if(select.encounter?.())encounters++;
  }
  return {ms:performance.now()-start,digest:hash.digest('hex'),encounters};
 };
}
if(!process.argv[2])throw Error('Pass the predecessor .typed-build path');
const old=await load(process.argv[2]),next=await load('.typed-build');old();next();
for(let i=0;i<5;i++){let a,b;if(i%2){b=next();a=old();}else{a=old();b=next();}
 if(a.digest!==b.digest)throw Error('Canonical field action changed');
 console.log(JSON.stringify({i,old:a,new:b}));
}
