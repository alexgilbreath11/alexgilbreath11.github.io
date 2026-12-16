import * as THREE from 'three';
import {Eyeball} from './Eyeball';
import {nerveTextures} from './EyeTextures';
import type {EyeFrame} from './EyeDynamics';

const smooth=(a:number,b:number,v:number):number=>{const t=THREE.MathUtils.clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
/** Monotone cubic through keyframes: no overshoot, no full stop at each one. */
function track(keys:readonly (readonly [number,number])[],t:number):number{
  const last=keys.length-1;if(t<=keys[0][0])return keys[0][1];if(t>=keys[last][0])return keys[last][1];
  const slope=(i:number):number=>(keys[i+1][1]-keys[i][1])/(keys[i+1][0]-keys[i][0]);
  const tangent=(i:number):number=>{if(i===0||i===last)return 0;const a=slope(i-1),b=slope(i);return a*b<=0?0:2*a*b/(a+b);};
  let i=0;while(t>keys[i+1][0])i++;
  const h=keys[i+1][0]-keys[i][0],s=(t-keys[i][0])/h,s2=s*s,s3=s2*s;
  return (2*s3-3*s2+1)*keys[i][1]+(s3-2*s2+s)*h*tangent(i)+(-2*s3+3*s2)*keys[i+1][1]+(s3-s2)*h*tangent(i+1);
}

// The brain sits at the world origin facing -x. The eye looks the same way, ahead of it.
const EYE=new THREE.Vector3(-4.6,-1.05,.5),RADIUS=.95;
const NERVE=[[-3.72,-1.05,.5],[-3.2,-1.05,.5],[-2.5,-1.09,.5],[-1.95,-1.4,.46],[-1.4,-1.52,.4],[-.98,-1.1,.32],[-.66,-.62,.2],[-.34,-.38,.08],[-.05,-.26,0]] as const;
const HALF_FOV=Math.tan(16*Math.PI/180);
export interface PathwayFrame { progress:number; gaze:EyeFrame; time:number; camera:THREE.PerspectiveCamera; /** spine shown in the pupil, 0-1 */ peek?:number; /** flight through the pupil, 0-1 */ dive?:number }

/** Small studio: one window, one strip, a warm floor. Only ever seen as reflections. */
function studio(renderer:THREE.WebGLRenderer):THREE.WebGLRenderTarget{
  const room=new THREE.Scene(),made:THREE.Mesh[]=[];room.background=new THREE.Color(0x08080b);
  const panel=(x:number,y:number,z:number,w:number,h:number,color:number,power:number):void=>{
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(power),side:THREE.DoubleSide}));
    mesh.position.set(x,y,z);mesh.lookAt(0,0,0);room.add(mesh);made.push(mesh);
  };
  // A four-pane window, built flat and then aimed at the eye.
  const window=new THREE.Group();window.position.set(-5.2,4.1,-1.6);window.lookAt(0,0,0);room.add(window);
  for(const dx of [-.64,.64])for(const dy of [-.76,.76]){
    const pane=new THREE.Mesh(new THREE.PlaneGeometry(1.14,1.38),new THREE.MeshBasicMaterial({color:new THREE.Color(0xfff3e2).multiplyScalar(15),side:THREE.DoubleSide}));
    pane.position.set(dx,dy,0);window.add(pane);made.push(pane);
  }
  panel(3.5,.6,5.2,.8,6,0xbcd4ff,4.5);panel(-1.5,-5,1,7,5,0xff9c6a,.4);panel(0,7,2,6,3,0xe8eeff,1.2);
  const generator=new THREE.PMREMGenerator(renderer),target=generator.fromScene(room,.004,.1,100,{size:512});generator.dispose();
  made.forEach(mesh=>{mesh.geometry.dispose();(mesh.material as THREE.Material).dispose();});return target;
}

/**
 * Optic nerve, eyeball and the camera move that links them to the brain.
 * `progress` is fully reversible: 0 is the brain's own framing, 1 is the eye's portrait.
 */
export class OpticPathway {
  readonly object=new THREE.Group();
  private space=new THREE.Group();private eye:Eyeball;private mount=new THREE.Group();
  private rig=new THREE.Group();private lights:[THREE.Light,number][]=[];
  private nerve:THREE.Mesh;private nerveMaps:THREE.Texture[];private nerveUniforms={uGrow:{value:0},uFlex:{value:new THREE.Vector3()},uPulse:{value:0},uFade:{value:0}};
  private environment:THREE.WebGLRenderTarget;
  private target=new THREE.Vector3();private view=new THREE.Vector3();private offset=new THREE.Vector3();

