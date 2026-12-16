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
  for(const [x,y,gaze] of [[50,600,'look-left'],[1390,600,'look-right'],[90,60,'look-up-left'],[1350,60,'look-up-right'],[720,985,'look-down'],[60,985,'look-down-left'],[1380,985,'look-down-right'],[700,230,'look-up']] as const){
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
  await page.mouse.move(720,697); // on the face: looking straight ahead
  await expect(hero).toHaveAttribute('data-progress','0.0000',{timeout:10000});
  await expect(hero).toHaveAttribute('data-expression','idle');
  await expect(page.locator('#portal-end')).toBeHidden();
  await page.getByRole('button',{name:'shocked',exact:true}).click();
  await expect(hero).toHaveAttribute('data-expression','shocked');
  await page.getByRole('button',{name:'auto',exact:true}).click();
  // Anywhere on the face the portrait looks straight ahead, from the fringe to the chin.
  for(const y of [644,680,702]){await page.mouse.move(60,600);await expect(hero).toHaveAttribute('data-expression','look-left');await page.mouse.move(725,y);await expect(hero).toHaveAttribute('data-expression','idle');}
  // ...except on the nose, mustache and lips, which the eyes cross to see.
  for(const y of [755,782,800]){await page.mouse.move(725,y);await expect(hero).toHaveAttribute('data-expression','crossed');}
  await page.mouse.move(725,689);await expect(hero).toHaveAttribute('data-expression','idle');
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

test('console displays the name above the portrait',async({page})=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto('/');
  await expect(page.locator('#hero')).toHaveAttribute('data-expression','idle');
  const canvas=page.locator('#particle-title');const box=(await canvas.boundingBox())!;
  const top=Number(await page.locator('#stage').getAttribute('data-portrait-top'));
  expect(box.y+box.height).toBeLessThan(top);
  await expect(canvas).toHaveAttribute('data-phase','complete');
  await expect(canvas).toBeVisible();
  await page.evaluate(()=>window.scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*.214));
  await expect.poll(async()=>Number(await page.locator('#stage').getAttribute('data-zoom'))).toBeGreaterThan(5);
  await page.screenshot({path:'test-results/forehead-zoom.png'});
});

test('the console keys work, by pointer and by keyboard',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.setViewportSize({width:1440,height:900});await page.goto('/');
  const root=page.locator('#particle-title'),keys=root.getByRole('button');
  await expect(root).toHaveAttribute('data-phase','complete');await expect(keys).toHaveCount(11);
  // Each button lies inside the console, clear of its neighbours.
  const outer=(await root.boundingBox())!,boxes=await Promise.all((await keys.all()).map(async key=>(await key.boundingBox())!));
  boxes.forEach((box,i)=>{
    expect(box.x).toBeGreaterThan(outer.x);expect(box.x+box.width).toBeLessThan(outer.x+outer.width);expect(box.y+box.height).toBeLessThan(outer.y+outer.height);
    const next=boxes[i+1];if(next&&i!==4)expect(box.x+box.width/2).toBeLessThan(next.x);
  });
  // A key without a link types its message on the screen.
  const still=()=>root.screenshot();await page.mouse.move(5,5);
  await root.getByRole('button',{name:/^About Me/}).click();await expect(root).toHaveAttribute('data-phase','revealing');await expect(root).toHaveAttribute('data-phase','complete');
  expect((await still()).length).toBeGreaterThan(20000);
  await root.getByRole('button',{name:/^Let's talk/}).focus();await page.keyboard.press('Enter');await expect(page.locator('#contact')).toBeVisible();await page.keyboard.press('Escape');
  await root.getByRole('button',{name:/^Featured work/}).click();await expect(page.locator('#hero')).toHaveAttribute('data-chapter','eye',{timeout:20000});
  expect(errors).toEqual([]);
});

test('the About Me key shows the bio, then the name again on a second press or after 15 seconds',async({page})=>{
  test.setTimeout(90000);
  // Keeps the last large line drawn on the console's screen, which is a canvas.
  await page.addInitScript(()=>{const fill=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(text:string,...rest:[number,number,number?]){if(this.canvas.width===1600&&text)document.documentElement.dataset.screen=/Alex Gilbreath|Tritons Thrift/.exec(text)?.[0]??document.documentElement.dataset.screen??'';return (fill as Function).call(this,text,...rest);} as typeof fill;});
  await page.setViewportSize({width:1280,height:900});await page.goto('/');
  const html=page.locator('html'),about=page.locator('#particle-title').getByRole('button',{name:/^About Me/});
  await expect(html).toHaveAttribute('data-screen','Alex Gilbreath',{timeout:15000});
  await about.click();await expect(html).toHaveAttribute('data-screen','Tritons Thrift',{timeout:15000});
  await about.click();await expect(html).toHaveAttribute('data-screen','Alex Gilbreath',{timeout:8000});
  await about.click();await expect(html).toHaveAttribute('data-screen','Tritons Thrift',{timeout:15000});
  await page.waitForTimeout(6000);await expect(html).toHaveAttribute('data-screen','Tritons Thrift');
  await expect(html).toHaveAttribute('data-screen','Alex Gilbreath',{timeout:25000});
});

test('without WebGL the console is shown as a picture',async({page})=>{
  await page.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,type:string,...rest:unknown[]){return type.startsWith('webgl')?null:(get as Function).call(this,type,...rest);} as typeof get;});
  await page.goto('/');
  await expect.poll(()=>page.locator('#particle-title img').evaluate(image=>(image as HTMLImageElement).naturalWidth)).toBeGreaterThan(500);
});
