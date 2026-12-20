import type Lenis from 'lenis';

/** One wheel flick, swipe or key press moves exactly one chapter, and the move plays out in full. */
export class ChapterSnap{
  private moving=false;
  private settling=false;
  private sum=0;
  private lastAt=0;
  private lastSize=0;
  private destination=0;
  private arrivesAt=0;
  private queued=false;
  private at=0;
  constructor(private lenis:Lenis,private stops:number[],private range:()=>{start:number,end:number},private reduced:boolean){}
  /** Lenis's virtualScroll hook: every wheel event comes through here instead of scrolling the page. */
  readonly gesture=(data:{deltaY:number,event:WheelEvent|TouchEvent}):false=>{
    const {deltaY,event}=data;
    if(event.type.startsWith('touch'))return false; // Swipe reads these; cancelling them here would swallow taps.
    if(event.ctrlKey)return false;
    // While a dialog is open the page stays put, and the dialog keeps its own scrolling.
    if(document.querySelector('dialog[open]')){if(event.cancelable&&!(event.target as Element).closest?.('dialog'))event.preventDefault();return false;}
    // The work panel scrolls itself; the page must not change chapter underneath it.
    const panel=(event.target as Element|null)?.closest?.('#work-panel');
    if(panel){const body=panel.querySelector('.work-body')!;if(event.cancelable&&body.scrollHeight<=body.clientHeight)event.preventDefault();return false;}
    const now=performance.now(),size=Math.abs(deltaY);
    if(event.cancelable)event.preventDefault();
    if(!deltaY)return false;
    const gap=now-this.lastAt;
    // A trackpad keeps sending shrinking deltas for a second after the fingers lift. Swallow that tail,
    // but a sharp jump in size is a fresh flick.
    const fresh=gap>200||(this.settling&&size>Math.max(12,this.lastSize*1.8));
    this.lastAt=now;this.lastSize=size;
    if(this.moving)return false;
    if(this.settling&&!fresh)return false;
    if(fresh)this.sum=0;
    this.settling=false;
    this.sum+=deltaY;
    if(Math.abs(this.sum)>=28)this.step(Math.sign(this.sum));
    return false;
  };
  readonly key=(event:KeyboardEvent):void=>{
    const target=event.target as HTMLElement|null;
    if(document.querySelector('dialog[open]')||event.defaultPrevented||event.altKey||event.metaKey||event.ctrlKey||target?.closest('input,textarea,select,[contenteditable],#work-panel'))return;
    const space=event.key===' '&&!target?.closest('button,a,summary');
    const down=event.key==='ArrowDown'||event.key==='PageDown'||(space&&!event.shiftKey);
    const up=event.key==='ArrowUp'||event.key==='PageUp'||(space&&event.shiftKey);
    if(!down&&!up)return;
    event.preventDefault();
    if(!event.repeat)this.step(down?1:-1);
  };
  /** A swipe during a move turns it around, or, as the move is ending, lines up the next chapter. */
  readonly swipe=(direction:number):void=>{
    if(this.moving&&direction===Math.sign(this.destination-this.position)){this.queued=performance.now()>this.arrivesAt-500;return;}
    this.step(direction);
  };
  /** Two fingers can still pan the page natively. Bring it back to the closest chapter when they lift. */
  settle():void{
    if(this.moving)return;
    const nearest=this.stops.reduce((best,stop)=>Math.abs(stop-this.position)<Math.abs(best-this.position)?stop:best);
    if(Math.abs(nearest-this.position)>.002)this.to(nearest,.6);
  }
  /** Call every frame, so a resize knows where the page was before its height changed. */
  track():void{this.at=this.position;}
  /** Turning an iPad changes the page's height. Stay on the same chapter instead of landing between two. */
  resized(refresh:()=>void):void{
    const {at,moving,destination}=this,before=this.range().end;refresh();
    if(Math.abs(this.range().end-before)<1)return;
    const {start,end}=this.range();this.lenis.resize();
    this.lenis.scrollTo(start+(end-start)*at,{immediate:true,force:true});this.moving=false;
    if(moving)this.to(destination);
  }
  /** Where the page is, as a fraction of the chapter range. */
  get position():number{const {start,end}=this.range();return (this.lenis.targetScroll-start)/Math.max(1,end-start);}
  step(direction:number):void{
    const at=this.position;
    const next=direction>0?this.stops.find(stop=>stop>at+.01):[...this.stops].reverse().find(stop=>stop<at-.01);
    if(next!==undefined)this.to(next);
  }
  /** Glide to a chapter. The time grows with the distance, so skipping a chapter does not rush it. */
  to(position:number,duration=Math.min(3.6,1.3+Math.abs(position-this.position)*2.2)):void{
    const {start,end}=this.range(),from=this.position;
    this.moving=true;this.sum=0;this.queued=false;this.destination=position;this.arrivesAt=performance.now()+duration*1000;
    this.lenis.scrollTo(start+(end-start)*position,{
      duration:this.reduced?0:duration,
      immediate:this.reduced,
      easing:t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2,
      lock:true,force:true,
      onComplete:()=>{const next=this.queued,forward=Math.sign(position-from);this.moving=false;this.settling=true;if(next)this.step(forward);},
    });
  }
}
