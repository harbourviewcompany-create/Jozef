// Standalone local runner avoids changing shared gameplay ports or CI settings.
import {chromium,webkit,devices} from '@playwright/test';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const browserName=process.argv[2]??'chromium',out=resolve(process.argv[3]??'/workspace/scratch/jw310-graphics');
if(!['chromium','webkit'].includes(browserName))throw Error('Choose chromium or webkit');
await mkdir(out,{recursive:true});
const server=spawn('python3',['-m','http.server','4331','--bind','127.0.0.1','--directory','.typed-build'],{stdio:'ignore'});
let browser;const reports=[];
try{
 for(let i=0;i<30;i++){try{if((await fetch('http://127.0.0.1:4331/benchmarks/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await ({chromium,webkit})[browserName].launch({headless:true});
 const page=await browser.newPage(browserName==='webkit'?devices['iPhone 13']:{viewport:{width:390,height:664}});
 page.on('console',m=>{if(m.type()==='error')console.error('browser:',m.text());});
 page.on('pageerror',error=>console.error('page:',error));
 await page.goto('http://127.0.0.1:4331/benchmarks/');await page.waitForFunction(()=>typeof window.runGraphicsBenchmark==='function');
 for(const kind of ['cpu','webgl2','babylon']){
  const report=await page.evaluate(kind=>window.runGraphicsBenchmark(kind,120),kind);reports.push(report);
  console.log(JSON.stringify(report));
  if(report.unavailable)throw Error('Renderer unavailable '+kind+': '+report.unavailable);
  await page.locator('#stage').screenshot({path:resolve(out,browserName+'-'+kind+'.png')});
  report.disposal=await page.evaluate(()=>window.graphicsDispose());
  if(!report.disposal.disposed||report.disposal.estimatedBufferBytes!==0)throw Error('Disposal failure '+kind+': '+JSON.stringify(report.disposal));
  if(report.screenshotEvidence.distinctSampledColors<=4)throw Error('Blank renderer '+kind);
 }
 await writeFile(resolve(out,browserName+'-report.json'),JSON.stringify(reports,null,2));
}finally{await writeFile(resolve(out,browserName+'-report.json'),JSON.stringify(reports,null,2));await browser?.close();server.kill();}
