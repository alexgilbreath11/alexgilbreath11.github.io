import '../../brain/brain-stage.js';
import { smooth } from './ZoomPortal';
interface BrainElement extends HTMLElement { autoSpin:boolean; renderingEnabled:boolean }
/** Reuses the original portfolio's interactive anatomy in the portal itself. */
export class BrainEntry {
  private brain:BrainElement;
  constructor(private container:HTMLElement,reduced:boolean){
    this.brain=document.createElement('brain-stage') as BrainElement;
    this.brain.renderingEnabled=false;container.append(this.brain);this.brain.autoSpin=!reduced;
    this.brain.addEventListener('brain-select',event=>{
      const detail=(event as CustomEvent<{label:string|null}>).detail;
      document.querySelector('#brain-region')!.textContent=detail.label??'Move to reveal neurons · Drag to rotate';
    });
  }
  update(progress:number,sequenceProgress=0):void{
    const reveal=smooth(.77,.97,progress)*(1-smooth(.69,.84,sequenceProgress));
    this.container.style.opacity=String(reveal);
    this.container.style.visibility=progress>.74&&sequenceProgress<.84?'visible':'hidden';
    this.container.inert=progress<.9||sequenceProgress>.76;
    this.brain.renderingEnabled=progress>.74&&sequenceProgress<.84;
  }
  dispose():void{this.brain.remove();}
}
