export interface EyeFrame { gazeX:number; gazeY:number; blink:number; pupil:number }
const ease=(x:number):number=>x*x*(3-2*x);
/** Independent gaze and asymmetric lid timing; every clock is elapsed-time based. */
export class EyeDynamics {
  private target={x:0,y:0};private gaze={x:0,y:0};
  private blinkStart=-100;private nextBlink=4.6;private hold=false;
  private pupil=1;private lastPointer=-100;private elapsed=0;
  tracking=true;autoBlink=true;
  constructor(private reduced:boolean){}
  lookAt(x:number,y:number):void{this.target.x=Math.max(-1,Math.min(1,x));this.target.y=Math.max(-1,Math.min(1,y));this.lastPointer=this.elapsed;}
  center():void{this.target={x:0,y:0};}
  blink():void{if(this.elapsed-this.blinkStart>.48){this.blinkStart=this.elapsed;this.nextBlink=this.elapsed+4.1+Math.random()*2.8;}}
  holdClosed(value:boolean):void{this.hold=value;if(!value)this.blinkStart=this.elapsed-.2;}
  update(dt:number,time:number):EyeFrame{
    this.elapsed=time;
    if(this.autoBlink&&!this.reduced&&time>=this.nextBlink)this.blink();
    const damping=1-Math.exp(-dt*13);
    const idle=time-this.lastPointer>2;
    const micro=this.reduced?0:.006;
    const tx=(this.tracking?this.target.x:0)+(idle?Math.sin(time*1.19)*micro:0);
    const ty=(this.tracking?this.target.y:0)+(idle?Math.sin(time*.87)*micro*.5:0);
    this.gaze.x+=(tx-this.gaze.x)*damping;this.gaze.y+=(ty-this.gaze.y)*damping;
    const age=time-this.blinkStart;
    let blink=age<.105?ease(Math.max(0,age/.105)):age<.15?1:age<.38?1-ease((age-.15)/.23):0;
    if(this.hold)blink=1;
    const pupilTarget=1.03-(Math.hypot(this.gaze.x,this.gaze.y)*.055)+(this.reduced?0:Math.sin(time*.73)*.025);
    this.pupil+=(pupilTarget-this.pupil)*(1-Math.exp(-dt*2));
    return {gazeX:this.gaze.x,gazeY:this.gaze.y,blink,pupil:this.pupil};
  }
}
