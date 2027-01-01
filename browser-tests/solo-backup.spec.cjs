const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
async function classicPoint(canvas,column,row){return canvas.evaluate((e,{column,row})=>{const b=e.getBoundingClientRect(),cols=Math.ceil(e.width/32),rows=Math.ceil(e.height/32);return {x:(Math.floor(cols/2)+column-12+.5)*32*b.width/e.width,y:(Math.floor(rows/2)+row-8+.5)*32*b.height/e.height};},{column,row});}
test('an imported save replaces later progress; a bad file changes nothing',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 const stock=page.locator('#inventory');
 await expect(stock).toHaveText('Earth 0 · Stone 0');
 await page.locator('#hud-menu').click();
 await page.locator('#hud-access').click();
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#hud-export').click()]);
 const path=await download.path();
 expect(JSON.parse(fs.readFileSync(path,'utf8'))).toBeTruthy();
 await page.locator('#hud-close').click();
 const canvas=page.locator('#world');
 await canvas.click({position:await classicPoint(canvas,12,9)});
 await expect(stock).toHaveText('Earth 1 · Stone 0');
 await page.locator('#save').click();
 await expect(page.locator('#status')).toHaveText('World saved');
 await page.locator('#hud-menu').click();
 const picker=page.locator('#hud-panel input[type=file]');
 page.on('dialog',dialog=>dialog.accept());
 await picker.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('nope')});
 await expect(page.locator('#status')).toContainText('not a valid save');
 await Promise.all([page.waitForEvent('load'),picker.setInputFiles(path)]);
 await expect(stock).toHaveText('Earth 0 · Stone 0');
 await page.locator('#hud-menu').click();
 const recovery=page.locator('#hud-export-import-previous');
 await expect(recovery).toBeVisible();
 const [previous]=await Promise.all([page.waitForEvent('download'),recovery.click()]);
 expect(JSON.parse(fs.readFileSync(await previous.path(),'utf8')).players.p1.dirt).toBe(1);
});

test('real IndexedDB import rejects wrong geography and staged saves without mutation',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 const outcomes=await page.evaluate(async()=>{
  const {openWorldDB,openSession,replaceCheckpoint,readImportBackup}=await import('/packages/persistence/indexed.js');
  const {Runtime}=await import('/packages/runtime/index.js');
  const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const db=await openWorldDB(),key='import-test-only';
  const raw=g=>new Runtime(createPhysicalWorld(17,g)).save();
  const first=raw(1);await openSession(db,key,()=>first);
  const records=async()=>new Promise((resolve,reject)=>{
   const tx=db.transaction('worlds'),s=tx.objectStore('worlds');
   const requests=['',':journal',':format',':pending',':sequence',':import-previous'].map(suffix=>s.get(key+suffix));
   tx.oncomplete=()=>resolve(requests.map(r=>r.result));tx.onabort=()=>reject(tx.error);
  });
  const rejectImport=async(source)=>{
   try{await replaceCheckpoint(db,key,source,1);return 'accepted';}catch(e){return e.message;}
  };
  const before=await records(),wrong=await rejectImport(raw(2)),after=await records();
  await new Promise((resolve,reject)=>{const tx=db.transaction('worlds','readwrite');tx.objectStore('worlds').put('staged suffix',key+':pending');tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);});
  const staged=await records(),pending=await rejectImport(first),final=await records();
  const prior=await readImportBackup(db,key);db.close();
  return {wrong,pending,unchanged:JSON.stringify(before)===JSON.stringify(after),stagedUnchanged:JSON.stringify(staged)===JSON.stringify(final),prior};
 });
 expect(outcomes).toEqual({wrong:'Different Valley geography',pending:'Save pending — finish or recover it before importing',unchanged:true,stagedUnchanged:true,prior:null});
});
