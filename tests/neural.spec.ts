import {test,expect} from '@playwright/test';
test('movement reveals neurons, stillness restores tissue, and eye follows brain',async({page})=>{
  test.setTimeout(60000);
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&/shader|WebGL/i.test(m.text()))errors.push(m.text());});
  await page.setViewportSize({width:1280,height:900});await page.goto('/');
  await page.getByRole('button',{name:'Go into my brain'}).click();
  const brain=page.locator('brain-stage');
  await expect(page.locator('#brain-entry')).toHaveCSS('opacity','1');
  await page.getByRole('button',{name:'Pause rotation'}).click();
  await page.mouse.move(640,430);
  let peak=0;
  for(let i=0;i<24;i++){
    await page.mouse.move(600+i*3,430+Math.sin(i)*15);await page.waitForTimeout(45);
    peak=Math.max(peak,Number(await brain.getAttribute('data-neural-reveal')));
  }
  expect(peak).toBeGreaterThan(.5);
  await page.screenshot({path:'test-results/neural-reveal.png'});
  await expect.poll(async()=>Number(await brain.getAttribute('data-neural-reveal')),{timeout:6000}).toBeLessThan(.02);
  await page.screenshot({path:'test-results/brain-defined.png'});
  await page.getByRole('button',{name:'Continue to the eye'}).click();
  const eye=page.locator('#eye-entry');
  await expect(eye).toBeVisible({timeout:20000});await expect(eye).toHaveAttribute('data-ready','true');
  // The trip is a camera move through one scene, not a cut to another canvas.
  await expect(page.locator('#hero')).toHaveAttribute('data-journey','1.0000',{timeout:10000});
  await expect(eye.locator('canvas')).toHaveCount(0);await expect(page.locator('#brain-entry')).toHaveCSS('opacity','1');
  await page.mouse.move(1150,450);
  await expect.poll(async()=>Number(await eye.getAttribute('data-gaze-x'))).toBeGreaterThan(.3);
  await page.screenshot({path:'test-results/eye-after-brain.png'});
  await page.getByRole('button',{name:'Back to the brain'}).click();
  await expect(page.locator('#hero')).toHaveAttribute('data-journey','0.0000',{timeout:15000});await expect(eye).toBeHidden();
  await expect(page.locator('.brain-controls')).toBeVisible();
  expect(errors).toEqual([]);
});

test('the spine shows in the pupil on hover, and clicking it zooms through to the spine',async({page})=>{
  test.setTimeout(120000);
  await page.setViewportSize({width:1280,height:800});await page.goto('/');
  const eye=page.locator('#eye-entry');await expect(eye).toHaveAttribute('data-ready','true',{timeout:20000});
  await page.locator('#particle-title').getByRole('button',{name:/^The eye/}).click();
  await expect(page.locator('#hero')).toHaveAttribute('data-journey','1.0000',{timeout:15000});
  // The eye follows the cursor, which keeps moving: a lone jump off the pupil, where the gaze is held, would be missed...
  let nudge=0;await expect.poll(async()=>{await page.mouse.move(1200-(nudge++%2)*8,400);return Number(await eye.getAttribute('data-gaze-x'));},{timeout:10000}).toBeGreaterThan(.5);
  // ...then holds still once the cursor rests on its pupil.
  await expect.poll(async()=>{await page.mouse.move(Number(await eye.getAttribute('data-pupil-x')),Number(await eye.getAttribute('data-pupil-y')));return eye.getAttribute('data-pupil-hover');},{timeout:10000}).toBe('true');
  await page.screenshot({path:'test-results/pupil-peek.png'});
  await page.mouse.down();await page.mouse.up();
  await page.waitForURL('**/spine/Spine.dc.html',{timeout:40000}); // under 2 s on a graphics card, far longer in software
  await expect(page.locator('html')).toHaveClass(/pf-arrive/);
});
