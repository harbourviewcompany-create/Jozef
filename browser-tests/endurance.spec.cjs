const {test,expect}=require('@playwright/test');const fs=require('node:fs/promises');
test('JW320 opt-in endurance evidence exports a short run without certifying it',async({page},info)=>{
 await page.goto('http://127.0.0.1:8080/?frontier=1&endurance=1');
 await expect(page.locator('#frontier')).toHaveAttribute('data-rendered-revision','0');
 const button=page.locator('#endurance-record');await button.click();await expect(button).toHaveText('Stop 30-min test');
 await page.waitForTimeout(500);await button.click();await expect(button).toHaveText('Export test report',{timeout:10000});
 const downloaded=page.waitForEvent('download');await button.click();const download=await downloaded;
 expect(download.suggestedFilename()).toBe('jozef-endurance-report.json');
 const path=info.outputPath(download.suggestedFilename());await download.saveAs(path);const data=JSON.parse(await fs.readFile(path,'utf8'));
 expect(data.complete).toBe(false);expect(data.durationMs).toBeLessThan(data.requiredDurationMs);expect(data.environment.physicalDevice).toContain('attest');
 expect(data.memory.retainedHeap).toBe('not directly measured');expect(data.frame.samples).toBeGreaterThan(0);expect(data.resources.views.frontier.samples).toBeGreaterThan(0);
});
