import {test,expect} from '@playwright/test';

test('photographic eye tracks the pointer, blinks and reopens without shader errors',async({page})=>{
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/eye.html?debug=true');
  const eye=page.locator('#eye-stage');await expect(eye).toHaveAttribute('data-ready','true');
  await page.getByRole('button',{name:'Auto blink',exact:true}).click();
  await page.mouse.move(720,500);
  await expect.poll(async()=>Math.abs(Number(await eye.getAttribute('data-gaze-x')))).toBeLessThan(.05);
  await page.screenshot({path:'test-results/eye-center.png'});
  await page.mouse.move(20,500);
  await expect.poll(async()=>Number(await eye.getAttribute('data-gaze-x'))).toBeLessThan(-.9);
  await page.screenshot({path:'test-results/eye-left.png'});
  await page.mouse.move(1420,500);
  await expect.poll(async()=>Number(await eye.getAttribute('data-gaze-x'))).toBeGreaterThan(.9);
  await page.screenshot({path:'test-results/eye-right.png'});
  await page.getByRole('button',{name:'Hold closed',exact:true}).click();
  await expect(eye).toHaveAttribute('data-blink','1.000');
  await page.screenshot({path:'test-results/eye-closed.png'});
  await page.getByRole('button',{name:'Hold closed',exact:true}).click();
  await expect(eye).toHaveAttribute('data-blink','0.000');
  await page.mouse.move(720,500);
  const peak=await page.evaluate(async()=>{
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space',key:' '}));
    let peak=0;const start=performance.now();
    await new Promise<void>(resolve=>{const sample=()=>{peak=Math.max(peak,Number(document.querySelector<HTMLElement>('#eye-stage')!.dataset.blink));if(performance.now()-start>1200)resolve();else requestAnimationFrame(sample);};sample();});
    return peak;
  });
  expect(peak).toBeGreaterThan(.9);await expect(eye).toHaveAttribute('data-blink','0.000');
  expect(errors).toEqual([]);
});

test('mobile eye stays on its own dark page and supports tap-to-blink',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/eye.html');const eye=page.locator('#eye-stage');await expect(eye).toHaveAttribute('data-ready','true');
  await expect(page.locator('#eye-debug')).toHaveCount(0);await expect(page.locator('h1')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/eye-mobile.png'});
  const peak=await page.evaluate(async()=>{
    document.querySelector<HTMLElement>('#eye-stage')!.click();let peak=0;const start=performance.now();
    await new Promise<void>(resolve=>{const sample=()=>{peak=Math.max(peak,Number(document.querySelector<HTMLElement>('#eye-stage')!.dataset.blink));if(performance.now()-start>1200)resolve();else requestAnimationFrame(sample);};sample();});return peak;
  });
  expect(peak).toBeGreaterThan(.9);await expect(eye).toHaveAttribute('data-blink','0.000');
});

test('the eye blinks by itself and follows vertical gaze',async({page})=>{
  await page.setViewportSize({width:1000,height:800});await page.goto('/eye.html');
  const eye=page.locator('#eye-stage');await expect(eye).toHaveAttribute('data-ready','true');
  await page.mouse.move(500,10);await expect.poll(async()=>Number(await eye.getAttribute('data-gaze-y'))).toBeGreaterThan(.9);
  await page.screenshot({path:'test-results/eye-up.png'});
  await page.mouse.move(500,790);await expect.poll(async()=>Number(await eye.getAttribute('data-gaze-y'))).toBeLessThan(-.9);
  await page.screenshot({path:'test-results/eye-down.png'});
  await page.waitForFunction(()=>Number(document.querySelector<HTMLElement>('#eye-stage')!.dataset.blink)>.3,{},{timeout:10000,polling:'raf'});
  await expect(eye).toHaveAttribute('data-blink','0.000');
});
