import { test, expect } from '@playwright/test';
test('gaze, portal, reverse scroll and debug calibration', async ({page})=>{
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&/shader|THREE|WebGL/i.test(m.text()))errors.push(m.text());});
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/?debug=true');
  const hero=page.locator('#hero');
  await expect(hero).toHaveAttribute('data-expression','idle');
  // Eight directions around the face (left and right are the viewer's).
  for(const [x,y,gaze] of [[50,500,'look-left'],[1390,500,'look-right'],[90,60,'look-up-left'],[1350,60,'look-up-right'],[720,985,'look-down'],[60,985,'look-down-left'],[1380,985,'look-down-right'],[700,230,'look-up']] as const){
    await page.mouse.move(x,y);await expect(hero).toHaveAttribute('data-expression',gaze);
  }
  await page.screenshot({path:'test-results/desktop.png'});
  await page.getByRole('button',{name:'Go into my brain'}).click();
  await expect(hero).toHaveAttribute('data-expression','shocked');
  await expect(page.locator('#portal-end')).toBeVisible({timeout:10000});
  await expect(page.locator('#debug output')).toContainText('Phase 2 Mount');
  await expect(page.locator('#brain-entry')).toHaveCSS('opacity','1');
  await expect(page.locator('#brain-entry canvas')).toBeVisible();
  await page.locator('[data-region=frontal]').click();
  await expect(page.locator('#brain-region')).toHaveText('Frontal lobe: Ventures & events');
  await page.keyboard.press('Escape');await expect(page.locator('#work-panel')).toBeHidden();
  await page.screenshot({path:'test-results/brain.png'});
  await page.getByRole('button',{name:'Back to the surface'}).click();
  await page.mouse.move(720,520); // resting near the face: no gaze
  await expect(hero).toHaveAttribute('data-progress','0.0000',{timeout:10000});
  await expect(hero).toHaveAttribute('data-expression','idle');
  await expect(page.locator('#portal-end')).toBeHidden();
  await page.getByRole('button',{name:'shocked',exact:true}).click();
  await expect(hero).toHaveAttribute('data-expression','shocked');
  await page.getByRole('button',{name:'auto',exact:true}).click();
  await page.mouse.move(720,520);
  await expect(hero).toHaveAttribute('data-expression','idle');
  expect(errors).toEqual([]);
});
test('mobile sizing and reduced motion remain navigable',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');await expect(page.locator('#hero')).toHaveAttribute('data-expression','idle');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await expect(page.locator('#stage canvas')).toHaveJSProperty('width',390);
  await page.screenshot({path:'test-results/mobile.png'});
  await page.getByRole('button',{name:'Go into my brain'}).click();await expect(page.locator('#portal-end')).toBeVisible();
  await page.getByRole('button',{name:'Back to the surface'}).click();await expect(page.locator('#hero')).toHaveAttribute('data-progress','0.0000');
  await expect(page.locator('#debug')).toHaveCount(0);
});

test('liquid name splashes, reforms and stays above the portrait',async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto('/');
  await expect(page.locator('#hero')).toHaveAttribute('data-expression','idle');
  const canvas=page.locator('#particle-title');const box=(await canvas.boundingBox())!;
  const top=Number(await page.locator('#stage').getAttribute('data-portrait-top'));
  expect(box.y+box.height).toBeLessThan(top);
  await page.screenshot({path:'test-results/liquid-rest.png'});
  let peak=0;
  for(let x=box.width/2-230;x<box.width/2+230;x+=14){
    await page.mouse.move(x,box.y+box.height*.52);
    await page.waitForTimeout(25);
    peak=Math.max(peak,Number(await canvas.getAttribute('data-liquid-energy')));
  }
  expect(peak).toBeGreaterThan(.1);
  await page.screenshot({path:'test-results/liquid-splash.png'});
  await page.mouse.move(10,850);
  await expect.poll(async()=>Number(await canvas.getAttribute('data-liquid-energy')),{timeout:8000}).toBeLessThan(.01);
  await page.screenshot({path:'test-results/liquid-reformed.png'});
  await page.evaluate(()=>window.scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*.214));
  await expect.poll(async()=>Number(await page.locator('#stage').getAttribute('data-zoom'))).toBeGreaterThan(5);
  await page.screenshot({path:'test-results/forehead-zoom.png'});
});
