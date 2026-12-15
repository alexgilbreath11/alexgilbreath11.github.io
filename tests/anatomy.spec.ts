import {test,expect} from '@playwright/test';

test('brain regions and the refined spine work in the existing portfolio',async({page})=>{
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error'&&/shader|WebGL|ReferenceError|TypeError/i.test(message.text()))errors.push(message.text());});
  await page.setViewportSize({width:1440,height:1000});await page.goto('/portfolio.html');
  await expect(page.locator('brain-stage canvas')).toBeVisible({timeout:20000});
  await page.locator('.brain-controls').getByRole('button',{name:'Pause rotation'}).click();
  await page.screenshot({path:'test-results/brain-realism.png'});
  await page.locator('.brain-controls').getByRole('button',{name:'Cerebellum',exact:true}).click();
  await expect.poll(()=>page.locator('brain-stage').evaluate(el=>(el as HTMLElement & {_selected:string})._selected)).toBe('cerebellum');
  await page.keyboard.press('Escape');
  const spine=page.locator('canvas[data-anatomy="regional-vertebrae"]');await expect(spine).toHaveAttribute('data-vertebrae','24',{timeout:20000});
  await page.evaluate(()=>window.scrollTo({top:innerHeight+300,behavior:'instant'}));
  await page.waitForTimeout(1500);
  await page.screenshot({path:'test-results/spine-realism.png'});
  await page.evaluate(()=>window.scrollTo({top:(document.documentElement.scrollHeight-innerHeight)*.7,behavior:'instant'}));
  await page.waitForTimeout(1500);
  await page.screenshot({path:'test-results/spine-side.png'});
  expect(errors).toEqual([]);
});

test('standalone spine uses the same updated geometry on mobile',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/spine/Spine.dc.html');
  await expect(page.locator('canvas[data-anatomy="regional-vertebrae"]')).toBeVisible({timeout:20000});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/spine-mobile.png'});
});
