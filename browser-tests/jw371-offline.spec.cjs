const {test,expect}=require('@playwright/test');
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const {resolve,sep}=require('node:path');

// An isolated, disposable origin lets both browsers experience a real network
// outage. WebKit's offline emulation produced an internal navigation error;
// do not use it as the oracle for whether a service worker can reload.
async function isolatedOrigin(){
 const root=resolve('.typed-build');
 const server=createServer(async(req,res)=>{
  try{
   const path=new URL(req.url,'http://localhost').pathname;
   const file=resolve(root,path==='/'?'index.html':'.'+path);
   if(req.method!=='GET'||!file.startsWith(root+sep))throw Error('Not served');
   const bytes=await readFile(file);
   res.setHeader('Cache-Control','no-store');
   res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');
   res.end(bytes);
  }catch{res.writeHead(404);res.end();}
 });
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
 const origin='http://127.0.0.1:'+server.address().port;
 let stopped=false;
 return {origin,stop:async()=>{
  if(stopped)return;stopped=true;
  await new Promise(ok=>{server.close(ok);server.closeAllConnections();});
 }};
}
test('JW371 offline solo reload retains canonical progress with no cached session endpoints',async({page,context})=>{
 const {origin,stop}=await isolatedOrigin();
 try{
  await page.goto(origin+'/?offline=1');
  await expect(page.locator('#inventory')).toContainText('Earth');
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#world')).toHaveAttribute('data-committed-revision','1');
  await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
  // The combined build must retain the chapter and controls across offline restart.
  await page.locator('#hud-menu').click();
  await expect(page.locator('#hud-panel-title')).toHaveText('Valley journal');
  await expect(page.locator('#journal-progress')).toContainText('0/5');
  await page.locator('#hud-invert-x').click();
  await expect(page.locator('#hud-invert-x')).toHaveAttribute('aria-pressed','true');
  await page.locator('#hud-close').click();
  const keys=await page.evaluate(async()=>{const names=await caches.keys();return (await (await caches.open(names.find(n=>n.startsWith('valley-')))).keys()).map(r=>new URL(r.url).pathname);});
  expect(keys).toContain('/game/main.js');
  expect(keys.filter(p=>['/pair','/setup','/sync','/changes'].includes(p))).toEqual([]);
  await stop();
  // Independent network client has no browser/SW cache. This must be a real
  // transport failure, not an HTTP error or a mocked successful page.
  await expect(context.request.get(origin+'/sw.js',{timeout:2000})).rejects.toThrow();
  await page.reload();
  await expect(page.locator('#inventory')).toContainText('Earth');
  expect(page.url()).toBe(origin+'/?offline=1');
  const pos=await page.evaluate(async()=>{const {openWorldDB,readCheckpoint}=await import('/packages/persistence/indexed.js');const db=await openWorldDB();try{return (await readCheckpoint(db,'jozef-reborn-world-v2')).entities.p1.position.x;}finally{db.close();}});
  expect(pos).toBe(-1);
  await page.locator('#inventory').click();
  await expect(page.locator('#hud-panel-title')).toHaveText('Inventory');
  await expect(page.locator('#hud-mine')).toBeFocused();
  await page.locator('#hud-mine').click();
  await page.locator('#hud-menu').click();
  await expect(page.locator('#journal-progress')).toContainText('0/5');
  await expect(page.locator('#hud-invert-x')).toHaveAttribute('aria-pressed','true');
  await page.locator('#hud-close').click();
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#world')).toHaveAttribute('data-committed-revision','2');
  await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 }finally{await stop();}
});
