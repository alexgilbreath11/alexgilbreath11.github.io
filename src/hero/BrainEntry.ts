import type {Object3D,PerspectiveCamera,WebGLRenderer} from 'three';
import '../../brain/brain-stage.js';
import { smooth } from './ZoomPortal';
import {WorkPanel} from '../brain/WorkPanel';
import {PROJECTS,REGIONS,type RegionId} from '../brain/projects';
/** Drives the shared camera each frame; returns whether the brain is still in shot. */
export type GuestUpdate=(camera:PerspectiveCamera,time:number,journey:number)=>boolean;
interface BrainElement extends HTMLElement { autoSpin:boolean; renderingEnabled:boolean; drivenExternally:boolean; aimAtSelection:boolean; framing:{x:number;y:number;zoom:number}; preview:string|null; tick():void; clearSelection():void; journey:number; renderer:WebGLRenderer; host(object:Object3D,update:GuestUpdate):Promise<void> }
const HINT='Pick a region to see the work · Drag to rotate';
/** Reuses the original portfolio's interactive anatomy in the portal itself. */
export class BrainEntry {
  private brain:BrainElement;private work:WorkPanel;private events=new AbortController();
  constructor(private container:HTMLElement,private reduced:boolean){
    this.brain=document.createElement('brain-stage') as BrainElement;
    this.brain.renderingEnabled=false;this.brain.drivenExternally=true;this.brain.aimAtSelection=true;container.append(this.brain);this.brain.autoSpin=!reduced;
    this.work=new WorkPanel(container.parentElement!,()=>{this.brain.clearSelection();this.mark(null);this.frame();});
    this.brain.addEventListener('brain-select',event=>{
      const {id,label}=(event as CustomEvent<{id:RegionId|null;label:string|null}>).detail;
      document.querySelector('#brain-region')!.textContent=label?`${label}: ${REGIONS[id!].theme}`:HINT;
      if(id){this.work.openRegion(id);this.mark(id);}else this.work.close();
      this.frame();
    });
    this.buildList();
    const options={signal:this.events.signal};
    window.addEventListener('keydown',event=>{if(event.key==='Escape'&&!document.querySelector('dialog[open]'))this.work.close();},options);
    window.addEventListener('resize',()=>this.frame(),options);this.frame();
  }
  /** Say what each region holds, right on its button, and add the two standalone highlights. */
  private buildList():void{
    const list=this.brain.querySelector<HTMLElement>('.brain-controls')!;
    const intro=document.createElement('div');intro.className='brain-intro';intro.innerHTML='<h2>Inside my mind</h2><p>Explore a region to discover my work.</p>';list.prepend(intro);
    list.querySelectorAll<HTMLButtonElement>('[data-region]').forEach(button=>{
      const id=button.dataset.region as RegionId,theme=document.createElement('small');theme.textContent=REGIONS[id].theme;button.append(' ',theme);button.setAttribute('aria-pressed','false');
      for(const [type,value] of [['pointerenter',id],['pointerleave',null],['focus',id],['blur',null]] as const)button.addEventListener(type,()=>this.brain.preview=value);
    });
    const motion=list.querySelector('.motion')!;
    for(const project of PROJECTS.filter(item=>!item.region)){
      const button=document.createElement('button'),text=document.createElement('span'),note=document.createElement('small'),image=document.createElement('img');
      button.type='button';button.className='highlight';button.dataset.highlight=project.id;button.setAttribute('aria-pressed','false');
      image.src=project.logo!;image.alt='';note.textContent=project.facts[0][1];text.append(project.title,' ',note);button.append(image,text);
      button.addEventListener('click',event=>{
        event.stopPropagation();this.brain.clearSelection();this.work.openHighlight(project.id);this.mark(project.id);
        document.querySelector('#brain-region')!.textContent=project.title;this.frame();
      });
      motion.before(button);
    }
  }
  private mark(id:string|null):void{
    this.brain.querySelectorAll<HTMLButtonElement>('.brain-controls button:not(.motion)').forEach(button=>button.setAttribute('aria-pressed',String(id!==null&&(button.dataset.region===id||button.dataset.highlight===id))));
    if(!id)document.querySelector('#brain-region')!.textContent=HINT;
  }
  /** Keep the brain centred in whatever space the list and the panel leave. */
  private frame():void{
    const open=this.work.isOpen,w=innerWidth;
    if(w<=900){this.brain.framing=open?{x:0,y:-.25,zoom:.66}:{x:0,y:-.02,zoom:.94};return;}
    const left=Math.min(56,Math.max(20,w*.04))+236,right=open?Math.min(480,w*.42):0,free=w-left-right;
    // 2 x .99 world units wide at 3.9 away, through a 32 degree lens.
    const across=innerHeight*1.79*.5;
    this.brain.framing={x:(left+free/2)/w-.5,y:-.02,zoom:Math.min(.9,free*(open?.74:.86)/across)};
  }
  get renderer():WebGLRenderer{return this.brain.renderer;}
  host(object:Object3D,update:GuestUpdate):Promise<void>{return this.brain.host(object,update);}
  update(progress:number,journey=0):void{
    // Reduced motion swaps the flight for a dip to dark between the two framings.
    const dip=this.reduced?smooth(.06,.3,Math.abs(journey-.5)):1;
    this.container.style.opacity=String(smooth(.77,.97,progress)*dip);
    this.container.style.visibility=progress>.74?'visible':'hidden';
    this.container.inert=progress<.9||journey>.03;
    if(this.container.inert&&this.work.isOpen)this.work.close(false);
    this.brain.journey=this.reduced?(journey<.5?0:1):journey;
    this.brain.renderingEnabled=progress>.74;
    this.brain.tick();
  }
  dispose():void{this.events.abort();this.work.dispose();this.brain.remove();}
}
