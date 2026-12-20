import {test,expect,type Page} from '@playwright/test';
import {BESIDE_EYE,REGIONS} from '../src/brain/projects';
test.use({hasTouch:true,isMobile:true});
type Point=[x:number,y:number];
const PHONE={width:390,height:700},IPAD={width:820,height:1106},IPAD_WIDE={width:1180,height:746};

/** A real finger, with the timing of the gesture stated rather than left to the speed of the machine. */
async function finger(page:Page){
  const cdp=await page.context().newCDPSession(page);let clock=Date.now()/1000;
  const send=(type:'touchStart'|'touchMove'|'touchEnd',points:Point[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id})),timestamp:clock});
  const along=async(path:Point[],ms:number)=>{
    // Sent without waiting for each frame, so a slow machine cannot stretch a swipe into a drag.
    clock=Math.max(clock+.3,Date.now()/1000);const sent=[send('touchStart',[path[0]])];
    const legs=path.length-1,steps=Math.max(4,Math.round(ms/16/legs));
    for(let leg=0;leg<legs;leg++)for(let i=1;i<=steps;i++){clock+=ms/1000/legs/steps;const [a,b]=[path[leg],path[leg+1]];sent.push(send('touchMove',[[a[0]+(b[0]-a[0])*i/steps,a[1]+(b[1]-a[1])*i/steps]]));}
    await Promise.all(sent);
  };
  const lift=()=>{clock+=.008;return send('touchEnd',[]);};
  return {send,lift,hold:along,drag:(path:Point[],ms:number)=>Promise.all([along(path,ms),lift()])};
}
const ready=async(page:Page,size:{width:number;height:number},url='/')=>{
  await page.setViewportSize(size);await page.goto(url);
  await expect(page.locator('#hero')).toHaveAttribute('data-expression','idle',{timeout:20000});
};
const chapter=(page:Page,name:string)=>expect(page.locator('#hero')).toHaveAttribute('data-chapter',name,{timeout:25000});
const settled=async(page:Page,journey:string)=>expect(page.locator('#hero')).toHaveAttribute('data-journey',journey,{timeout:25000});

test('the face follows a finger, and slow or sideways drags never change chapter',async({page})=>{
  test.setTimeout(90000);
  await ready(page,IPAD);const hero=page.locator('#hero'),touch=await finger(page);
  // One finger, down on the keyboard and then all around the face.
  await touch.hold([[250,250],[790,640]],900);await expect(hero).toHaveAttribute('data-expression','look-right');
  for(const [x,y,gaze] of [[30,640,'look-left'],[400,1095,'look-down'],[400,700,'idle']] as const){
    await touch.send('touchMove',[[x,y]]);await expect(hero).toHaveAttribute('data-expression',gaze);
  }
  await touch.send('touchMove',[[790,640]]);await expect(hero).toHaveAttribute('data-expression','look-right');
  await touch.lift();await expect(hero).toHaveAttribute('data-expression','idle'); // looks back once the finger is gone
  await touch.drag([[700,700],[100,660]],160);
  await touch.drag([[400,500],[520,640],[400,780],[280,640],[400,500]],700);
  await touch.drag([[400,600],[400,760]],1600);
  await page.waitForTimeout(600);await expect(hero).toHaveAttribute('data-sequence-progress','0.0000');
});

for(const [name,size] of [['phone',PHONE],['iPad',IPAD],['iPad on its side',IPAD_WIDE]] as const)test(`swipes move one chapter each way on ${name}`,async({page})=>{
  test.setTimeout(150000);
  await ready(page,size);const {width:w,height:h}=size,touch=await finger(page);
  const up=(ms=140,reach=170)=>touch.drag([[w*.5,h*.7],[w*.5+12,h*.7-reach]],ms),down=(ms=140)=>touch.drag([[w*.5,h*.4],[w*.5-12,h*.4+170]],ms);
  await up();await chapter(page,'brain');await settled(page,'0.0000');
  await page.waitForTimeout(600);await up(60,60);await chapter(page,'eye');await settled(page,'1.0000'); // a short flick counts too
  await down();await chapter(page,'brain');await settled(page,'0.0000');
  await page.waitForTimeout(600);await down(220);await chapter(page,'portrait');
  await expect(page.locator('#hero')).toHaveAttribute('data-sequence-progress','0.0000',{timeout:20000});
  // A long, slow, straight pull is a swipe as well.
  await up(900,h*.45);await chapter(page,'brain');
});

