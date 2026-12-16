import {guideIcon,BLEED,Console3D,SCREEN as PANEL} from './Console3D';

// What each key does, in the order Console3D lays them out.
type Key=[title:string,description:string,action?:string];
const home=['Alex Gilbreath','AI student at UC San Diego'];
const bio="I'm Alex, a second-year AI major at UC San Diego. I've built a GPT model from scratch, a fact-checking Chrome extension that won 2nd place in its track at SanD Hacks, and a wearable that helps with posture. Now I'm building a pricing app for my thrift business, Tritons Thrift.";
const keys:Key[]=[
  ['Résumé','Read my résumé in a new tab.','/resume.html'],
  ['About Me',bio],
  ['Instagram','See my profile, @alexgilbreath11.','https://www.instagram.com/alexgilbreath11/'],
  ['Email Alex','Compose an email to alex.gilbreath@gmail.com.','mailto:alex.gilbreath@gmail.com'],
  ['LinkedIn','Visit Alexander Gilbreath on LinkedIn.','https://www.linkedin.com/in/alexander-gilbreath-250669352/'],
  ['The brain','Enter the brain chapter.','#enter'],
  ['The eye','Explore the eye chapter.','#continue-eye'],
  ['The spine','Explore the spine chapter.','#eye-chapter-controls a'],
  ['GitHub','Browse my code and repositories.','https://github.com/alexgilbreath11'],
  ['Demo','Preview the portfolio chapters.','#demo']
];

/** A key's message gives way to the name after this long, or when its key is pressed again. */
const MESSAGE_SECONDS=15;
const SCREEN={width:1600,height:Math.round(1600*PANEL.h/PANEL.w)};
const mono='Menlo,Consolas,"DejaVu Sans Mono",monospace';

