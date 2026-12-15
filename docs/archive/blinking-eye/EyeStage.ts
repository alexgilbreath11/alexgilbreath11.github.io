import * as THREE from 'three';
import {eyeVertex,eyeFragment} from './EyeShader';
import type {EyeFrame} from './EyeDynamics';
export interface EyeSettings { exposure:number; gazeStrength:number; detail:number; scale:number }
export class EyeStage {
  private renderer:THREE.WebGLRenderer;
  private scene=new THREE.Scene();private camera=new THREE.Camera();
  private material:THREE.ShaderMaterial;private mesh:THREE.Mesh;
  readonly settings:EyeSettings={exposure:.85,gazeStrength:1,detail:.6,scale:1};
  constructor(private canvas:HTMLCanvasElement,private open:THREE.Texture,private closed:THREE.Texture,private sclera:THREE.Texture){
    this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.renderer.setClearColor('#030303');
    this.material=new THREE.ShaderMaterial({vertexShader:eyeVertex,fragmentShader:eyeFragment,depthTest:false,depthWrite:false,uniforms:{uOpen:{value:open},uClosed:{value:closed},uSclera:{value:sclera},uViewport:{value:new THREE.Vector2()},uImageSize:{value:new THREE.Vector2()},uGaze:{value:new THREE.Vector2()},uBlink:{value:0},uPupil:{value:1},uTime:{value:0},uExposure:{value:this.settings.exposure},uGazeStrength:{value:this.settings.gazeStrength},uDetail:{value:this.settings.detail}}});
    this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.material);this.scene.add(this.mesh);this.resize();
  }
  static async create(canvas:HTMLCanvasElement):Promise<EyeStage>{
    const loader=new THREE.TextureLoader();
    const [open,closed,sclera]=await Promise.all([loader.loadAsync('/images/eye/brown-eye-open.png'),loader.loadAsync('/images/eye/brown-eye-closed.png'),loader.loadAsync('/images/eye/brown-eye-sclera.png')]);
    for(const texture of [open,closed,sclera]){texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;}
    return new EyeStage(canvas,open,closed,sclera);
  }
  resize():void{
    const width=innerWidth,height=innerHeight;
    this.renderer.setSize(width,height,false);this.material.uniforms.uViewport.value.set(width,height);
    const imageWidth=Math.min(1320,width*.98,height*1.75)*this.settings.scale;
    this.material.uniforms.uImageSize.value.set(imageWidth,imageWidth/1.5);
  }
  update(frame:EyeFrame,time:number):void{
    const u=this.material.uniforms;u.uGaze.value.set(frame.gazeX,frame.gazeY);u.uBlink.value=frame.blink;u.uPupil.value=frame.pupil;u.uTime.value=time;
    u.uExposure.value=this.settings.exposure;u.uGazeStrength.value=this.settings.gazeStrength;u.uDetail.value=this.settings.detail;
    this.renderer.render(this.scene,this.camera);
  }
  dispose():void{this.mesh.geometry.dispose();this.material.dispose();this.open.dispose();this.closed.dispose();this.sclera.dispose();this.renderer.dispose();}
}
