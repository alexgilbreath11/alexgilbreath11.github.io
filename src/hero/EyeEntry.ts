import {OpticPathway} from '../eye/OpticPathway';
import {EyeDynamics} from '../eye/EyeDynamics';
import type {BrainEntry} from './BrainEntry';
import {PupilPortal} from '../eye/PupilPortal';
import {EyeNotes} from '../eye/EyeNotes';

/** Grows the eye inside the brain's own scene, so scrolling travels between them. */
export class EyeEntry {
  private pathway:OpticPathway|null=null;private dynamics:EyeDynamics;
  private loading=false;private disposed=false;private active=false;
  private events=new AbortController();private time=0;private portal:PupilPortal;private notes:EyeNotes;
  constructor(private container:HTMLElement,private brain:BrainEntry,reduced:boolean){
    this.dynamics=new EyeDynamics(reduced);
    const options={signal:this.events.signal};
    this.portal=new PupilPortal(container,this.dynamics,reduced);
    this.notes=new EyeNotes(container,id=>this.brain.showHighlight(id));
    let finger=false;
    const look=(event:PointerEvent):void=>{if(!event.isPrimary)return;this.portal.point(event.clientX,event.clientY);if(this.active)this.dynamics.lookAt(event.clientX/innerWidth*2-1,1-event.clientY/innerHeight*2);};
    window.addEventListener('pointermove',look,options);
    container.addEventListener('pointerdown',event=>{
      finger=event.pointerType!=='mouse';
      const onPupil=finger&&event.isPrimary?this.portal.touch(event.clientX,event.clientY):this.portal.isHovering;
      look(event);if(!onPupil)this.dynamics.startle();
    },options);
    container.addEventListener('click',()=>{this.portal.click(finger);this.brain.closePanel();},options);
    container.addEventListener('keydown',event=>{if(event.key==='Enter'){this.brain.closePanel();this.portal.enter();}},options);
    document.documentElement.addEventListener('pointerleave',()=>{this.dynamics.release();this.portal.leave();},options);
  }
  /** Back from the spine: fly out of the pupil. */
  emerge():void{this.portal.emerge();void this.load();}
  /** Call ahead of time: painting the anatomy is the slow part. */
  async load():Promise<void>{
    if(this.loading)return;this.loading=true;
    try{
      const pathway=await OpticPathway.create(this.brain.renderer);
      if(this.disposed){pathway.dispose();return;}
      await this.brain.host(pathway.object,(camera,_time,journey)=>{
        const {peek,dive}=this.portal.frame(this.step,pathway,camera,this.active);
        this.notes.show(this.active&&dive<.02);
        const gaze=this.dynamics.update(this.step,this.time);this.step=0;
        pathway.update({progress:journey,gaze,time:this.time,camera,peek,dive});
        this.container.dataset.gazeX=gaze.gazeX.toFixed(3);this.container.dataset.gazeY=gaze.gazeY.toFixed(3);
        return OpticPathway.brainVisible(journey);
      });
      this.pathway=pathway;this.container.dataset.ready='true';
    }catch(error){this.container.dataset.ready='failed';this.portal.cancel();console.error('Eye chapter could not load',error);}
  }
  private step=0;
  /** `journey` runs 0 (brain) to 1 (eye) and is reversible. */
  update(journey:number,dt:number):void{
    if(journey>0)void this.load();
    this.time+=dt;this.step=Math.min(.1,this.step+dt);
    this.active=journey>=.9;if(!this.active)this.notes.show(false);this.container.inert=!this.active;
    this.container.style.visibility=this.active?'visible':'hidden';
  }
  dispose():void{this.disposed=true;this.events.abort();this.portal.dispose();this.notes.dispose();this.pathway?.dispose();}
}
