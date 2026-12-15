import * as THREE from 'three';
import {OpticPathway} from './OpticPathway';
import type {EyeFrame} from './EyeDynamics';

/** The eyeball alone on its own canvas, framed exactly as the scroll sequence ends. */
export class EyeStage {
  private scene=new THREE.Scene();private camera=new THREE.PerspectiveCamera(32,1,.1,40);
  private constructor(private renderer:THREE.WebGLRenderer,private pathway:OpticPathway){this.scene.add(pathway.object);this.resize();}
  static async create(canvas:HTMLCanvasElement):Promise<EyeStage>{
    const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.toneMapping=THREE.ACESFilmicToneMapping;
    return new EyeStage(renderer,await OpticPathway.create(renderer));
  }
  resize():void{this.renderer.setSize(innerWidth,innerHeight,false);this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix();}
  get view():THREE.PerspectiveCamera{return this.camera;}
  get anatomy():OpticPathway{return this.pathway;}
  update(gaze:EyeFrame,time:number,progress=1,peek=0,dive=0):void{this.pathway.update({progress,gaze,time,camera:this.camera,peek,dive});this.renderer.render(this.scene,this.camera);}
  dispose():void{this.pathway.dispose();this.renderer.dispose();}
}
