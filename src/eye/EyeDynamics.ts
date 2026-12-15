export interface EyeFrame { gazeX:number; gazeY:number; pupil:number }
const limit=(value:number,range=1):number=>Math.max(-range,Math.min(range,value));

/** Follows the visitor, then gets curious: when the pointer rests, the eye looks around on its own. */
export class EyeDynamics {
  private target={x:0,y:0};private gaze={x:0,y:0};
  private pupil=1;private reflex=0;private elapsed=0;
  private lastPointer=-100;private nextGlance=0;private glances=0;
  private roll:{start:number;direction:number;phase:number}|null=null;
  wander=true;
  /** Hold the current gaze (e.g. while someone looks into the pupil). */
  fixate=false;
  constructor(private reduced:boolean){}
  lookAt(x:number,y:number):void{if(this.fixate)return;this.target={x:limit(x),y:limit(y)};this.lastPointer=this.elapsed;this.nextGlance=0;this.roll=null;}
  /** Release the gaze without snapping it home. */
  release():void{this.lastPointer=Math.min(this.lastPointer,this.elapsed-.9);}
  center():void{this.target={x:0,y:0};this.roll=null;}
  /** Pupils tighten for a moment, as if a light came on. */
  startle():void{this.reflex=1;}
  private glance(time:number):void{
    this.glances++;
    if(this.glances%5===0){ // A slow, full sweep of the orbit.
      this.roll={start:time,direction:Math.random()<.5?-1:1,phase:Math.atan2(this.gaze.y,this.gaze.x)};this.nextGlance=time+2.7;return;
    }
    let x=0,y=0;
    for(let tries=0;tries<8;tries++){
      const angle=Math.random()*Math.PI*2,reach=.45+Math.random()*.55;x=Math.cos(angle)*reach;y=Math.sin(angle)*reach*.85;
      if(Math.hypot(x-this.gaze.x,y-this.gaze.y)>.55)break;
    }
    if(this.glances%4===0){x=0;y=0;} // Keep coming back to the visitor.
    this.target={x,y};this.nextGlance=time+.55+Math.random()*1.15;
  }
  update(dt:number,time:number):EyeFrame{
    this.elapsed=time;
    const idle=this.wander&&!this.reduced&&!this.fixate&&time-this.lastPointer>4;
    if(idle&&time>=this.nextGlance){this.roll=null;this.glance(time);}
    if(idle&&this.roll){
      const t=limit((time-this.roll.start)/2.5),angle=this.roll.phase+this.roll.direction*t*Math.PI*2;
      this.target={x:Math.cos(angle)*.95,y:Math.sin(angle)*.8};
    }
    const damping=1-Math.exp(-dt*(idle&&!this.roll?19:this.fixate?0:14));
    const jitter=this.reduced?0:.006;
    this.gaze.x+=(this.target.x+Math.sin(time*7.3)*jitter-this.gaze.x)*damping;
    this.gaze.y+=(this.target.y+Math.sin(time*5.9)*jitter-this.gaze.y)*damping;
    this.reflex*=Math.exp(-dt*1.6);
    const pupilTarget=1.04-this.reflex*.36+(this.reduced?0:Math.sin(time*.73)*.05+Math.sin(time*1.9)*.02);
    this.pupil+=(pupilTarget-this.pupil)*(1-Math.exp(-dt*(this.reflex>.3?9:2.2)));
    return {gazeX:this.gaze.x,gazeY:this.gaze.y,pupil:this.pupil};
  }
}
