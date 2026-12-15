import {test,expect,type Page} from '@playwright/test';
const gaze=async(page:Page,axis:'x'|'y')=>Number(await page.locator('#eye-stage').getAttribute(`data-gaze-${axis}`));
const open=async(page:Page)=>{await page.goto('/eye.html');await expect(page.locator('#eye-stage')).toHaveAttribute('data-ready','true',{timeout:20000});};

test('lidless eyeball follows the pointer without shader errors',async({page})=>{
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  await page.setViewportSize({width:1280,height:800});await open(page);
  for(const [name,x,y,axis,sign] of [['left',10,400,'x',-1],['right',1270,400,'x',1],['up',640,5,'y',1],['down',640,795,'y',-1]] as const){
    // Keep nudging: a resting pointer hands control back to the eye.
    await expect.poll(async()=>{await page.mouse.move(x,y+Math.random()*3);return await gaze(page,axis)*sign;},{timeout:15000}).toBeGreaterThan(.85);
    await page.screenshot({path:`test-results/eye-${name}.png`});
  }
  expect(errors).toEqual([]);
});

test('the eye looks all around by itself when the pointer rests',async({page})=>{
  await open(page);let left=0,right=0;
  await expect.poll(async()=>{const x=await gaze(page,'x');left=Math.min(left,x);right=Math.max(right,x);return right-left;},{timeout:25000,intervals:[80]}).toBeGreaterThan(.9);
});

test('reduced motion keeps the mobile eye still until it is touched',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});await open(page);
  await page.waitForTimeout(3500);expect(Math.abs(await gaze(page,'x'))).toBeLessThan(.02);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth)).toBe(true);
  await page.mouse.click(380,420);await expect.poll(()=>gaze(page,'x'),{timeout:15000}).toBeGreaterThan(.8);
  await page.screenshot({path:'test-results/eye-mobile.png'});
});

// Regression: stroking under a canvas filter allocated one full-size layer per stroke and froze the machine.
test('anatomy maps are never painted through a canvas filter',async({page})=>{
  await page.addInitScript(()=>{
    const state=window as unknown as {filtered:number};state.filtered=0;
    Object.defineProperty(CanvasRenderingContext2D.prototype,'filter',{get:()=>'none',set(value:string){if(value!=='none')state.filtered++;}});
  });
  await open(page);expect(await page.evaluate(()=>(window as unknown as {filtered:number}).filtered)).toBe(0);
});
