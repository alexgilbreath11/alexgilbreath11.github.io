import {EyeStage} from '../eye/EyeStage';
import {EyeDynamics} from '../eye/EyeDynamics';
import {smooth} from './ZoomPortal';

/** Shares the separate eye's renderer, but loads and animates only near its chapter. */
export class EyeEntry {
  private stage:EyeStage|null=null;
  private dynamics:EyeDynamics;
  private loading=false;private disposed=false;private active=false;
  private events=new AbortController();private time=0;
  constructor(private container:HTMLElement,reduced:boolean){
    this.dynamics=new EyeDynamics(reduced);
    const options={signal:this.events.signal};
    container.addEventListener('pointermove',event=>this.dynamics.lookAt(event.clientX/innerWidth*2-1,1-event.clientY/innerHeight*2),options);
    container.addEventListener('pointerleave',()=>this.dynamics.center(),options);
    container.addEventListener('click',()=>this.dynamics.blink(),options);
    window.addEventListener('keydown',event=>{
      if(this.active&&(event.code==='Space'||event.key.toLowerCase()==='b')&&event.target===this.container){event.preventDefault();this.dynamics.blink();}
    },options);
    window.addEventListener('resize',()=>this.stage?.resize(),options);
  }
  private async load():Promise<void>{
    this.loading=true;
    try{
      const stage=await EyeStage.create(this.container.querySelector('canvas')!);
      if(this.disposed){stage.dispose();return;}
      this.stage=stage;this.container.dataset.ready='true';
    }catch(error){this.container.dataset.ready='failed';console.error('Eye chapter could not load',error);}
  }
  update(progress:number,dt:number,mouse:{x:number;y:number}):void{
    if(progress>.42&&!this.loading)void this.load();
    const opacity=smooth(.7,.85,progress);
    this.container.style.opacity=String(opacity);this.container.style.visibility=opacity>0?'visible':'hidden';
    this.active=progress>=.82;this.container.inert=!this.active;
    if(!this.stage||opacity===0)return;
    this.time+=dt;this.dynamics.lookAt(mouse.x,mouse.y);
    const frame=this.dynamics.update(dt,this.time);this.stage.update(frame,this.time);
    this.container.dataset.gazeX=frame.gazeX.toFixed(3);this.container.dataset.blink=frame.blink.toFixed(3);
  }
  dispose():void{this.disposed=true;this.events.abort();this.stage?.dispose();}
}
