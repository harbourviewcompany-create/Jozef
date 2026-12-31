const {test,expect}=require('@playwright/test');
const url='http://127.0.0.1:8080/';

// Wait for a successful submission matching the requested perspective and
// current backing dimensions, then allow browser compositing. A DOM revision
// may be unchanged while the old projection is stretched during rotation.
// Assert actual screenshot pixels in the uncluttered center, not DOM visibility.
async function captureFrontier(page,info,label,mode){
 const frontier=page.locator('#frontier');
 const expected=await page.locator('main').evaluate(e=>{
  const r=e.getBoundingClientRect(),stageScale=Math.min(1,960/Math.max(r.width,r.height));
  const w=Math.max(1,Math.round(r.width*stageScale)),h=Math.max(1,Math.round(r.height*stageScale));
  const scale=Math.min(1,720/Math.max(w,h));return Math.round(w*scale)+'x'+Math.round(h*scale);
 });
 await expect(frontier).toHaveAttribute('data-submitted-projection',mode+':'+expected);
 await expect(frontier).toHaveAttribute('data-rendered-revision',/^[0-9]+$/);
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const screenshot=await page.screenshot({path:info.outputPath(label+'.png')});
 const pixels=await page.evaluate(async base64=>{
  const img=new Image();img.src='data:image/png;base64,'+base64;await img.decode();
  const c=document.createElement('canvas');c.width=32;c.height=32;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(img,img.width*.3,img.height*.25,img.width*.4,img.height*.5,0,0,32,32);
  const rgba=ctx.getImageData(0,0,32,32).data;let visible=0;const colors=new Set();
  for(let i=0;i<rgba.length;i+=4){if(rgba[i]+rgba[i+1]+rgba[i+2]>24)visible++;colors.add((rgba[i]>>4)*256+(rgba[i+1]>>4)*16+(rgba[i+2]>>4));}
  return {width:img.width,height:img.height,visible,colors:colors.size};
 },screenshot.toString('base64'));
 await info.attach(label+'-presentation',{body:JSON.stringify({mode,expected,...pixels}),contentType:'application/json'});
 expect(pixels.visible,JSON.stringify(pixels)).toBeGreaterThan(900);
 expect(pixels.colors,JSON.stringify(pixels)).toBeGreaterThan(3);
}

// Assert layout from actual DOM bounds/hit-testing, not screenshot dimensions.
// Use real controls and preserve the independent accepted-command marker.
async function audit(page,{gpu=false,long=false}={}){
 const evidence=await page.evaluate(({gpu,long})=>{
  const main=document.querySelector('main'),inventory=document.querySelector('#inventory'),quest=document.querySelector('#quest');
  if(long){inventory.textContent='Earth 999 · Stone 999 · Barley 999 · Flour 999';quest.textContent='Meet Mira by the striped cart · Return to the beacon, then follow the west road to open the football pitch.';}
  // The hotbar is deliberately hidden as a group in legacy mode. A child
  // still has its own computed display and hidden=false, even when its
  // ancestor has the semantic hidden attribute. Do not treat those controls
  // as visible, but continue checking the size of every declared-visible
  // control (including accidental zero-sized visible controls).
  const visible=e=>e&&!e.closest('[hidden]')&&getComputedStyle(e).display!=='none',rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};};
  const items=['header','section','#hud-menu','#frontier-view','#status','nav[aria-label="Movement"]','nav:not([aria-label])'].map(s=>[s,main.querySelector(s)]).filter(([,e])=>visible(e));
  const bounds=Object.fromEntries(items.map(([s,e])=>[s,rect(e)]));
  const overlap=(a,b)=>a&&b&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.5;
  const stage=rect(main),failures=[];
  for(const [name,box] of Object.entries(bounds))if(box.left<stage.left-1||box.top<stage.top-1||box.right>stage.right+1||box.bottom>stage.bottom+1)failures.push('out of bounds '+name);
  for(const [i,[s,a]] of Object.entries(bounds).entries())for(const [t,b] of Object.entries(bounds).slice(i+1))if(overlap(a,b))failures.push('overlap '+s+' / '+t);
  const buttons=[...main.querySelectorAll('nav button,#hud-menu,#frontier-view,section button')].filter(visible).map(e=>({id:e.id||e.textContent,...rect(e)}));
  for(const b of buttons)if(b.width<43.9||b.height<43.9)failures.push('touch target '+b.id);
  const world=document.querySelector('#world'),c=world.getBoundingClientRect();
  for(const ratio of [.45,.60,.75,.89]){const hit=document.elementFromPoint(c.left+c.width*.5,c.top+c.height*ratio);if(hit!==world)failures.push('blocked center '+ratio+' by '+(hit?.id??hit?.tagName));}
  if(gpu&&!bounds['#frontier-view'])failures.push('GPU camera toggle missing');
  return{failures,bounds,buttons,stage};
 },{gpu,long});
 expect(evidence.failures,JSON.stringify(evidence,null,2)).toEqual([]);
 return evidence;
}

