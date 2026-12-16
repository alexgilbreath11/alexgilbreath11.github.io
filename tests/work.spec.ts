import {test,expect} from '@playwright/test';
import {BESIDE_EYE,PROJECTS,REGIONS} from '../src/brain/projects';

test('every club, role and highlight opens beside the brain',async({page})=>{
  test.setTimeout(90000);
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  await page.setViewportSize({width:1440,height:900});await page.goto('/#brain');
  const panel=page.locator('#work-panel'),hero=page.locator('#hero');
  await expect(hero).toHaveAttribute('data-chapter','brain',{timeout:20000});
  for(const id of Object.keys(REGIONS) as (keyof typeof REGIONS)[]){
    await page.locator(`[data-region=${id}]`).click();
    await expect(panel.getByRole('heading',{level:2})).toHaveText(REGIONS[id].theme);
    for(const project of PROJECTS.filter(item=>item.region===id)){
      const item=panel.locator(`#work-${project.id}`);
      await expect(item.getByRole('heading',{level:3})).toHaveText(project.title);
      for(const link of project.links)await expect(item.locator(`a[href="${link.href}"]`)).toHaveCount(1);
    }
  }
  // The panel scrolls by itself; the page stays on the brain.
  await page.locator('[data-region=frontal]').click();
  const box=(await panel.boundingBox())!;await page.mouse.move(box.x+box.width/2,600);
  for(let i=0;i<6;i++){await page.mouse.wheel(0,200);await page.waitForTimeout(40);}
  await expect.poll(()=>panel.locator('.work-body').evaluate(body=>body.scrollTop)).toBeGreaterThan(500);
  await expect(hero).toHaveAttribute('data-chapter','brain');await expect(hero).toHaveAttribute('data-journey','0.0000');
  // Leaving the chapter puts it away.
  await page.locator('#continue-eye').click();await expect(panel).toBeHidden();
  await expect(hero).toHaveAttribute('data-journey','1.0000',{timeout:20000});
  // Awards and certificates float around the eye, each with its title under its box.
  for(const project of BESIDE_EYE){
    const note=page.locator(`#eye-notes [data-highlight=${project.id}]`);
    await expect(note.locator('strong')).toHaveText(project.badge![0]);
    if(project.logo)expect(await note.locator('img').evaluate(image=>(image as HTMLImageElement).decode().then(()=>true))).toBe(true);
    await note.focus();await page.keyboard.press('Enter');
    await expect(panel.getByRole('heading',{level:3})).toHaveText(project.title);
    // Regression: the rule that dims the site's top bar here also dimmed the panel's headers.
    await expect.poll(()=>panel.evaluate(node=>[node,...node.querySelectorAll('*')].filter(part=>getComputedStyle(part).opacity!=='1').map(part=>`${part.tagName}.${part.className}`)),{message:`${project.id} is fully lit`}).toEqual([]);
    for(const link of project.links)await expect(panel.locator(`a[href="${link.href}"]`)).toHaveCount(1);
    await page.keyboard.press('Escape');await expect(panel).toBeHidden();await expect(note).toBeFocused();
  }
  await page.locator('#back-to-brain').click();await expect(page.locator('#eye-notes')).toBeHidden();
  expect(errors).toEqual([]);
});

// Regression: the old, larger name stayed on the GPU beside a squashed new one after a resize.
test('resizing the window draws the name once, in proportion',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'}); // Holds the console still, so both pictures show one pose.
  await page.setViewportSize({width:1440,height:900});await page.goto('/');
  await expect(page.locator('#hero')).toHaveAttribute('data-expression','idle');await page.waitForTimeout(800);
  await page.setViewportSize({width:483,height:700});await page.waitForTimeout(800);
  const resized=await page.locator('#particle-title').screenshot();
  await page.reload();await expect(page.locator('#hero')).toHaveAttribute('data-expression','idle');await page.waitForTimeout(1200);
  const fresh=await page.locator('#particle-title').screenshot();
  const spans=await page.evaluate(async images=>Promise.all(images.map(async data=>{
    const image=new Image();image.src=`data:image/png;base64,${data}`;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const g=canvas.getContext('2d')!;g.drawImage(image,0,0);
    const {data:pixels}=g.getImageData(0,0,image.width,image.height);let left=image.width,right=0;
    for(let i=0;i<pixels.length;i+=4)if(pixels[i]>150){const x=i/4%image.width;left=Math.min(left,x);right=Math.max(right,x);}
    return [left,right];
  })),[resized.toString('base64'),fresh.toString('base64')]);
  expect(Math.abs(spans[0][0]-spans[1][0])).toBeLessThan(5);expect(Math.abs(spans[0][1]-spans[1][1])).toBeLessThan(5);
});
