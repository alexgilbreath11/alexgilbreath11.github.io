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
  await expect(eye).toHaveCSS('opacity','1',{timeout:10000});await expect(eye).toHaveAttribute('data-ready','true');
  await page.mouse.move(1150,450);
  await expect.poll(async()=>Number(await eye.getAttribute('data-gaze-x'))).toBeGreaterThan(.3);
  await page.screenshot({path:'test-results/eye-after-brain.png'});
  await page.getByRole('button',{name:'Back to the brain'}).click();
  await expect(page.locator('#brain-entry')).toHaveCSS('opacity','1',{timeout:10000});
  expect(errors).toEqual([]);
});
