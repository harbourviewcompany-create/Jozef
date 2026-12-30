const {test,expect}=require('@playwright/test');
for(const [name,dx,dy,axis,sign] of [
 ['forward',0,-1,'x',-1],['backward',0,1,'x',1],['left',-1,0,'z',1],['right',1,0,'z',-1]
]){
 test('JW401 real held '+name+' joystick exits the Founding Valley spawn lip',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8080/?frontier=1&locomotion=1');
  const canvas=page.locator('#world'),surface=page.locator('#frontier');
  await expect(surface).toBeVisible();await page.locator('#frontier-view').click();
  await expect(surface).toHaveAttribute('data-submitted-projection',/^first:/);
  const b=await page.locator('#joystick').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
  await page.mouse.move(x,y);await page.mouse.down();
  try{
   await page.mouse.move(x+dx*b.width*.36,y+dy*b.height*.36);
   await expect.poll(async()=>{
    const raw=await canvas.getAttribute('data-locomotion-position');
    if(!raw)return 0;const p=JSON.parse(raw);
    return p.y>=1024?(p[axis]-512)*sign:0;
   },{timeout:8000}).toBeGreaterThan(1024);
  }finally{await page.mouse.up();}
  await page.waitForTimeout(1000);
  const stopped=await canvas.getAttribute('data-locomotion-position');
  expect(stopped).not.toBeNull();await page.waitForTimeout(500);
  await expect(canvas).toHaveAttribute('data-locomotion-position',stopped);
  expect(errors).toEqual([]);
 });
}
