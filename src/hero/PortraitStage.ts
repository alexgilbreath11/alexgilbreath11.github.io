import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {portraitVertex,portraitFragment,backlightVertex,backlightFragment,atmosphereShader} from './PortraitShader';
import {available,FACES,type PortraitAssets} from './FallbackAssets';
import type {Expression,Look} from './ExpressionController';
import type {ZoomPortal} from './ZoomPortal';
export interface Calibration {parallaxStrength:number;rimLightIntensity:number;breathingAmplitude:number;zoomFocalPoint:{x:number;y:number}}
export class PortraitStage {
  private renderer:THREE.WebGLRenderer;
  private scene=new THREE.Scene();private camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,100);
  private composer:EffectComposer;private grain:ShaderPass;private material:THREE.ShaderMaterial;
  private mesh:THREE.Mesh<THREE.PlaneGeometry,THREE.ShaderMaterial>;private dust:THREE.Points;
  private backlight:THREE.Mesh<THREE.PlaneGeometry,THREE.ShaderMaterial>;
  private portraitHeight=1;private silhouetteTop=1;
  private current:Expression='idle';private target:Expression='idle';private blend=1;
  constructor(private container:HTMLElement,private assets:PortraitAssets,readonly calibration:Calibration){
    const source=assets.expressions.idle.image as HTMLImageElement|HTMLCanvasElement;
    const warm=new THREE.Color('#ffa45c'),cool=new THREE.Color('#7357ff');
    const probe=document.createElement('canvas');probe.width=96;probe.height=128;
    const context=probe.getContext('2d')!;if(source.width)context.drawImage(source,0,0,96,128);
    const alpha=context.getImageData(0,0,96,128).data;
    for(let y=0;y<128;y++){let visible=false;for(let x=0;x<96;x++)if(alpha[(y*96+x)*4+3]>90){visible=true;break;}if(visible){this.silhouetteTop=1-y/128;break;}}
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.renderer.setClearColor(0x000000);container.append(this.renderer.domElement);this.camera.position.z=5;
    this.material=new THREE.ShaderMaterial({vertexShader:portraitVertex,fragmentShader:portraitFragment,transparent:true,premultipliedAlpha:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,depthWrite:false,uniforms:{uTextureCurrent:{value:assets.expressions.idle},uTextureNext:{value:assets.expressions.idle},uFaceCurrent:{value:new THREE.Vector3(...FACES.idle)},uFaceNext:{value:new THREE.Vector3(...FACES.idle)},uWarm:{value:warm},uCool:{value:cool},uMouse:{value:new THREE.Vector2()},uTime:{value:0},uBlend:{value:1},uRimLightIntensity:{value:calibration.rimLightIntensity},uBreathingAmplitude:{value:calibration.breathingAmplitude},uZoomFocalPoint:{value:new THREE.Vector2(.5,.62)},uWarp:{value:0},uDissolve:{value:0}}});
    this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1,1,8),this.material);this.mesh.renderOrder=2;this.scene.add(this.mesh);
    this.backlight=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({vertexShader:backlightVertex,fragmentShader:backlightFragment,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,uniforms:{uMouse:{value:new THREE.Vector2()},uWarm:{value:warm},uCool:{value:cool},uTime:{value:0},uStrength:{value:0},uAspect:{value:1}}}));this.backlight.position.z=-2;this.scene.add(this.backlight);
    // Hand each photo to the graphics card as it arrives, so the first glance in a new direction never stutters.
    assets.onPhoto=texture=>this.renderer.initTexture(texture);
    const positions=new Float32Array(160*3);for(let i=0;i<positions.length;i++)positions[i]=(Math.random()-.5)*(i%3===2?2:5);
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));this.dust=new THREE.Points(geometry,new THREE.PointsMaterial({color:'#bda98e',size:.006,transparent:true,opacity:.22,depthWrite:false}));this.dust.position.z=-1;this.scene.add(this.dust);
    this.composer=new EffectComposer(this.renderer);this.composer.addPass(new RenderPass(this.scene,this.camera));this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(1,1),.12,.4,.75));this.grain=new ShaderPass(atmosphereShader);this.composer.addPass(this.grain);this.composer.addPass(new OutputPass());this.resize();
  }
  resize():void{
    const {width,height}=this.container.getBoundingClientRect(),aspect=width/height;
    this.camera.left=-aspect;this.camera.right=aspect;this.camera.updateProjectionMatrix();this.renderer.setSize(width,height);this.composer.setSize(width,height);
    const image=this.assets.expressions.idle.image as {width:number;height:number};const ratio=image.width/image.height||1;
    const titleBottom=document.querySelector('.intro')!.getBoundingClientRect().bottom;
    const available=2*(1-(titleBottom+20)/height);
    const h=Math.min(1.85,aspect*2.65/ratio,available/this.silhouetteTop);
    this.portraitHeight=h;this.mesh.scale.set(h*ratio,h,1);this.mesh.position.y=-1+h/2;
    // The glow is sized by the figure and centred behind the head.
    this.backlight.scale.set(h*3.4,h*2.6,1);this.backlight.position.y=-1+h*.62;this.backlight.material.uniforms.uAspect.value=3.4/2.6;
  }
  /** Where the pointer is, measured from the face rather than from the middle of the window. */
  look(clientX:number,clientY:number):Look{
    const {left,top,width,height}=this.container.getBoundingClientRect(),unit=height/2,[faceX,faceY]=FACES.idle;
    const px=(x:number):number=>width/2+((x-.5)*this.mesh.scale.x+(.5-faceX)*this.mesh.scale.x)*unit,py=(y:number):number=>height-y*this.portraitHeight*unit;
    const x=clientX-left,y=clientY-top,dx=x-px(faceX),dy=py(faceY)-y;
    // The head, from the top of the hair to just under the chin.
    const reach=Math.hypot((x-px(.52))/(.25*this.mesh.scale.x*unit),(y-py(.66))/(.32*this.portraitHeight*unit));
    // Wide windows would otherwise call almost everything below the face "down", so sideways is full well before the edge.
    const nose=Math.hypot((x-px(.507))/(.08*this.mesh.scale.x*unit),(y-py(.498))/(.1*this.portraitHeight*unit));
    return {nose,x:THREE.MathUtils.clamp(dx/Math.min(width/2,height*.45),-1,1),y:dy/(dy>0?py(faceY):height-py(faceY)),reach};
  }
  focalPoint(clientX:number,clientY:number):{x:number;y:number}{
    const rect=this.container.getBoundingClientRect();const x=((clientX-rect.left)/rect.width*2-1)*this.camera.right,y=1-(clientY-rect.top)/rect.height*2;
    return {x:THREE.MathUtils.clamp((x-this.mesh.position.x)/this.mesh.scale.x+.5,0,1),y:THREE.MathUtils.clamp((y-this.mesh.position.y)/this.mesh.scale.y+.5,0,1)};
  }
  update(dt:number,time:number,state:Expression,mouse:{x:number;y:number},portal:ReturnType<ZoomPortal['update']>,reduced:boolean):void{
    // Finish each short blend before accepting another target to preserve continuity.
    const shown=available(this.assets,state);
    if(shown!==this.target&&this.blend>=1){this.current=this.target;this.target=shown;this.blend=0;}
    this.blend=Math.min(1,this.blend+dt/.16);const u=this.material.uniforms;
    u.uTextureCurrent.value=this.assets.expressions[this.current];u.uTextureNext.value=this.assets.expressions[this.target];u.uBlend.value=this.blend*this.blend*(3-2*this.blend);
    u.uFaceCurrent.value.set(...FACES[this.current]);u.uFaceNext.value.set(...FACES[this.target]);
    u.uMouse.value.set(reduced?0:mouse.x*(1-portal.travel),reduced?0:mouse.y*(1-portal.travel));u.uTime.value=reduced?0:time;u.uRimLightIntensity.value=this.calibration.rimLightIntensity;u.uBreathingAmplitude.value=reduced?0:this.calibration.breathingAmplitude;u.uZoomFocalPoint.value.set(this.calibration.zoomFocalPoint.x,this.calibration.zoomFocalPoint.y);
    u.uWarp.value=reduced?0:portal.warp;u.uDissolve.value=portal.dissolve;
    // Depth comes from the figure sliding against the glow behind it, as one piece.
    this.mesh.position.x=(.5-FACES.idle[0])*this.mesh.scale.x+u.uMouse.value.x*this.calibration.parallaxStrength;
    const b=this.backlight.material.uniforms;b.uMouse.value.set(-u.uMouse.value.x,-u.uMouse.value.y);b.uTime.value=u.uTime.value;b.uStrength.value=.08*(1-portal.dissolve)*(1-.6*portal.travel);
    const focus=this.calibration.zoomFocalPoint;
    const aim=reduced?0:portal.travel;
    this.camera.zoom=reduced?1:portal.zoom;
    this.camera.position.x=(this.mesh.position.x+(focus.x-.5)*this.mesh.scale.x)*aim+(reduced?0:Math.sin(time*29)*portal.jolt/portal.zoom);
    this.camera.position.y=(this.mesh.position.y+(focus.y-.5)*this.portraitHeight)*aim;
    this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld();
    this.container.dataset.zoom=this.camera.zoom.toFixed(3);
    this.container.dataset.portraitTop=((1-(-1+this.portraitHeight*this.silhouetteTop))/2*this.container.clientHeight).toFixed(1);
    if(!reduced)this.dust.rotation.z=time*.008;(this.dust.material as THREE.PointsMaterial).opacity=.22*(1-portal.dissolve);
    this.grain.uniforms.uTime.value=reduced?0:time;if(portal.dissolve<1)this.composer.render();
  }
  dispose():void{this.mesh.geometry.dispose();this.material.dispose();this.dust.geometry.dispose();this.backlight.geometry.dispose();this.backlight.material.dispose();this.assets.onPhoto=null;(this.dust.material as THREE.Material).dispose();Object.values(this.assets.expressions).forEach(t=>t.dispose());for(const pass of this.composer.passes)pass.dispose();this.composer.dispose();this.renderer.dispose();this.renderer.domElement.remove();}
}
