import './style.css';
import Lenis from 'lenis';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {loadPortraitAssets} from './hero/FallbackAssets';
import {PortraitStage,type Calibration} from './hero/PortraitStage';
import {ExpressionController,EXPRESSIONS,type Expression} from './hero/ExpressionController';
import {EyeEntry} from './hero/EyeEntry';
import {BrainEntry} from './hero/BrainEntry';
import {ParticleTitle} from './hero/ParticleTitle';
import {ChapterSnap} from './hero/ChapterSnap';
import {Swipe,touchScreen} from './hero/Swipe';
import {ZoomPortal,onPhaseTwoProgress,clamp01,smooth} from './hero/ZoomPortal';
import './touch.css'; // last, over the chapters' own styles
export {onPhaseTwoProgress};
/** Fractions of the page's scroll: portrait, brain at rest, flight along the optic nerve, eye at rest. */
// Stops sit right where each animation ends, so a gesture never waits through dead scroll.
const CHAPTERS={portraitEnd:.329,brain:.336,journeyStart:.346,journeyEnd:.935,eye:.945};
const $=<T extends HTMLElement>(selector:string):T=>document.querySelector<T>(selector)!;
async function bootstrap():Promise<void>{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const debug=new URLSearchParams(location.search).get('debug')==='true';
  const assets=await loadPortraitAssets();
  const calibration:Calibration={parallaxStrength:.014,rimLightIntensity:1,breathingAmplitude:.004,zoomFocalPoint:{x:.52,y:.72}};
  let stage:PortraitStage;
  try{stage=new PortraitStage($('#stage'),assets,calibration);}catch(error){document.documentElement.classList.remove('pf-from-spine');$('#particle-title').innerHTML='<img src="/images/console-still.webp" alt="">';$('#asset-note').hidden=false;$('#asset-note').textContent='Interactive view unavailable. Use the button below to view the portfolio.';$('#enter').onclick=()=>location.assign('/portfolio.html');console.error(error);return;}
  $('#asset-note').hidden=!assets.fallback;
  const expressions=new ExpressionController(),title=new ParticleTitle($('#particle-title'));
  const brain=new BrainEntry($('#brain-entry'),reduced);
  const eye=new EyeEntry($('#eye-entry'),brain,reduced);
  const portal=new ZoomPortal(progress=>window.dispatchEvent(new CustomEvent('portal-enter',{detail:{progress}})));
  const unsubscribe=onPhaseTwoProgress(progress=>window.dispatchEvent(new CustomEvent('phase-two-progress',{detail:{progress}})));
  gsap.registerPlugin(ScrollTrigger);
  let snap:ChapterSnap|null=null;
  const lenis=new Lenis({lerp:reduced?1:.085,smoothWheel:!reduced,virtualScroll:data=>snap?snap.gesture(data as never):true});lenis.on('scroll',ScrollTrigger.update);
  let journey=0,journeyVelocity=0,target=0,sequenceProgress=0,progress=0,last=0,overTitle=false,finger=false,letGoAt=0;
  // `/#eye` and `/#brain` (links on the spine page) land straight on that chapter.
  const landing=location.hash==='#eye'?CHAPTERS.eye:location.hash==='#brain'?CHAPTERS.brain:0;let arriving=landing>0;
  const pointer={x:-1000,y:-1000},mouse={x:0,y:0};
  const trigger=ScrollTrigger.create({trigger:'#phase-one',start:'top top',end:'bottom bottom',onUpdate:self=>target=self.progress});
  const events=new AbortController(),options={signal:events.signal};
  const titleBox=$('#particle-title');
  const follow=(e:PointerEvent):void=>{
    if(!e.isPrimary)return;
    pointer.x=e.clientX;pointer.y=e.clientY;mouse.x=e.clientX/innerWidth*2-1;mouse.y=1-e.clientY/innerHeight*2;letGoAt=0;
    if(e.pointerType==='mouse'){finger=false;return;}
    // A touch stays tied to whatever it started on, so ask where the finger really is.
    finger=true;const box=titleBox.getBoundingClientRect();
    overTitle=e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom;
  };
  const letGo=():void=>{mouse.x=0;mouse.y=0;pointer.x=-1000;pointer.y=-1000;overTitle=false;letGoAt=0;};
  window.addEventListener('pointermove',follow,options);window.addEventListener('pointerdown',follow,options);
  // A lifted finger is still looked at for a moment, so even a tap earns a glance.
  for(const type of ['pointerup','pointercancel'] as const)window.addEventListener(type,e=>{if(e.pointerType!=='mouse'&&e.isPrimary){finger=false;letGoAt=performance.now()+900;}},options);
  document.documentElement.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')letGo();},options);
  titleBox.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')overTitle=true;},options);titleBox.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')overTitle=false;},options);
  // Each scroll gesture moves one chapter: portrait, then brain, then the flight along the nerve to the eye.
  snap=new ChapterSnap(lenis,[0,CHAPTERS.brain,CHAPTERS.eye],()=>({start:trigger.start,end:trigger.end}),reduced);
  window.addEventListener('keydown',snap.key,options);
  new Swipe(snap.swipe,events.signal);
  if(touchScreen)$('.scroll-invitation').textContent='or swipe up';
  const zoomed=():boolean=>(window.visualViewport?.scale??1)>1.02;
  let lifted=0;
  const settle=():void=>{clearTimeout(lifted);lifted=window.setTimeout(()=>{if(!zoomed())snap!.settle();},300);};
  window.addEventListener('touchstart',()=>clearTimeout(lifted),{...options,passive:true});
  window.addEventListener('touchend',e=>{if(!e.touches.length)settle();},{...options,passive:true});
  // Zoomed in with two fingers, one finger has to be able to move around the page again.
  window.visualViewport?.addEventListener('resize',()=>{if(document.documentElement.classList.toggle('zoomed',zoomed()))clearTimeout(lifted);},options);
  const goTo=(position:number,duration?:number):void=>snap!.to(position,duration);
  $('#enter').addEventListener('click',()=>goTo(CHAPTERS.brain),options);
  $('#continue-eye').addEventListener('click',()=>goTo(CHAPTERS.eye),options);
  $('#back-to-brain').addEventListener('click',()=>goTo(CHAPTERS.brain),options);
  $('#demo-start').addEventListener('click',()=>{
    $<HTMLDialogElement>('#demo').close();
    goTo(CHAPTERS.brain);
  },options);
  const contact=$<HTMLDialogElement>('#contact');
  $('.contact-close').addEventListener('click',()=>contact.close(),options);
  contact.addEventListener('click',event=>{if(event.target===contact)contact.close();},options);
  document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach(button=>button.addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(button.dataset.copy!);button.textContent='Copied';}catch{button.textContent='Select to copy';}
    setTimeout(()=>button.textContent='Copy',1800);
  },options));
  $('#return').addEventListener('click',()=>{goTo(0);$('#enter').focus({preventScroll:true});},options);
  const resize=():void=>{stage.resize();title.resize();snap!.resized(()=>ScrollTrigger.refresh());};
  window.addEventListener('resize',resize,options);
  window.addEventListener('orientationchange',()=>setTimeout(resize,350),options); // iPadOS settles its layout late.
  let debugOutput:HTMLOutputElement|null=null;
  if(debug){
    const panel=document.createElement('aside');panel.id='debug';panel.setAttribute('aria-label','Portrait calibration');panel.innerHTML='<strong>Portrait calibration</strong><output></output>';document.body.append(panel);debugOutput=panel.querySelector('output');
    for(const [key,min,max,step] of [['parallaxStrength',0,.12,.001],['rimLightIntensity',0,2,.01],['breathingAmplitude',0,.02,.001]] as const){const label=document.createElement('label');label.textContent=key;const input=document.createElement('input');input.type='range';input.min=String(min);input.max=String(max);input.step=String(step);input.value=String(calibration[key]);input.addEventListener('input',()=>calibration[key]=Number(input.value),options);label.append(input);panel.append(label);}
    const focalInputs:HTMLInputElement[]=[];
    for(const axis of ['x','y'] as const){const label=document.createElement('label');label.textContent=`Zoom focal ${axis}`;const input=document.createElement('input');input.type='range';input.min='0';input.max='1';input.step='.001';input.value=String(calibration.zoomFocalPoint[axis]);input.addEventListener('input',()=>calibration.zoomFocalPoint[axis]=Number(input.value),options);focalInputs.push(input);label.append(input);panel.append(label);}
    for(const state of [...EXPRESSIONS,'auto'] as const){const button=document.createElement('button');button.textContent=state;button.addEventListener('click',()=>expressions.manual=state==='auto'?null:state as Expression,options);panel.append(button);}
    const copy=document.createElement('button');copy.textContent='Copy JSON';copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(JSON.stringify(calibration,null,2));copy.textContent='Copied';}catch{copy.textContent='Copy unavailable';}},options);panel.append(copy);
    const note=document.createElement('p');note.textContent=`Click portrait to set focal point. ${assets.fallback?'Missing: '+assets.missing.join(', '):'Portrait photos loaded.'}`;panel.append(note);
    $('#stage').addEventListener('click',e=>{calibration.zoomFocalPoint=stage.focalPoint(e.clientX,e.clientY);focalInputs[0].value=String(calibration.zoomFocalPoint.x);focalInputs[1].value=String(calibration.zoomFocalPoint.y);},options);
  }
  const fading=[$('.intro'),$('.hero-bottom'),$('#asset-note')];let entered=false;
  const tick=(time:number):void=>{
    const dt=Math.min(last?time-last:1/60,.1);last=time;lenis.raf(time*1000);snap!.track();
    if(letGoAt&&performance.now()>letGoAt)letGo();
    if(arriving&&target>=landing-.01){arriving=false;sequenceProgress=target;journey=landing===CHAPTERS.eye?1:0;journeyVelocity=0;}
    sequenceProgress=reduced?target:sequenceProgress+(target-sequenceProgress)*(1-Math.exp(-10*dt));if(Math.abs(target-sequenceProgress)<.0001)sequenceProgress=target;sequenceProgress=clamp01(sequenceProgress);
    progress=clamp01(sequenceProgress/CHAPTERS.portraitEnd);
    // A critically damped spring on top of the scroll smoothing: the flight never jerks to a stop.
    const journeyTarget=clamp01((sequenceProgress-CHAPTERS.journeyStart)/(CHAPTERS.journeyEnd-CHAPTERS.journeyStart));
    if(reduced)journey=journeyTarget;else{
      const omega=2/.3,x=omega*dt,decay=1/(1+x+.48*x*x+.235*x*x*x),change=journey-journeyTarget,step=(journeyVelocity+omega*change)*dt;
      journeyVelocity=(journeyVelocity-omega*step)*decay;journey=clamp01(journeyTarget+(change+step)*decay);
      if(Math.abs(journey-journeyTarget)<5e-5&&Math.abs(journeyVelocity)<1e-3){journey=journeyTarget;journeyVelocity=0;}
    }
    const state=expressions.update(mouse.x,mouse.y,pointer.x<-500?null:stage.look(pointer.x,pointer.y),overTitle,progress,dt,time);const transition=portal.update(progress);
    stage.update(dt,time,state,expressions.mouse,transition,reduced);eye.update(journey,dt);brain.update(progress,journey);
    $('#stage').style.opacity=String(1-smooth(.8,.96,progress));
    $('#stage').style.pointerEvents=debug&&progress<.1?'auto':'none';
    title.update(dt,time,progress,pointer,reduced,finger);
    for(const element of fading){element.style.opacity=String(1-smooth(.03,.22,progress));element.inert=progress>.2;}
    const inPortal=progress>=.9&&journey<.04;if(inPortal!==entered){entered=inPortal;$('#portal-end').hidden=!entered;if(entered&&document.activeElement===$('#enter'))$('#continue-eye').focus({preventScroll:true});}
    if(journey>=.95&&$('#eye-chapter-controls').hidden&&document.activeElement===$('#continue-eye'))$('#eye-entry').focus({preventScroll:true});
    $('#eye-chapter-controls').hidden=journey<.95;
    $('#hero').dataset.chapter=journey>=.9?'eye':journey>0?'nerve':progress>=.9?'brain':'portrait';
    $('#hero').dataset.journey=journey.toFixed(4);$('#hero').dataset.sequenceProgress=sequenceProgress.toFixed(4);
    $('#hero').dataset.progress=progress.toFixed(4);$('#hero').dataset.expression=state;
    if(debugOutput)debugOutput.textContent=`Scroll ${progress.toFixed(3)} · ${state}\n${progress>=.85?'Phase 2 Mount: 3D Brain Entry':''}`;
  };
  gsap.ticker.add(tick);
  // Paint the eye while the visitor is still with the portrait.
  setTimeout(()=>('requestIdleCallback' in window?requestIdleCallback(()=>void eye.load(),{timeout:2500}):void eye.load()),900);
  gsap.ticker.lagSmoothing(0);ScrollTrigger.refresh();
  if(arriving){
    history.replaceState(null,'',location.pathname+location.search);
    if(landing===CHAPTERS.eye)eye.emerge();lenis.scrollTo(trigger.start+(trigger.end-trigger.start)*landing,{immediate:true,force:true});
    document.documentElement.classList.remove('pf-from-spine');
  }
  if(import.meta.hot)import.meta.hot.dispose(()=>{events.abort();gsap.ticker.remove(tick);trigger.kill();lenis.destroy();unsubscribe();stage.dispose();title.dispose();brain.dispose();eye.dispose();$('#debug')?.remove();});
}
void bootstrap();