test('a swipe back during the move turns it around, and a second swipe on never skips a chapter',async({page})=>{
  test.setTimeout(90000);
  await ready(page,IPAD);const touch=await finger(page),at=()=>page.locator('#hero').getAttribute('data-sequence-progress').then(Number);
  await Promise.all([touch.drag([[400,800],[400,600]],140),touch.drag([[400,800],[400,600]],140)]);
  await expect.poll(at,{timeout:25000}).toBeCloseTo(.336,3);await page.waitForTimeout(1000);expect(await at()).toBeCloseTo(.336,3);
  await touch.drag([[400,500],[400,700]],140);await expect.poll(at).toBeLessThan(.32);
  await touch.drag([[400,800],[400,600]],140);await chapter(page,'brain');await expect.poll(at,{timeout:15000}).toBeCloseTo(.336,3);
});

test('two fingers and swipes that start on a key do nothing by accident',async({page})=>{
  await ready(page,PHONE);const touch=await finger(page),hero=page.locator('#hero');
  await touch.send('touchStart',[[150,400],[250,500]]);
  for(let i=1;i<9;i++)await touch.send('touchMove',[[150,400-i*15],[250,500-i*15]]);
  await touch.lift();await expect(hero).toHaveAttribute('data-sequence-progress','0.0000');
  const demo=(await page.locator('#particle-title').getByRole('button',{name:/^Demo/}).boundingBox())!,x=demo.x+demo.width/2,y=demo.y+demo.height/2;
  await touch.drag([[x,y],[x,y-180]],150);await chapter(page,'brain');await expect(page.locator('#demo')).toBeHidden();
});

test('every console key answers a tap and reaches its destination',async({page,context})=>{
  test.setTimeout(90000);
  await page.emulateMedia({reducedMotion:'reduce'});
  await context.route(/instagram|linkedin|github/,route=>route.fulfill({body:'ok'}));
  await page.addInitScript(()=>{
    const fillText=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(text,x,y,maxWidth){
      if(this.canvas.width===1600&&text.includes("I'm Alex")) document.documentElement.dataset.bio='shown';
      fillText.call(this,text,x,y,maxWidth);
    };
  });
  await ready(page,PHONE);const keys=page.locator('#particle-title');
  await expect(keys.getByRole('button')).toHaveCount(10);
  for(const [name,url] of [[/^Résumé/,/resume/],[/^Instagram/,/instagram/],[/^LinkedIn/,/linkedin/],[/^GitHub/,/github/]] as const){
    const opened=context.waitForEvent('page');await keys.getByRole('button',{name}).tap();const tab=await opened;await tab.waitForURL(url);await tab.close();
  }
  const protocol=await context.newCDPSession(page);await protocol.send('Page.enable');
  const email=new Promise(resolve=>protocol.once('Page.frameRequestedNavigation',({url})=>resolve(url)));
  await keys.getByRole('button',{name:/^Email Alex/}).tap();
  await expect(email).resolves.toBe('mailto:alex.gilbreath@gmail.com');
  await protocol.detach();
  await keys.getByRole('button',{name:/^About Me/}).tap();
  await expect(page.locator('html')).toHaveAttribute('data-bio','shown');
  await keys.getByRole('button',{name:/^Demo/}).tap();await expect(page.locator('#demo')).toBeVisible();
  await page.getByRole('button',{name:'Close demo'}).tap();await expect(page.locator('#demo')).toBeHidden();
  await keys.getByRole('button',{name:/^The brain/}).tap();await chapter(page,'brain');
  for(const [id,region] of Object.entries(REGIONS)){
    await page.locator(`[data-region=${id}]`).tap();
    await expect(page.locator('#work-title')).toHaveText(region.theme);
    await page.locator('.work-close').tap();
  }
  await page.locator('#continue-eye').tap();await chapter(page,'eye');
  for(const project of BESIDE_EYE){
    await page.locator(`[data-highlight=${project.id}] .note-box`).tap();
    await expect(page.locator('#work-title')).toHaveText(project.badge![0]);
    await page.locator('.work-close').tap();
  }
  await page.locator('#back-to-brain').tap();await chapter(page,'brain');
  await page.locator('#return').tap();await chapter(page,'portrait');
  await keys.getByRole('button',{name:/^The eye/}).tap();await settled(page,'1.0000');
  await page.locator('#back-to-brain').tap();await chapter(page,'brain');
  await page.locator('#return').tap();await chapter(page,'portrait');
  await keys.getByRole('button',{name:/^The spine/}).tap();await expect(page).toHaveURL(/\/spine\/Spine\.dc\.html$/);
});

