const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const {execFileSync}=require('node:child_process');
// Optional comparative engineering experiment; it is not a replacement for any
// existing production frame gate. Enable explicitly to download the pinned SDK.
test.describe('JW310 canonical terrain renderer comparison',()=>{
 test.skip(process.env.JW_GRAPHICS_BENCHMARK!=='1','Run explicitly with JW_GRAPHICS_BENCHMARK=1');
 test.beforeAll(()=>execFileSync(process.execPath,['tools/graphics-prepare.mjs'],{stdio:'inherit'}));
 for(const renderer of ['cpu','webgl2','babylon'])test(renderer,async({page},testInfo)=>{
  test.setTimeout(90000);
  await page.goto('http://127.0.0.1:8080/benchmarks/');
  await page.waitForFunction(()=>typeof window.runGraphicsBenchmark==='function');
  const report=await page.evaluate(kind=>window.runGraphicsBenchmark(kind,120),renderer);
  const path=testInfo.outputPath(renderer+'-report.json');await fs.writeFile(path,JSON.stringify(report,null,2));await testInfo.attach(renderer+'-report',{path,contentType:'application/json'});
  expect(report.unavailable,JSON.stringify(report)).toBeUndefined();
  expect(report.draw.samples).toBe(120);expect(report.frame.samples).toBe(119);
  expect(report.fixture.triangles).toBeGreaterThan(100);
  expect(report.screenshotEvidence.distinctSampledColors).toBeGreaterThan(4);
  await page.locator('#stage').screenshot({path:testInfo.outputPath(renderer+'-canonical-terrain.png')});
  const disposal=await page.evaluate(()=>window.graphicsDispose());
  expect(disposal.disposed).toBe(true);expect(disposal.estimatedBufferBytes).toBe(0);
 });
});
