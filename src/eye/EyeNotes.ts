import './notes.css';
import {BESIDE_EYE} from '../brain/projects';

/** One box above the eye, then a mirrored pair on each side: across (-1 left, 1 right) and down (-1 upper, 1 lower). */
const PLACES=[[0,-1],[1,-1],[-1,-1],[1,1],[-1,1]] as const;

/** Awards, certificates and roles, floating in labelled boxes around the eye. */
export class EyeNotes{
  private prompt=document.createElement('p');
  private list=document.createElement('ul');private shown=false;
  constructor(eye:HTMLElement,open:(id:string)=>void){
    this.list.id='eye-notes';this.list.setAttribute('aria-label','Awards, certificates and roles');this.list.inert=true;
    BESIDE_EYE.forEach((project,index)=>{
      const item=document.createElement('li'),button=document.createElement('button'),box=document.createElement('span'),logo=document.createElement('img'),title=document.createElement('strong'),note=document.createElement('small');
      const [x,y]=PLACES[index%PLACES.length];item.style.setProperty('--x',String(x));item.style.setProperty('--y',String(y));item.style.setProperty('--wait',`${index*-3.1}s`);
      box.className=project.logoFills?'note-box fills':'note-box';
      if(project.logo){logo.src=project.logo;logo.alt='';box.append(logo);}
      else{const name=document.createElement('span');name.className='note-wordmark';name.textContent=project.title;box.append(name);}
      [title.textContent,note.textContent]=project.badge??[project.title,project.kicker];
      note.textContent=note.textContent!.replace(' ·','\u00a0·'); // a wrapped line never starts with the dot
      button.type='button';button.dataset.highlight=project.id;button.append(box,title,' ',note);button.addEventListener('click',()=>open(project.id));
      item.append(button);this.list.append(item);
    });
    this.prompt.id='eye-prompt';
    this.prompt.textContent='Tap the pupil to go deeper and explore my projects.';
    eye.after(this.list,this.prompt);
  }
  show(visible:boolean):void{if(visible===this.shown)return;this.shown=visible;this.list.inert=!visible;this.list.classList.toggle('shown',visible);}
  dispose():void{this.list.remove();this.prompt.remove();}
}