test('short phones in either orientation have clear key targets and full-size guide rows',async({page})=>{
  test.setTimeout(90000);
  await page.emulateMedia({reducedMotion:'reduce'});
  await ready(page,{width:320,height:568});
  for(const size of [{width:320,height:568},{width:844,height:390}]){
    await page.setViewportSize(size);
    const keys=page.locator('#particle-title button');
    await expect.poll(()=>keys.evaluateAll(buttons=>buttons.map(button=>{
      const {x,y,width,height}=button.getBoundingClientRect();
      return document.elementFromPoint(x+width/2,y+height/2)===button;
    }))).toEqual(Array(10).fill(true));
    const demo=page.locator('#particle-title').getByRole('button',{name:/^Demo/});
    const cap=(await demo.boundingBox())!;
    await page.touchscreen.tap(cap.x+cap.width/2,cap.y+cap.height+6);
    await expect(page.locator('#demo')).toBeVisible();
    await page.getByRole('button',{name:'Close demo'}).tap();
    const list=page.locator('#guide-keys'),toggle=page.getByRole('button',{name:'Keyboard guide'});
    await expect(list).toBeHidden();
    await toggle.tap();await expect(toggle).toHaveAttribute('aria-expanded','true');
    await expect(list.getByRole('button')).toHaveCount(10);
    const row=list.locator('div',{hasText:'Preview the portfolio chapters'});
    await row.scrollIntoViewIfNeeded();
    const box=(await row.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    await page.touchscreen.tap(box.x+box.width-20,box.y+box.height/2);
    await expect(page.locator('#demo')).toBeVisible();await expect(list).toBeHidden();
    await page.getByRole('button',{name:/^Start exploring/}).tap();await chapter(page,'brain');
    await page.locator('#return').tap();await chapter(page,'portrait');
  }
});

test('the brain turns with a finger, and taps open and close its regions',async({page})=>{
  test.setTimeout(90000);
  await ready(page,PHONE,'/');await page.locator('#enter').tap();await chapter(page,'brain');
  await expect(page.locator('#portal-end')).toBeVisible();const touch=await finger(page),panel=page.locator('#work-panel'),hero=page.locator('#hero');
  const turn=()=>page.locator('brain-stage').evaluate(brain=>(brain as unknown as {_root:{rotation:{y:number}}})._root.rotation.y);
  const risen=()=>expect.poll(async()=>Math.round((await panel.boundingBox())!.y)).toBe(Math.round(PHONE.height*.32)); // has finished sliding up
  // The list of regions scrolls sideways under a finger.
  const list=page.locator('.brain-controls');await touch.drag([[330,108],[60,108]],260);
  await expect.poll(()=>list.evaluate(node=>node.scrollLeft)).toBeGreaterThan(80);
  await page.getByRole('button',{name:'Pause rotation'}).tap();await page.waitForTimeout(1500);
  const before=await turn();await touch.drag([[110,310],[280,315]],300);expect(await turn()-before).toBeGreaterThan(.7);
  await expect(panel).toBeHidden();await expect(hero).toHaveAttribute('data-chapter','brain');
  // A tap that trembles is still a tap.
  await touch.drag([[195,300],[199,304]],90);await expect(panel).toBeVisible();
  await risen();
  const body=panel.locator('.work-body');await touch.drag([[195,600],[195,380]],200);
  await expect.poll(()=>body.evaluate(node=>node.scrollTop)).toBeGreaterThan(60);await expect(hero).toHaveAttribute('data-chapter','brain');
  // The sheet comes down with the finger.
  await touch.drag([[150,270],[150,480]],260);await expect(panel).toBeHidden();
  await page.locator('[data-region=frontal]').tap();await expect(panel).toBeVisible();await risen();
  await page.locator('.work-close').tap();await expect(panel).toBeHidden();await expect(hero).toHaveAttribute('data-chapter','brain');
});

test('turning the iPad keeps the chapter',async({page})=>{
  test.setTimeout(90000);
  await ready(page,IPAD);const hero=page.locator('#hero');
  for(const [button,name,journey] of [['#enter','brain','0.0000'],['#continue-eye','eye','1.0000']] as const){
    await page.locator(button).tap();await chapter(page,name);await settled(page,journey);await page.waitForTimeout(400);
    for(const size of [IPAD_WIDE,IPAD]){await page.setViewportSize(size);await page.waitForTimeout(900);await expect(hero).toHaveAttribute('data-chapter',name);await expect(hero).toHaveAttribute('data-journey',journey);}
  }
});

test('the eye follows a finger, and only a tap on its pupil goes on to the spine',async({page})=>{
  test.setTimeout(120000);
  await ready(page,IPAD,'/');const eye=page.locator('#eye-entry'),touch=await finger(page);
  await expect(eye).toHaveAttribute('data-ready','true',{timeout:20000});
  await page.locator('#particle-title').getByRole('button',{name:/^The eye/}).tap();await settled(page,'1.0000');
  const gaze=(axis:string)=>eye.getAttribute(`data-gaze-${axis}`).then(Number);
  await touch.hold([[410,553],[790,553]],600);await expect.poll(()=>gaze('x')).toBeGreaterThan(.6);
  await touch.send('touchMove',[[30,553]]);await expect.poll(()=>gaze('x')).toBeLessThan(-.6);await touch.lift();
  await chapter(page,'eye');
  const note=(await page.locator('[data-highlight]').first().boundingBox())!;await page.touchscreen.tap(note.x+note.width/2,note.y+40);await expect(page.locator('#work-panel')).toBeVisible();
  await page.locator('.work-close').tap();await expect(page.locator('#work-panel')).toBeHidden();
  await page.touchscreen.tap(410,900);await page.waitForTimeout(700);await expect(page).not.toHaveURL(/spine/);
  // Slightly off the pupil, as fingertips are, and while the eye is looking elsewhere.
  const [x,y]=await eye.evaluate(node=>[Number(node.dataset.pupilX),Number(node.dataset.pupilY)]);
  await page.touchscreen.tap(x+6,y+6);await page.waitForURL('**/spine/Spine.dc.html',{timeout:40000});
});

test('the spine turns with a finger, scrolls, and opens a project on a tap',async({page})=>{
  test.setTimeout(90000);
  for(const size of [PHONE,IPAD,IPAD_WIDE]){
    await page.setViewportSize(size);await page.goto('/spine/Spine.dc.html');
    await expect(page.locator('canvas[data-anatomy="regional-vertebrae"]')).toHaveAttribute('data-vertebrae','24',{timeout:20000});
    await expect(page.getByText('Tap the spine to see my projects')).toBeVisible();
    const touch=await finger(page),x=size.width/2,close=page.getByRole('button',{name:'Close',exact:true});
    await touch.drag([[x,size.height*.5],[x,size.height*.5-200]],200);await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(80);
    await expect(close).toHaveCount(0);
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.waitForTimeout(300);
    await page.touchscreen.tap(x+14,size.height*.2);await expect(close).toBeVisible();
    await close.tap();await expect(close).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});
