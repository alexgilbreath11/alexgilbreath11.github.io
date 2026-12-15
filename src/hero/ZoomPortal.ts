export const clamp01=(v:number):number=>Math.max(0,Math.min(1,v));
export const smooth=(a:number,b:number,p:number):number=>{const t=clamp01((p-a)/(b-a));return t*t*(3-2*t);};
type ProgressListener=(progress:number)=>void;
const phaseTwoListeners=new Set<ProgressListener>();
/** Subscribe before or after bootstrap. Progress is reversible, including reset to zero. */
export function onPhaseTwoProgress(callback:ProgressListener):()=>void {phaseTwoListeners.add(callback);return ()=>phaseTwoListeners.delete(callback);}
export class ZoomPortal {
  constructor(private onPortalEnter:ProgressListener=()=>{}){}
  update(progress:number):{zoom:number;warp:number;dissolve:number;jolt:number;phaseTwo:number;travel:number}{
    const travel=smooth(.25,.85,progress), phaseTwo=clamp01((progress-.85)/.15);
    this.onPortalEnter(travel);phaseTwoListeners.forEach(listener=>listener(phaseTwo));
    return {travel,zoom:Math.exp(travel*3.2),warp:travel*.8,dissolve:smooth(.78,.96,progress),jolt:Math.sin(smooth(.1,.25,progress)*Math.PI)*.013,phaseTwo};
  }
}
