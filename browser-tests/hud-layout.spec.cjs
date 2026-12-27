const {test,expect}=require('@playwright/test');
const url='http://127.0.0.1:8080/';

// Assert layout from actual DOM bounds/hit-testing, not screenshot dimensions.
// Use real controls and preserve the independent accepted-command marker.
async function audit(page,{gpu=false,long=false}={}){
 const evidence=await page.evaluate(({gpu,long})=>{
  const main=document.querySelector('main'),inventory=document.querySelector('#inventory'),quest=document.querySelector('#quest');
  if(long){inventory.textContent='Earth 999 · Stone 999 · Barley 999 · Flour 999';quest.textContent='Meet Mira by the striped cart · Return to the beacon, then follow the west road to open the football pitch.';}
  const visible=e=>e&&!e.hidden&&getComputedStyle(e).display!=='none',rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};};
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
  const initial=await audit(page);await page.locator('#hud-menu').click();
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
 const portrait=await audit(page,{gpu:true});await page.screenshot({path:info.outputPath('frontier-portrait-hud.png')});
 await page.locator('#hud-menu').click();await expect(page.locator('#frontier-view')).toHaveJSProperty('inert',true);
 await page.locator('#hud-access').click();await page.locator('#hud-close').click();
 await expect(page.locator('#frontier-view')).toHaveJSProperty('inert',false);await audit(page,{gpu:true,long:true});
 await page.locator('#frontier-view').click();await expect(page.locator('#frontier-view')).toHaveText('Third person');
 await audit(page,{gpu:true});await page.setViewportSize({width:844,height:390});const landscape=await audit(page,{gpu:true});await info.attach('hud-layout',{body:JSON.stringify({portrait,landscape},null,2),contentType:'application/json'});
 await page.screenshot({path:info.outputPath('frontier-landscape-hud.png')});
 await page.locator('#view').click();await expect(page.locator('#frontier')).toBeHidden();await audit(page);
 expect(await world.getAttribute('data-accepted-command')).toBe(before);
});
