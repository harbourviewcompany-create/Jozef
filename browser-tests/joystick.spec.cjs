const {test,expect}=require('@playwright/test');

const position=page=>page.evaluate(()=>new Promise((resolve,reject)=>{
 const request=indexedDB.open('jozef-reborn',1);request.onerror=()=>reject(request.error);
 request.onsuccess=()=>{
  const db=request.result,tx=db.transaction('worlds','readonly');
  const get=tx.objectStore('worlds').get('jozef-reborn-world-v2');
  get.onerror=()=>reject(get.error);
  get.onsuccess=()=>resolve(get.result?JSON.parse(get.result).entities.p1.position:null);
  tx.oncomplete=()=>db.close();
 };
}));

async function push(page,dx,dy){
 const box=await page.locator('#joystick').boundingBox();
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
 await page.mouse.move(box.x+box.width/2+dx,box.y+box.height/2+dy);await page.mouse.up();
}

// A slow frame can let a held stick repeat, so assert direction, not step count.
const settled=async page=>{await page.waitForTimeout(600);return position(page);};

test('3D joystick moves relative to the camera before and after turning',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=1');
 const view=page.locator('canvas#frontier');
 await expect(view).toHaveAttribute('data-rendered-revision','0');
 const start=await position(page)??{x:0,z:0};
 // Camera starts facing west, so screen-left is world south (+z).
 await push(page,-22,0);
 await expect(view).not.toHaveAttribute('data-rendered-revision','0');
 const first=await settled(page);
 expect(first.x).toBe(start.x);expect(first.z).toBeGreaterThan(start.z);
 // Drag a quarter turn: forward becomes south (+z).
 const box=await view.boundingBox(),x=box.x+box.width*.3,y=box.y+box.height*.45;
 await page.mouse.move(x,y);await page.mouse.down();
 await page.mouse.move(x+box.width*Math.PI/8,y,{steps:4});await page.mouse.up();
 await push(page,0,-22);
 await expect.poll(async()=>(await position(page)).z).toBeGreaterThan(first.z);
 expect((await settled(page)).x).toBe(first.x);
});
