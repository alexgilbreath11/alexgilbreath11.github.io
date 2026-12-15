import './eye.css';
import {EyeDynamics} from './EyeDynamics';
import {EyeStage} from './EyeStage';
import {PupilPortal} from './PupilPortal';
const root=document.querySelector<HTMLElement>('#eye-stage')!;
const status=document.querySelector<HTMLElement>('#eye-status')!;
async function start():Promise<void>{
  let stage:EyeStage;
  try{stage=await EyeStage.create(document.querySelector<HTMLCanvasElement>('#eye-canvas')!);}catch(error){status.textContent='The interactive eye could not load.';status.className='eye-message';console.error(error);return;}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,dynamics=new EyeDynamics(reduced),portal=new PupilPortal(root,dynamics,reduced);
  const events=new AbortController(),options={signal:events.signal};
  root.dataset.ready='true';status.textContent='Interactive eyeball ready. It follows the pointer and looks around when the pointer rests.';
  const look=(event:PointerEvent):void=>dynamics.lookAt(event.clientX/innerWidth*2-1,1-event.clientY/innerHeight*2);
  window.addEventListener('pointermove',event=>{look(event);portal.point(event.clientX,event.clientY);},options);
  root.addEventListener('pointerdown',event=>{portal.point(event.clientX,event.clientY);look(event);dynamics.startle();},options);
  root.addEventListener('click',()=>portal.click(),options);
  root.addEventListener('keydown',event=>{if(event.key==='Enter')portal.enter();},options);
  document.documentElement.addEventListener('pointerleave',()=>{dynamics.release();portal.leave();},options);
  window.addEventListener('resize',()=>stage.resize(),options);
  // ?debug=true adds a scrubber for the brain-to-eye camera move.
  let progress=1;
  if(new URLSearchParams(location.search).get('debug')==='true'){
    const panel=document.createElement('aside');panel.id='eye-debug';panel.setAttribute('aria-label','Eye calibration');
    const add=(name:string,input:HTMLInputElement):void=>{const label=document.createElement('label');label.append(name,input);panel.append(label);};
    const scrub=document.createElement('input');scrub.type='range';scrub.min='0';scrub.max='1';scrub.step='.001';scrub.value='1';scrub.addEventListener('input',()=>progress=Number(scrub.value),options);add('Pathway progress',scrub);
    const wander=document.createElement('input');wander.type='checkbox';wander.checked=true;wander.addEventListener('change',()=>dynamics.wander=wander.checked,options);add('Look around when idle',wander);
    document.body.append(panel);
  }
  let request=0,last=0,time=0;
  const tick=(now:number):void=>{
    request=requestAnimationFrame(tick);
    const dt=Math.min(last?(now-last)/1000:1/60,.1);last=now;if(document.hidden)return;time+=dt;
    const {peek,dive}=portal.frame(dt,stage.anatomy,stage.view,true);const gaze=dynamics.update(dt,time);stage.update(gaze,time,progress,peek,dive);
    root.dataset.gazeX=gaze.gazeX.toFixed(3);root.dataset.gazeY=gaze.gazeY.toFixed(3);
  };
  request=requestAnimationFrame(tick);
  if(import.meta.hot)import.meta.hot.dispose(()=>{cancelAnimationFrame(request);events.abort();stage.dispose();document.querySelector('#eye-debug')?.remove();});
}
void start();
