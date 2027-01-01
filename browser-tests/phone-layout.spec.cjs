const {test,expect}=require('@playwright/test');
test('phone adventure view keeps utilities in the menu and expands the objective',async({page})=>{
 await page.setViewportSize({width:390,height:700});
 await page.goto('http://127.0.0.1:8080/?play=valley&terrain=surface&geography=rolling');
 await expect(page.locator('#hotbar')).toBeVisible();
 await expect(page.locator('#save')).toBeHidden();
 await page.locator('#quest').click();
 await expect(page.locator('main>section')).toHaveAttribute('data-open','');
 await page.locator('#hud-menu').click();
 await page.locator('#menu-utilities button',{hasText:'Save now'}).click();
 await expect(page.locator('#status')).toHaveText('World saved');
});

test('objective disclosure is scoped to compact Adventure and restores on rotation',async({page})=>{
 await page.setViewportSize({width:390,height:700});
 await page.goto('http://127.0.0.1:8080/?play=valley&terrain=surface&geography=rolling');
 const objective=page.locator('#quest');
 await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 await expect(objective).toHaveAttribute('aria-label','Objective details');
 await expect(objective).toHaveAttribute('aria-expanded','false');
 await objective.focus();
 await page.keyboard.press('Enter');
 await expect(objective).toHaveAttribute('aria-expanded','true');
 await expect(page.locator('main>section')).toHaveAttribute('data-open','');
 await page.setViewportSize({width:844,height:390});
 await expect(objective).not.toHaveAttribute('role','button');
 await expect(page.locator('main>section')).not.toHaveAttribute('data-open','');
 await page.setViewportSize({width:390,height:700});
 await expect(objective).toHaveAttribute('aria-expanded','false');
 await page.locator('#hud-menu').click();
 await page.locator('#hud-classic').click();
 await expect(objective).not.toHaveAttribute('role','button');
 await expect(page.locator('#world')).toHaveAttribute('aria-label','Classic world view');
});
