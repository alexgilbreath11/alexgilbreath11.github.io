import './style.css';
import Lenis from 'lenis';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {loadPortraitAssets} from './hero/FallbackAssets';
import {PortraitStage,type Calibration} from './hero/PortraitStage';
import {ExpressionController,type Expression} from './hero/ExpressionController';
import {EyeEntry} from './hero/EyeEntry';
import {BrainEntry} from './hero/BrainEntry';
import {ParticleTitle} from './hero/ParticleTitle';
import {ZoomPortal,onPhaseTwoProgress,clamp01,smooth} from './hero/ZoomPortal';
export {onPhaseTwoProgress};
const $=<T extends HTMLElement>(selector:string):T=>document.querySelector<T>(selector)!;
async function bootstrap():Promise<void>{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const debug=new URLSearchParams(location.search).get('debug')==='true';
  const assets=await loadPortraitAssets();
  const calibration:Calibration={parallaxStrength:.035,rimLightIntensity:.35,breathingAmplitude:.003,zoomFocalPoint:{x:.5,y:.68}};
  let stage:PortraitStage;
  try{stage=new PortraitStage($('#stage'),assets,calibration);}catch(error){$('#asset-note').hidden=false;$('#asset-note').textContent='Interactive view unavailable. Visit Selected work above.';$('#enter').onclick=()=>location.assign('/portfolio.html');console.error(error);return;}
  $('#asset-note').hidden=!assets.fallback;
  const expressions=new ExpressionController(),title=new ParticleTitle($('#particle-title'));
  const brain=new BrainEntry($('#brain-entry'),reduced);
  const eye=new EyeEntry($('#eye-entry'),reduced);
  const portal=new ZoomPortal(progress=>window.dispatchEvent(new CustomEvent('portal-enter',{detail:{progress}})));
  const unsubscribe=onPhaseTwoProgress(progress=>window.dispatchEvent(new CustomEvent('phase-two-progress',{detail:{progress}})));
  gsap.registerPlugin(ScrollTrigger);
  const lenis=new Lenis({lerp:reduced?1:.085,smoothWheel:!reduced});lenis.on('scroll',ScrollTrigger.update);
  let target=0,sequenceProgress=0,progress=0,last=0,overTitle=false;
  const pointer={x:-1000,y:-1000},mouse={x:0,y:0};
  const trigger=ScrollTrigger.create({trigger:'#phase-one',start:'top top',end:'bottom bottom',onUpdate:self=>target=self.progress});
  const events=new AbortController(),options={signal:events.signal};
  window.addEventListener('pointermove',e=>{pointer.x=e.clientX;pointer.y=e.clientY;mouse.x=e.clientX/innerWidth*2-1;mouse.y=1-e.clientY/innerHeight*2;},options);
  document.documentElement.addEventListener('pointerleave',()=>{mouse.x=0;mouse.y=0;pointer.x=-1000;pointer.y=-1000;overTitle=false;},options);
  $('#particle-title').addEventListener('pointerenter',()=>overTitle=true,options);$('#particle-title').addEventListener('pointerleave',()=>overTitle=false,options);
  const goTo=(position:number,duration=1.7):void=>lenis.scrollTo(trigger.start+(trigger.end-trigger.start)*position,{duration:reduced?0:duration});
  $('#enter').addEventListener('click',()=>goTo(.5,2.8),options);
  $('#continue-eye').addEventListener('click',()=>{goTo(.93);},options);
  $('#eye-nav').addEventListener('click',event=>{event.preventDefault();goTo(.93);},options);
  $('#back-to-brain').addEventListener('click',()=>goTo(.5),options);
  $('#return').addEventListener('click',()=>{lenis.scrollTo(0,{duration:reduced?0:1.6});$('#enter').focus({preventScroll:true});},options);
  window.addEventListener('resize',()=>{stage.resize();title.resize();ScrollTrigger.refresh();},options);
  let debugOutput:HTMLOutputElement|null=null;
  if(debug){
    const panel=document.createElement('aside');panel.id='debug';panel.setAttribute('aria-label','Portrait calibration');panel.innerHTML='<strong>Portrait calibration</strong><output></output>';document.body.append(panel);debugOutput=panel.querySelector('output');
    for(const [key,min,max,step] of [['parallaxStrength',0,.12,.001],['rimLightIntensity',0,2,.01],['breathingAmplitude',0,.02,.001]] as const){const label=document.createElement('label');label.textContent=key;const input=document.createElement('input');input.type='range';input.min=String(min);input.max=String(max);input.step=String(step);input.value=String(calibration[key]);input.addEventListener('input',()=>calibration[key]=Number(input.value),options);label.append(input);panel.append(label);}
    const focalInputs:HTMLInputElement[]=[];
    for(const axis of ['x','y'] as const){const label=document.createElement('label');label.textContent=`Zoom focal ${axis}`;const input=document.createElement('input');input.type='range';input.min='0';input.max='1';input.step='.001';input.value=String(calibration.zoomFocalPoint[axis]);input.addEventListener('input',()=>calibration.zoomFocalPoint[axis]=Number(input.value),options);focalInputs.push(input);label.append(input);panel.append(label);}
    for(const state of ['idle','look-left','look-right','look-up','react','shocked','auto'] as const){const button=document.createElement('button');button.textContent=state;button.addEventListener('click',()=>expressions.manual=state==='auto'?null:state as Expression,options);panel.append(button);}
    const copy=document.createElement('button');copy.textContent='Copy JSON';copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(JSON.stringify(calibration,null,2));copy.textContent='Copied';}catch{copy.textContent='Copy unavailable';}},options);panel.append(copy);
    const note=document.createElement('p');note.textContent=`Click portrait to set focal point. ${assets.fallback?'Test assets: '+assets.missing.join(', '):'Real portrait assets loaded.'}`;panel.append(note);
    $('#stage').addEventListener('click',e=>{calibration.zoomFocalPoint=stage.focalPoint(e.clientX,e.clientY);focalInputs[0].value=String(calibration.zoomFocalPoint.x);focalInputs[1].value=String(calibration.zoomFocalPoint.y);},options);
  }
  const fading=[$('.intro'),$('.side-note'),$('.hero-bottom'),$('#asset-note')];let entered=false;
  const tick=(time:number):void=>{
    const dt=Math.min(last?time-last:1/60,.1);last=time;lenis.raf(time*1000);
    sequenceProgress=reduced?target:sequenceProgress+(target-sequenceProgress)*(1-Math.exp(-10*dt));if(Math.abs(target-sequenceProgress)<.0001)sequenceProgress=target;sequenceProgress=clamp01(sequenceProgress);
    progress=clamp01(sequenceProgress/.4);
    const state=expressions.update(mouse.x,mouse.y,overTitle,progress,dt,time);const transition=portal.update(progress);
    stage.update(dt,time,state,expressions.mouse,transition,reduced);brain.update(progress,sequenceProgress);eye.update(sequenceProgress,dt,mouse);
    $('#stage').style.opacity=String(1-smooth(.8,.96,progress));
    $('#stage').style.pointerEvents=debug&&progress<.1?'auto':'none';
    title.update(dt,time,progress,pointer,reduced);
    for(const element of fading){element.style.opacity=String(1-smooth(.03,.22,progress));element.inert=progress>.2;}
    const inPortal=progress>=.9&&sequenceProgress<.76;if(inPortal!==entered){entered=inPortal;$('#portal-end').hidden=!entered;if(entered&&document.activeElement===$('#enter'))$('#portal-end a').focus({preventScroll:true});}
    if(sequenceProgress>=.85&&$('#eye-chapter-controls').hidden&&document.activeElement===$('#continue-eye'))$('#eye-entry').focus({preventScroll:true});
    $('#eye-chapter-controls').hidden=sequenceProgress<.85;
    $('#hero').dataset.chapter=sequenceProgress>=.82?'eye':progress>=.9?'brain':'portrait';
    $('#hero').dataset.sequenceProgress=sequenceProgress.toFixed(4);
    $('#hero').dataset.progress=progress.toFixed(4);$('#hero').dataset.expression=state;
    if(debugOutput)debugOutput.textContent=`Scroll ${progress.toFixed(3)} · ${state}\n${progress>=.85?'Phase 2 Mount: 3D Brain Entry':''}`;
  };
  gsap.ticker.add(tick);gsap.ticker.lagSmoothing(0);ScrollTrigger.refresh();
  if(import.meta.hot)import.meta.hot.dispose(()=>{events.abort();gsap.ticker.remove(tick);trigger.kill();lenis.destroy();unsubscribe();stage.dispose();title.dispose();brain.dispose();eye.dispose();$('#debug')?.remove();});
}
void bootstrap();
