interface Sample{time:number;x:number;y:number}
export const touchScreen=matchMedia('(pointer:coarse)').matches;

/**
 * Tells a swipe from a finger that is only being followed. A swipe is quick, straight and mostly vertical;
 * anything slower, curved or sideways belongs to the face, the eye or the brain under the finger.
 * It only listens: CSS `touch-action` keeps the browser from scrolling, so taps are never cancelled.
 */
export class Swipe{
  private start:Sample|null=null;private recent:Sample[]=[];private path=0;private following=false;
  /** `onSwipe` gets 1 for a swipe up, which goes deeper, and -1 for a swipe down, which goes back. */
  constructor(private onSwipe:(direction:number)=>void,signal:AbortSignal){
    const options={passive:true,signal};
    window.addEventListener('touchstart',this.begin,options);
    window.addEventListener('touchmove',this.move,options);
    window.addEventListener('touchend',this.end,options);
    window.addEventListener('touchcancel',()=>this.start=null,options);
  }
  private sample(event:TouchEvent):Sample{const touch=event.changedTouches[0];return {time:event.timeStamp,x:touch.clientX,y:touch.clientY};}
  private begin=(event:TouchEvent):void=>{
    this.start=null;
    if(event.touches.length>1||(window.visualViewport?.scale??1)>1.02)return; // Pinching, or looking around while zoomed in.
    const target=event.target as Element;
    if(document.querySelector('dialog[open]')||target.closest('.key-guide,#work-panel,input,#debug'))return;
    this.start=this.sample(event);this.recent=[this.start];this.path=0;this.following=false;
  };
  private move=(event:TouchEvent):void=>{
    if(!this.start)return;
    if(event.touches.length>1){this.start=null;return;}
    const now=this.sample(event),last=this.recent[this.recent.length-1];
    this.path+=Math.hypot(now.x-last.x,now.y-last.y);this.recent.push(now);
    while(this.recent.length>2&&now.time-this.recent[0].time>100)this.recent.shift();
    const across=Math.abs(now.x-this.start.x),along=Math.abs(now.y-this.start.y);
    if(now.time-this.start.time>350||(across>16&&across>along))this.following=true;
    if(!this.following&&along>=48&&this.straight(now,1.5,.8)&&this.speed()>=.35)this.commit(now);
  };
  private end=(event:TouchEvent):void=>{
    if(!this.start)return;
    const now=this.sample(event),along=Math.abs(now.y-this.start.y),took=now.time-this.start.time;
    const flick=!this.following&&along>=24&&this.straight(now,1.5,.8)&&this.speed()>=.4&&now.time-this.recent[this.recent.length-1].time<80;
    // A long, slow, dead straight pull up or down the screen can only mean one thing.
    const pull=along>=innerHeight*.25&&took<1500&&this.straight(now,2.5,.92);
    if(flick||pull)this.commit(now);else this.start=null;
  };
  private straight(now:Sample,ratio:number,directness:number):boolean{
    const across=Math.abs(now.x-this.start!.x),along=Math.abs(now.y-this.start!.y);
    return along>across*ratio&&along>=this.path*directness;
  }
  /** Vertical pixels per millisecond over the last tenth of a second. */
  private speed():number{const first=this.recent[0],last=this.recent[this.recent.length-1];return Math.abs(last.y-first.y)/Math.max(1,last.time-first.time);}
  private commit(now:Sample):void{const direction=Math.sign(this.start!.y-now.y);this.start=null;this.onSwipe(direction);}
}