  static async create(renderer:THREE.WebGLRenderer):Promise<OpticPathway>{
    const loader=new THREE.TextureLoader();
    const [iris,spine]=await Promise.all([loader.loadAsync('/images/eye/iris-brown.webp'),loader.loadAsync('/images/eye/spine-peek.webp')]);
    return new OpticPathway(renderer,iris,spine);
  }
  private constructor(renderer:THREE.WebGLRenderer,iris:THREE.Texture,spine:THREE.Texture){
    renderer.localClippingEnabled=true;
    this.environment=studio(renderer);
    this.eye=new Eyeball(iris,this.environment.texture,spine);
    this.mount.position.copy(EYE);this.mount.rotation.y=-Math.PI/2;this.mount.add(this.eye.group);

    const curve=new THREE.CatmullRomCurve3(NERVE.map(point=>new THREE.Vector3(...point)),false,'centripetal');
    const rows=260,sides=22,geometry=new THREE.TubeGeometry(curve,rows,1,sides,false);
    // Swell the sheath where it fuses with the globe and slim it toward the chiasm.
    const position=geometry.attributes.position,along=new Float32Array(position.count),p=new THREE.Vector3(),c=new THREE.Vector3();
    for(let i=0;i<=rows;i++){
      const t=i/rows,radius=.125+.15*Math.exp(-t*24)+.012*Math.sin(t*31)-.02*t;curve.getPointAt(t,c);
      for(let j=0;j<=sides;j++){const k=i*(sides+1)+j;p.fromBufferAttribute(position,k).sub(c).multiplyScalar(radius).add(c);position.setXYZ(k,p.x,p.y,p.z);along[k]=t;}
    }
    geometry.setAttribute('aAlong',new THREE.BufferAttribute(along,1));
    // TubeGeometry runs u along its length; the painted fibres run down v.
    const uv=geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),along[i]*2.4);
    const {map,bump}=nerveTextures();map.wrapT=bump.wrapT=THREE.MirroredRepeatWrapping;this.nerveMaps=[map,bump];
    const material=new THREE.MeshPhysicalMaterial({map,bumpMap:bump,bumpScale:2,roughness:.5,clearcoat:.45,clearcoatRoughness:.3,envMap:this.environment.texture,envMapIntensity:.5,transparent:true});
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,this.nerveUniforms);
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float aAlong;varying float vAlong;uniform vec3 uFlex;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvAlong=aAlong;float give=1.-smoothstep(0.,.24,aAlong);transformed+=uFlex*give;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float vAlong;uniform float uGrow,uPulse,uFade;')
        .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vAlong<1.-uGrow)discard;')
        .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
          float wave=fract(vAlong*2.2+uPulse);float signal=exp(-pow((wave-.5)*15.,2.));
          float tip=exp(-pow((vAlong-(1.-uGrow))*26.,2.))*(1.-smoothstep(.96,1.,uGrow));
          totalEmissiveRadiance+=vec3(1.,.3,.05)*(signal*.5+tip*1.6);`)
        .replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a*=1.-uFade*smoothstep(.2,.5,vAlong);');
    };
    this.nerve=new THREE.Mesh(geometry,material);this.nerve.frustumCulled=false;this.nerve.renderOrder=1;
    this.space.add(this.nerve,this.mount);

    const light=(item:THREE.Light,power:number,x=0,y=0,z=0):void=>{item.position.set(x,y,z);this.rig.add(item);this.lights.push([item,power]);if(item instanceof THREE.DirectionalLight)this.rig.add(item.target);};
    light(new THREE.DirectionalLight(0xfff1e2,0),2.1,-3,3.6,4);light(new THREE.DirectionalLight(0x9db9ff,0),1.5,4.5,.8,-2.2);
    this.object.add(this.space,this.rig);
  }

  /** Where the brain should be: it leaves the frame before the camera swings round behind it. */
  static brainVisible(progress:number):boolean{return progress<.64;}

  update({progress:t,gaze,time,camera,peek=0,dive=0}:PathwayFrame):void{
    const scale=Math.min(1,camera.aspect*1.12),radius=RADIUS*scale; // same fit rule as the brain
    this.space.scale.setScalar(scale);
    const fit=(height:number,width:number):number=>radius/(HALF_FOV*Math.min(height,camera.aspect*width));
    const wide=3.6*scale/(HALF_FOV*camera.aspect*.94);
    const eye={x:EYE.x*scale,y:EYE.y*scale,z:EYE.z*scale};
    const key=(...values:number[]):[number,number][]=>[0,.34,.6,.7,1].map((at,i)=>[at,values[i]]);
    this.target.set(track(key(0,-2.2*scale,eye.x+.3*radius,eye.x+.2*radius,eye.x),t),track(key(-.03,-.5*scale,eye.y,eye.y,eye.y),t),track(key(0,.25*scale,eye.z,eye.z,eye.z),t));
    const distance=track(key(3.908,Math.max(wide,5),fit(.607,.574),fit(.607,.574),fit(.52,.56)),t); // the eye's final size: notes.css places the boxes around it
    const yaw=track(key(.0384,-.02,-.06,-.1,-1.27),t),lift=track(key(.0486,.05,.07,.08,.1),t);
    this.view.set(Math.sin(yaw)*Math.cos(lift),Math.sin(lift),Math.cos(yaw)*Math.cos(lift));
    camera.position.copy(this.target).addScaledVector(this.view,distance);camera.lookAt(this.target);camera.updateMatrixWorld();

    const bloom=smooth(.26,.4,t),awake=smooth(.84,.97,t),closed=smooth(.68,.86,t);
    this.eye.group.scale.setScalar(RADIUS*Math.max(.001,bloom));this.mount.visible=bloom>.002;
    this.mount.position.x=EYE.x+RADIUS*(1-bloom); // swells from the nerve's tip, which stays put
    // At rest the eye meets the camera; gaze then swings it from there.
    const face=-Math.PI/2-yaw;// camera heading measured from the eye's own axis
    this.eye.update({yaw:(-face)*awake+gaze.gazeX*.58*awake,pitch:-lift*awake-gaze.gazeY*.46*awake,pupil:gaze.pupil*(1+.55*peek+.5*dive),peek,closed,muscles:smooth(.8,.97,t)});
    this.eye.nerveOffset(this.offset).multiplyScalar(RADIUS*bloom);
    const {x,y,z}=this.offset;this.nerveUniforms.uFlex.value.set(-z,y,x); // eye space -> pathway space
    this.nerveUniforms.uGrow.value=smooth(.03,.31,t);this.nerveUniforms.uPulse.value=time*.34;this.nerveUniforms.uFade.value=smooth(.6,.72,t);

    if(dive>0){
      // Ease into the pupil along its axis, until the spine behind it fills the frame.
      this.eye.pupil(this.pupilPoint,this.pupilNormal);
      const e=dive<.5?4*dive*dive*dive:1-Math.pow(-2*dive+2,3)/2;
      this.offset.copy(this.pupilPoint).addScaledVector(this.pupilNormal,.42*scale);
      camera.position.lerp(this.offset,e);
      this.view.copy(this.target).lerp(this.pupilPoint,smooth(0,.45,dive));
      camera.lookAt(this.view);camera.updateMatrixWorld();
    }
    this.rig.position.set(eye.x,eye.y,eye.z);this.rig.quaternion.copy(camera.quaternion);
    for(const [item,power] of this.lights)item.intensity=power*smooth(0,.2,t);
  }
  private ray=new THREE.Raycaster();private ndc=new THREE.Vector2();private pupilPoint=new THREE.Vector3();private pupilNormal=new THREE.Vector3();
  /** Is this point (normalised device coordinates) over the pupil? */
  pupilAt(x:number,y:number,camera:THREE.PerspectiveCamera):boolean{
    if(!this.mount.visible)return false;this.ray.setFromCamera(this.ndc.set(x,y),camera);return this.eye.hitsPupil(this.ray);
  }
  pupilOnScreen(camera:THREE.PerspectiveCamera):THREE.Vector3{this.eye.pupil(this.pupilPoint,this.pupilNormal);return this.pupilPoint.clone().project(camera);}
  dispose():void{this.eye.dispose();this.nerve.geometry.dispose();(this.nerve.material as THREE.Material).dispose();this.nerveMaps.forEach(map=>map.dispose());this.environment.dispose();this.object.removeFromParent();}
}