for(const size of [{width:320,height:568},{width:390,height:641},{width:390,height:844},{width:844,height:390}]){
 test('JW327 clear touch regions in Classic and Valley '+size.width+'x'+size.height,async({page},info)=>{
  await page.setViewportSize(size);await page.goto(url);await expect(page.locator('#inventory')).toContainText('Earth');
  const world=page.locator('#world'),before=await world.getAttribute('data-accepted-command');
  await expect(page.locator('#hotbar')).toBeHidden();
  for(const id of ['hotbar-mine','hotbar-earth','hotbar-stone'])await expect(page.locator('#'+id)).toBeHidden();
  const initial=await audit(page);
  expect(initial.buttons.some(b=>b.id==='mode')).toBe(true);
  expect(initial.buttons.some(b=>['hotbar-mine','hotbar-earth','hotbar-stone'].includes(b.id))).toBe(false);
  await page.locator('#hud-menu').click();
  await expect(page.locator('#sound')).toBeVisible();await page.locator('#hud-access').click();await page.locator('#hud-close').click();await audit(page,{long:true});
  await page.locator('#view').click();await expect(world).toHaveAttribute('aria-label','Valley view');const valley=await audit(page);await page.screenshot({path:info.outputPath('valley-hud.png')});await info.attach('hud-layout',{body:JSON.stringify({initial,valley},null,2),contentType:'application/json'});
  await page.locator('#hud-menu').click();await page.locator('#hud-classic').click();await audit(page);
  expect(await world.getAttribute('data-accepted-command')).toBe(before);
 });
}

test('JW327 Frontier camera and accessible controls remain separate after rotation and pause',async({page},info)=>{
 test.setTimeout(60000);await page.setViewportSize({width:390,height:641});await page.goto(url+'?frontier=1');
 await expect(page.locator('#frontier')).toHaveAttribute('data-rendered-revision','0');
 const world=page.locator('#world'),before=await world.getAttribute('data-accepted-command');
 const portrait=await audit(page,{gpu:true});await captureFrontier(page,info,'frontier-portrait-hud','third');
 await page.locator('#hud-menu').click();await expect(page.locator('#frontier-view')).toHaveJSProperty('inert',true);
 await page.locator('#hud-access').click();await page.locator('#hud-close').click();
 await expect(page.locator('#frontier-view')).toHaveJSProperty('inert',false);await audit(page,{gpu:true,long:true});
 await page.locator('#frontier-view').click();await expect(page.locator('#frontier-view')).toHaveText('Third person');
 await audit(page,{gpu:true});await page.setViewportSize({width:844,height:390});const landscape=await audit(page,{gpu:true});await info.attach('hud-layout',{body:JSON.stringify({portrait,landscape},null,2),contentType:'application/json'});
 await captureFrontier(page,info,'frontier-landscape-hud','first');
 await page.locator('#view').click();await expect(page.locator('#frontier')).toBeHidden();await audit(page);
 expect(await world.getAttribute('data-accepted-command')).toBe(before);
});
