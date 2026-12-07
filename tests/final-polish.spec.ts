import {test,expect} from '@playwright/test';
test('cleared numeric field is empty and cannot grant authority',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Review autonomy',exact:true}).click();
 const limit=page.getByRole('spinbutton',{name:'Per-order limit ($)'});
 await limit.fill('');
 await expect(limit).toHaveValue('');
 await expect(page.getByRole('button',{name:'Review and grant authority'})).toBeDisabled();
 await expect(page.getByText('Fix the rule to see impact.')).toBeVisible();
 await limit.fill('500');
 await expect(page.getByRole('button',{name:'Review and grant authority'})).toBeEnabled();
});
test('compact persistent conversation leaves a usable evidence workspace',async({page})=>{
 for(const width of [1024,768,390]){
  await page.setViewportSize({width,height:900});
  await page.goto('/');
  await page.getByRole('button',{name:'Review autonomy',exact:true}).click();
  await expect(page.locator('aside')).toBeVisible();
  const sizes=await page.evaluate(()=>({page:document.documentElement.scrollWidth,viewport:innerWidth,main:document.querySelector('main')!.clientWidth,aside:document.querySelector('aside')!.clientWidth}));
  expect(sizes.page).toBeLessThanOrEqual(sizes.viewport);
  expect(sizes.main).toBeGreaterThanOrEqual(Math.min(width,500)-5);
  expect(sizes.aside).toBeGreaterThanOrEqual(Math.min(width,500)-5);
  await page.keyboard.press('Escape');
  await expect(page.locator('aside')).toBeVisible();
  await expect(page.locator('footer.disclaimer')).toHaveText('Prototype simulation · No real purchases · Resets on reload');
 }
});