/** The console above the portrait: real buttons laid over the 3D keys, and the text on its screen. */
export class ParticleTitle {
  private screen=document.createElement('canvas');
  private console:Console3D;
  private buttons:HTMLButtonElement[]=[];
  private start?:number;
  private shown=home;
  private drawn='';
  constructor(private root:HTMLElement){
    const guide=root.parentElement?.querySelector<HTMLElement>('.key-guide');
    this.screen.width=SCREEN.width;this.screen.height=SCREEN.height;
    this.console=new Console3D(root.querySelector('canvas')!,this.screen);
    keys.forEach(([title,description,action],index)=>{
      const button=document.createElement('button');
      button.type='button';button.title=title;
      button.setAttribute('aria-label',title+' — '+description.replace('\n','. '));
      if(action==='#demo'){
        button.setAttribute('aria-haspopup','dialog');
        button.setAttribute('aria-controls','demo');
      }
      button.onpointerenter=event=>{if(event.pointerType==='mouse')this.console.hover(index,true);};
      button.onpointerleave=button.onpointercancel=()=>this.console.hover(index,false);
      button.onpointerdown=()=>this.console.press(index,true);
      button.onpointerup=()=>this.console.press(index,false);
      button.onclick=()=>{
        this.console.tap(index);
        if(action?.startsWith('mailto:'))window.location.href=action;
        else if(action?.startsWith('https:')||action==='/resume.html')window.open(action,'_blank','noopener');
        else if(action==='#demo')document.querySelector<HTMLDialogElement>(action)?.showModal();
        else if(action)document.querySelector<HTMLElement>(action)?.click();
        else this.show(this.shown[0]===title?home:[title,description]);
      };
      const label=guide?.querySelectorAll('dt')[index];
      if(label){
        const shortcut=document.createElement('button');
        shortcut.type='button';
        shortcut.setAttribute('aria-label',title);
        shortcut.append(guideIcon(index));
        shortcut.onclick=()=>button.click();
        label.prepend(shortcut);
      }
      this.buttons.push(button);root.append(button);
    });
    this.resize();
  }
  resize(){
    const {clientWidth:w,clientHeight:h}=this.root,span=1+BLEED*2;
    this.console.resize(w*span,h*span);
    this.buttons.forEach((button,index)=>{
      const at=this.console.bounds(index),percent=(value:number)=>(value*100).toFixed(2)+'%';
      Object.assign(button.style,{left:percent(at.left*span-BLEED),top:percent(at.top*span-BLEED),width:percent(at.width*span),height:percent(at.height*span)});
    });
  }
  update(dt:number,time:number,progress:number,pointer:{x:number;y:number},reduced:boolean){
    if(progress>.23)return; // Faded out: leave the graphics card to the brain.
    if(this.start!==undefined&&this.shown!==home&&time-this.start>MESSAGE_SECONDS)this.show(home);
    this.start??=time+(this.drawn?0:.45);
    const [title,subtitle]=this.shown,still=reduced||progress>.01,long=subtitle===bio,typed=long?bio:title;
    const count=still?typed.length:Math.max(0,Math.min(typed.length,Math.floor((time-this.start)*(long?90:30))));
    const blink=still||count<typed.length||(time-this.start)%1.1<.62;
    const next=title+count+blink;
    if(next!==this.drawn){this.drawn=next;if(long)this.drawBio(count,blink);else this.draw(title.slice(0,count),subtitle,blink);this.console.refreshScreen();}
    this.root.dataset.phase=count===typed.length?'complete':'revealing';
    const inside=pointer.x>-1000;
    this.console.update(dt,time,{x:inside?pointer.x/innerWidth*2-1:0,y:inside?1-pointer.y/innerHeight*2:0},reduced);
  }
  /** Types a message onto the screen from its first letter. */
  private show(message:string[]){this.shown=message;this.start=undefined;}
  /** The unlit panel, with its warm glow. */
  private clear():CanvasRenderingContext2D{
    const g=this.screen.getContext('2d')!,{width,height}=SCREEN;
    g.shadowBlur=0;g.globalCompositeOperation='source-over';
    const glow=g.createRadialGradient(width*.36,height*.5,0,width*.36,height*.5,width*.62);
    glow.addColorStop(0,'#1a120a');glow.addColorStop(1,'#060404');g.fillStyle=glow;g.fillRect(0,0,width,height);
    g.textBaseline='alphabetic';g.textAlign='left';return g;
  }
  /** The panel's own pixel rows, over whatever it shows. */
  private rows(g:CanvasRenderingContext2D){g.shadowBlur=0;g.fillStyle='#00000038';for(let y=0;y<SCREEN.height;y+=5)g.fillRect(0,y,SCREEN.width,2);}
  /** The first `count` letters of the bio, set as large as the whole of it can be. */
  private drawBio(count:number,cursor:boolean){
    const g=this.clear(),{width,height}=SCREEN,left=72,top=40,leading=1.24;
    let size=72,lines:string[]=[];
    do{
      size-=1;g.font=`bold ${size}px ${mono}`;lines=[''];
      for(const word of bio.split(' ')){const line=lines[lines.length-1],next=line?line+' '+word:word;if(g.measureText(next).width<=width-left*2)lines[lines.length-1]=next;else lines.push(word);}
    }while(size>24&&lines.length*size*leading>height-top*2);
    g.fillStyle='#ffe6c0';g.shadowColor='#ff9d3f';g.shadowBlur=10;
    const first=(height-lines.length*size*leading)/2+size*.98;let rest=count;
    lines.forEach((line,index)=>{
      if(rest<0)return;
      const part=line.slice(0,rest),y=first+index*size*leading;g.fillText(part,left,y);
      if(cursor&&(rest<=line.length||index===lines.length-1))g.fillRect(left+6+g.measureText(part).width,y-size*.8,5,size);
      rest-=line.length+1;
    });
    this.rows(g);
  }
  private draw(line:string,subtitle:string,cursor:boolean){
    const g=this.clear(),{width}=SCREEN,left=92;
    g.fillStyle='#ffc071';g.shadowColor='#ff9a3c';g.shadowBlur=12;g.font='bold 36px '+mono;
    g.fillText('AG  /  PORTFOLIO',left,94);g.textAlign='right';g.fillText('ONLINE',width-left,94);
    const dot=width-left-g.measureText('ONLINE').width-32;
    g.fillStyle='#9dffa0';g.shadowColor='#4dff66';g.shadowBlur=24;g.beginPath();g.arc(dot,82,9,0,Math.PI*2);g.fill();
    g.textAlign='left';g.fillStyle='#ffdca6';g.shadowColor='#ff9d3f';g.shadowBlur=30;g.font='bold 136px '+mono;
    g.fillText(line,left-6,286);if(cursor)g.fillRect(left+6+g.measureText(line).width,184,10,118);
    g.shadowBlur=8;g.shadowColor='#e8b98a';g.fillStyle='#f3e6d6';
    const lines=subtitle.split('\n');
    g.font=(lines.length===1?'58px ':'46px ')+mono;
    lines.forEach((text,index)=>g.fillText(text,left,lines.length===1?408:380+index*62,width-left*2));
    this.rows(g);
  }
  dispose(){this.console.dispose();this.buttons.forEach(button=>button.remove());}
}
