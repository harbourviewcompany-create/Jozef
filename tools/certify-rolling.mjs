import {webkit,devices,expect} from '@playwright/test';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {once} from 'node:events';
import {rollingSceneStats,rollingSceneVisible} from './rolling-scene.mjs';

const local='http://127.0.0.1:8097/';
const live=process.argv[2];
const stage=live?'live':'packaged';
const server=spawn('python3',['-u','-m','http.server','8097','--bind','127.0.0.1','--directory','cloud/public'],{stdio:['ignore','pipe','ignore']});
let browser;
try{
 await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Static server failed');})]);
 await mkdir('rolling-evidence',{recursive:true});
 browser=await webkit.launch();
 const errors=[];
 async function capture(url,label){
  const page=await browser.newPage(devices['iPhone 13']);
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  await expect(page.locator('#hud-build-id')).toHaveText('Living Valley · '+process.env.GITHUB_SHA.slice(0,8));
  await expect(page.locator('main')).toHaveAttribute('data-world-profile','rolling');
  await expect(page).toHaveTitle('Jozef’s World Reborn — Rolling Valley');
  const generator=await page.evaluate(async()=>{
   const {openWorldDB,readCheckpoint}=await import('/packages/persistence/indexed.js');
   const db=await openWorldDB();try{return (await readCheckpoint(db,'jozef-reborn-rolling-valley-v2'))?.generator;}finally{db.close();}
  });
  expect(generator).toBe(2);
  await expect(page.locator('#world')).toHaveAttribute('data-renderer','webgl2');
  await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
  await expect(page.locator('#frontier')).toHaveAttribute('data-submitted-projection',/^third:/);
  for(const id of ['frontier','hotbar','joystick','jump'])await expect(page.locator('#'+id)).toBeVisible();
  // A successful draw submission is not proof that a frame was composited.
  // Inspect the centre between the HUD and joystick; retain the initial
  // screenshot even if WebKit has not yet presented the submitted framebuffer.
  let png,pixels,stats,attempts=0;
  await expect.poll(async()=>{
   png=await page.screenshot({scale:'css'});
   if(attempts++===0)await writeFile('rolling-evidence/'+label+'-initial.png',png);
   pixels=await page.evaluate(async data=>{
    const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
    const canvas=document.createElement('canvas');canvas.width=48;canvas.height=64;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(img,img.width*.25,img.height*.25,img.width*.5,img.height*.4,0,0,48,64);
    return Array.from(ctx.getImageData(0,0,48,64).data).filter((_,i)=>i%4!==3);
   },png.toString('base64'));
   stats=rollingSceneStats(pixels);
   return rollingSceneVisible(stats);
  },{timeout:15000,message:label+' must show a real opening world before any movement'}).toBe(true);
  await writeFile('rolling-evidence/'+label+'.png',png);
  console.log(label,'opening scene',JSON.stringify({attempts,...stats}));
  return {page,pixels};
 }
 const reference=await capture(local+'?play=valley&terrain=surface&geography=rolling',stage+'-reference');
 await reference.page.close();
 function compare(pixels,label){
  const difference=pixels.reduce((sum,x,i)=>sum+Math.abs(x-reference.pixels[i]),0)/pixels.length;
  console.log(label,'mean RGB difference',difference);
  expect(difference).toBeLessThan(12);
 }
 const root=live||local;
 const direct=await capture(root,stage);compare(direct.pixels,stage);await direct.page.close();
 // Reproduce query appenders and the static index entry; do not assume the
 // address that the operator's browser receives is an empty query string.
 if(!live){
  const index=await capture(local+'index.html?offline=1',stage+'-index');compare(index.pixels,stage+'-index');await index.page.close();
 }
 const tracked=new URL(root);tracked.searchParams.set('utm_source','chatgpt.com');
 const {page,pixels}=await capture(tracked.href,stage+'-tracked');compare(pixels,stage+'-tracked');
 const b=await page.locator('#joystick').boundingBox();
 await page.mouse.move(b.x+b.width/2,b.y+b.height/2);
 await page.mouse.down();
 try{
  await page.mouse.move(b.x+b.width/2,b.y+b.height*.82);
  const position=()=>page.locator('#world').getAttribute('data-locomotion-position').then(JSON.parse);
  await expect.poll(position).toBeTruthy();
  const start=await position();
  await expect.poll(async()=>{const p=await position();return Math.hypot(p.x-start.x,p.z-start.z);}).toBeGreaterThan(256);
 }finally{await page.mouse.up();}
 await page.screenshot({path:'rolling-evidence/'+stage+'-moved.png',scale:'css'});
 await page.close();
 expect(errors).toEqual([]);
}finally{server.kill();await browser?.close();}
