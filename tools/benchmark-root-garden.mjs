import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const load=async dir=>{
 const at=p=>import(pathToFileURL(resolve(dir,p)).href);
 const {createPhysicalWorld}=await at('packages/world-kernel/physical.js'),{Runtime}=await at('packages/runtime/index.js'),{site}=await at('packages/world-kernel/founding.js'),{canonicalSurvival,survivalPosition}=await at('packages/world-kernel/survival.js');
 const {createFieldSurvival}=await at('game/survival-hud.js'),{createSurvivalProjection}=await at('game/survival-projection.js');
 const fixture=createPhysicalWorld(17,2),place=(w,p)=>({...w,entities:{...w.entities,p1:{...w.entities.p1,position:p}}});
 let r=new Runtime(place({...fixture,players:{...fixture.players,p1:{dirt:5,stone:3}}},site(17)));r.start();
 for(const intent of [{type:'found'},{type:'light'},{type:'settle',plan:'cottage'},{type:'settle',plan:'field'}])r.dispatchPrepared({...intent,id:'p'+r.revision,actor:'p1',revision:r.revision});
 const root=canonicalSurvival(17,'1,1,1');r=new Runtime(place(r.snapshot(),survivalPosition(r.snapshot(),root)));r.start();r.dispatchPrepared({type:'forage',node:root.id,id:'p'+r.revision,actor:'p1',revision:r.revision});
 const common=r.presentationSnapshot();const samples=Array.from({length:200},(_,i)=>place(common,{x:20+i%9,y:2,z:20+Math.floor(i/9)%9}));
 return {run(batches){const field=createFieldSurvival(),projection=createSurvivalProjection();let result=[];const start=performance.now();
 for(let n=0;n<batches;n++){result=[];for(const w of samples)result.push([field(w,'p1'),projection(w,'p1')]);}
 return {ms:performance.now()-start,digest:createHash('sha256').update(JSON.stringify(result)).digest('hex')};}};
};
if(!process.argv[2])throw Error('Usage: node tools/benchmark-root-garden.mjs <predecessor .typed-build>');
const a=await load(process.argv[2]),b=await load('.typed-build');
a.run(1);b.run(1);for(let i=0;i<5;i++){let x,y;if(i%2){y=b.run(10);x=a.run(10);}else{x=a.run(10);y=b.run(10);}if(x.digest!==y.digest)throw Error('Old non-garden projection differs');console.log(JSON.stringify({i,old:x,new:y}));}
