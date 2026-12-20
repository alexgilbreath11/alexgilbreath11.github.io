import type {PerspectiveCamera} from 'three';
import type {EyeDynamics} from './EyeDynamics';
import type {OpticPathway} from './OpticPathway';

const SPINE='/spine/Spine.dc.html';
/**
 * Hovering the pupil shows the spine inside it; clicking flies the camera
 * through the pupil and on to the spine page.
 */
export class PupilPortal {
  private hit:((x:number,y:number)=>boolean)|null=null;private aimed=false;
  private pointer:{x:number;y:number}|null=null;private hovering=false;private diving=false;private emerging=false;private left=false;
  private peek=0;private dive=0;private veil:HTMLDivElement;
  constructor(private host:HTMLElement,private dynamics:EyeDynamics,private reduced:boolean){
    this.veil=document.createElement('div');
    Object.assign(this.veil.style,{position:'fixed',inset:'0',background:'#0b0e11',opacity:'0',pointerEvents:'none',zIndex:'60'});
    document.body.append(this.veil);
    // Coming back with the browser's back button restores a frozen page: reset it.
    window.addEventListener('pageshow',event=>{if(event.persisted)this.reset();});
  }
  get isHovering():boolean{return this.hovering;}
  point(x:number,y:number):void{this.pointer={x,y};}
  leave():void{this.pointer=null;}
  /** A finger has no hover, and the eye turns toward it, so remember what it came down on. It covers more than a cursor. */
  touch(x:number,y:number):boolean{
    this.aimed=this.hitNear(x,y);return this.aimed;
  }
  private hitNear(x:number,y:number):boolean{
    if(!this.hit)return false;if(this.hit(x,y))return true;
    for(const reach of [12,24])for(let i=0;i<8;i++)if(this.hit(x+Math.cos(i*Math.PI/4)*reach,y+Math.sin(i*Math.PI/4)*reach))return true;
    return false;
  }
  /** A click: only enters when it lands on the pupil. */
  click(finger=false):boolean{if(!(finger?this.aimed:this.hovering)||this.diving)return false;this.diving=true;return true;}
  /** The keyboard route in, from anywhere on the eye. */
  enter():void{this.diving=true;}
  /** Arriving back from the spine: start inside the pupil, behind the veil, and pull back out. */
  emerge():void{this.emerging=true;this.diving=false;this.dive=1;this.peek=1;this.veil.style.opacity='1';}
  /** Drop any dive or arrival in progress and lift the veil. */
  cancel():void{this.reset();}
  private reset():void{this.emerging=false;this.diving=false;this.left=false;this.dive=0;this.peek=0;this.veil.style.opacity='0';}
  frame(dt:number,pathway:OpticPathway,camera:PerspectiveCamera,enabled:boolean):{peek:number;dive:number}{
    const box=this.host.getBoundingClientRect();
    this.hit=enabled?(x,y)=>pathway.pupilAt((x-box.left)/box.width*2-1,1-(y-box.top)/box.height*2,camera):null;
    const over=enabled&&!this.diving&&this.pointer!==null&&this.hit!(this.pointer.x,this.pointer.y);
    if(over!==this.hovering){this.hovering=over;this.host.style.cursor=over?'pointer':'';this.host.dataset.pupilHover=String(over);}
    this.dynamics.fixate=over||this.diving||this.emerging; // hold still while being looked into
    const want=over||this.diving||this.emerging?1:0;
    this.peek+=(want-this.peek)*(1-Math.exp(-dt*(want?9:5)));
    if(this.emerging){
      this.dive=Math.max(0,this.dive-dt/(this.reduced?.6:1.8));
      // Reversed dive: the veil lifts first, then the camera eases back out of the pupil.
      this.veil.style.opacity=String(Math.min(1,Math.max(0,(this.dive-.62)/.3)));
      if(this.dive<=0)this.emerging=false;
    }
    if(this.diving){
      this.dive=Math.min(1,this.dive+dt/(this.reduced?.6:1.6));
      this.veil.style.opacity=String(Math.min(1,Math.max(0,(this.dive-.62)/.3)));
      if(this.dive>=1&&!this.left){
        this.left=true;try{sessionStorage.setItem('pf-arrive','eye');}catch{/* private mode */}
        location.assign(SPINE);
      }
    }
    const screen=pathway.pupilOnScreen(camera);
    this.host.dataset.pupilX=String(Math.round(box.left+(screen.x*.5+.5)*box.width));this.host.dataset.pupilY=String(Math.round(box.top+(.5-screen.y*.5)*box.height));
    return {peek:this.peek,dive:this.reduced?0:this.dive};
  }
  dispose():void{this.veil.remove();}
}
