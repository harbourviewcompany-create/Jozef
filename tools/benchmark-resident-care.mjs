import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
const load=async dir=>{
 const at=p=>import(pathToFileURL(resolve(dir,p)).href);
 const {createPhysicalWorld,stepPhysical}=await at('packages/world-kernel/physical.js'),{Runtime}=await at('packages/runtime/index.js'),{site}=await at('packages/world-kernel/founding.js'),{plot}=await at('packages/world-kernel/settlement.js'),{canonicalSurvival,survivalPosition}=await at('packages/world-kernel/survival.js');
 const start=createPhysicalWorld(17,2),place=(w,p)=>({...w,entities:{...w.entities,p1:{...w.entities.p1,position:p}}});
 function act(w,steps){const r=new Runtime(w);r.start();for(const step of steps)r.dispatchPrepared({...step,actor:'p1',revision:r.revision,id:'bench'+r.revision});return r.snapshot();}
 let w=act(place({...start,players:{...start.players,p1:{dirt:5,stone:3}}},site(17)),[{type:'found'},{type:'light'},{type:'settle',plan:'cottage'},{type:'settle',plan:'field'}]);
 for(const i of [0,1]){const n=canonicalSurvival(17,'1,1,'+i);w=act(place(w,survivalPosition(w,n)),[{type:'forage',node:n.id}]);}
 w=act(place(w,plot(17,'cottage')),[{type:'cook-food',recipe:'trail'}]);
 const goat=canonicalSurvival(17,'1,1,2');w=act(place(w,survivalPosition(w,goat)),[{type:'tame-goat',node:goat.id}]);w=place(w,plot(17,'cottage'));
 return {run(enabled=false){let s=enabled?act(w,[{type:'set-herd-care',enabled:true}]):w;const t=performance.now();for(let i=0;i<5000;i++)s=stepPhysical(s);return {ms:performance.now()-t,hash:createHash('sha256').update(JSON.stringify(s)).digest('hex'),feeds:s.survival.feeds,grain:s.settlement.grain}}};
};
if(!process.argv[2])throw Error('Usage: node tools/benchmark-resident-care.mjs <predecessor .typed-build>');
const old=await load(process.argv[2]),next=await load('.typed-build');
old.run();next.run();next.run(true);for(let i=0;i<5;i++){let a,b;if(i%2){b=next.run();a=old.run();}else{a=old.run();b=next.run();}const c=next.run(true);if(a.hash!==b.hash)throw Error('legacy default differs');console.log(JSON.stringify({i,old:a,new:b,care:c}));}
