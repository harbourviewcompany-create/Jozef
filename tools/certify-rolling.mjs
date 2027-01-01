import {webkit,devices,expect} from '@playwright/test';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {once} from 'node:events';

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
  await expect(page.locator('#world')).toHaveAttribute('data-renderer','webgl2');
  await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
  await expect(page.locator('#frontier')).toHaveAttribute('data-submitted-projection',/^third:/);
  for(const id of ['frontier','hotbar','joystick','jump'])await expect(page.locator('#'+id)).toBeVisible();
  const png=await page.screenshot({path:'rolling-evidence/'+label+'.png',scale:'css'});
  // Compare the central scene separately from the HUD and reject blank views.
  const pixels=await page.evaluate(async data=>{
   const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
   const canvas=document.createElement('canvas');canvas.width=48;canvas.height=64;
   const ctx=canvas.getContext('2d');
   ctx.drawImage(img,0,img.height*.2,img.width,img.height*.55,0,0,48,64);
   return Array.from(ctx.getImageData(0,0,48,64).data).filter((_,i)=>i%4!==3);
  },png.toString('base64'));
  expect(new Set(pixels).size).toBeGreaterThan(40);
  return {page,pixels};
 }
 const reference=await capture(local+'?play=valley&terrain=surface&geography=rolling',stage+'-reference');
 await reference.page.close();
 const {page,pixels}=await capture(live||local,stage);
 const difference=pixels.reduce((sum,x,i)=>sum+Math.abs(x-reference.pixels[i]),0)/pixels.length;
 console.log(stage,'mean RGB difference',difference);
 expect(difference).toBeLessThan(12);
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
 expect(errors).toEqual([]);
}finally{server.kill();await browser?.close();}
