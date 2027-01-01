exports.utility=async(page,id)=>{
 const original=page.locator('#'+id);
 if(await original.isVisible())return original.click();
 await page.locator('#hud-menu').click();
 await page.locator('[data-utility="'+id+'"]').click();
};
