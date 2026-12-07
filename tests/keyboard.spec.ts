import {test,expect,type Page} from '@playwright/test';
async function tabTo(page:Page,name:string,limit=100){
 for(let i=0;i<limit;i++){
 const label=await page.evaluate(()=>{let e=document.activeElement as HTMLElement|null;if(!e)return '';const host=e;while(e?.shadowRoot?.activeElement)e=e.shadowRoot.activeElement as HTMLElement;return [host.getAttribute('accessible-name'),host.getAttribute('aria-label'),host.getAttribute('text'),host.textContent?.trim(),e?.getAttribute('aria-label')].filter(Boolean).join('|')});
 if(label.split('|').includes(name))return;
 await page.keyboard.press('Tab');
 }throw Error('Keyboard could not reach '+name);
}
test('keyboard-only grant, purchase, revoke and prevention',async({page})=>{
 await page.goto('/');
 await page.keyboard.press('Tab');
 await expect(page.getByRole('link',{name:'Skip to main content'})).toBeFocused();
 await page.keyboard.press('Enter');
 await expect(page.locator('main')).toBeFocused();
 await tabTo(page,'Review autonomy');await page.keyboard.press('Enter');
 await expect(page.locator('main')).toBeFocused();
 await tabTo(page,'Northstar Supply');await page.keyboard.press('Space');
 await expect(page.getByRole('checkbox',{name:'Northstar Supply'})).not.toBeChecked();
 await page.keyboard.press('Space');
 await expect(page.getByRole('checkbox',{name:'Northstar Supply'})).toBeChecked();
 await tabTo(page,'Review and grant authority');await page.keyboard.press('Enter');
 await expect(page.getByRole('dialog',{name:'Grant temporary purchasing authority'})).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(page.getByRole('dialog',{name:'Grant temporary purchasing authority'})).not.toBeVisible();
 await tabTo(page,'Review and grant authority');await page.keyboard.press('Enter');
 await tabTo(page,'Grant authority');await page.keyboard.press('Enter');
 await expect(page.getByText('Delegated purchasing',{exact:true})).toBeVisible();
 await tabTo(page,'Routine purchase');await page.keyboard.press('Enter');
 await expect(page.getByText(/SIM-ORD-1/)).toBeVisible();
 await tabTo(page,'Revoke authority');await page.keyboard.press('Enter');
 await tabTo(page,'Revoke');await page.keyboard.press('Enter');
 await expect(page.getByText('No new autonomous purchases permitted.')).toBeVisible();
 await tabTo(page,'Routine purchase');await page.keyboard.press('Enter');
 await expect(page.getByText('Authority revoked',{exact:true})).toBeVisible();
});
test('keyboard conversation entry and submission',async({page})=>{
 await page.goto('/');
 await tabTo(page,'Ask about purchasing');await page.keyboard.type('What happens if I increase the purchase limit to $750?');
 await page.keyboard.press('Enter');
 await expect(page.getByRole('button',{name:'Use in draft'})).toBeVisible();
 await page.getByRole('button',{name:'Use in draft'}).click();
 await expect(page.getByRole('spinbutton',{name:'Per-order limit ($)'})).toHaveValue('750');
 await expect(page.getByText('Preview only. Use in draft to apply; active authority is unchanged.')).toBeVisible();
});
