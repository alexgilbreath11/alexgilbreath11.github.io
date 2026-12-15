import * as THREE from 'three';
import {muscleTextures,retinaTexture,scleraTexture} from './EyeTextures';

/** All lengths are in eye radii. The visual axis is +z; the optic nerve leaves at -z. */
const LIMBUS=.53,INNER=.9,APEX=2.3;
const FRONT=new THREE.Vector3(0,0,1),WHITE=new THREE.Color(1,1,1);
export interface EyePose { yaw:number; pitch:number; pupil:number; /** 0 = black pupil, 1 = spine visible inside */ peek:number; /** 0 = sliced open, 1 = whole */ closed:number; /** 0 = bare globe, 1 = muscles attached */ muscles:number }

const glassVertex=`varying vec3 vNormal2,vView;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vNormal2=normalize(normalMatrix*normal);vView=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`;
const glassFragment=`uniform vec3 uTint;uniform float uStrength;varying vec3 vNormal2,vView;
void main(){float rim=pow(1.-abs(dot(normalize(vNormal2),normalize(vView))),2.2);gl_FragColor=vec4(uTint*rim*uStrength,1.);
#include <colorspace_fragment>
}`;

/** One extraocular muscle, re-laid over the globe every frame so it really winds and unwinds. */
class Muscle {
  readonly mesh:THREE.Mesh;
  private static rows=44;private static sides=18;
  private position:THREE.BufferAttribute;
  private insertion:THREE.Vector3;private origin:THREE.Vector3;
  private d=new THREE.Vector3();private axis=new THREE.Vector3();private back=new THREE.Vector3();private lift=new THREE.Vector3();
  private center=new THREE.Vector3();private tangent=new THREE.Vector3();private out=new THREE.Vector3();private point=new THREE.Vector3();
  constructor(azimuth:number,private width:number,angle:number,material:THREE.Material){
    const x=Math.cos(azimuth),y=Math.sin(azimuth);
    this.insertion=new THREE.Vector3(x*Math.sin(angle),y*Math.sin(angle),Math.cos(angle));
    this.origin=new THREE.Vector3(x*.15,y*.15,-APEX);
    const {rows,sides}=Muscle,geometry=new THREE.BufferGeometry(),uv:number[]=[],index:number[]=[];
    for(let i=0;i<=rows;i++)for(let j=0;j<=sides;j++)uv.push(j/sides,i/rows);
    for(let i=0;i<rows;i++)for(let j=0;j<sides;j++){const a=i*(sides+1)+j,b=a+sides+1;index.push(a,a+1,b,b,a+1,b+1);}
    this.position=new THREE.BufferAttribute(new Float32Array((rows+1)*(sides+1)*3),3).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position',this.position);geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(index);
    this.mesh=new THREE.Mesh(geometry,material);this.mesh.frustumCulled=false;this.mesh.renderOrder=3;
  }
  update(rotation:THREE.Quaternion,grow:number):void{
    this.mesh.visible=grow>.01;if(!this.mesh.visible)return;
    const {rows,sides}=Muscle,{d,axis,back,lift,center,tangent,out,point,origin}=this;
    d.copy(this.insertion).applyQuaternion(rotation);
    const distance=origin.length();back.copy(origin).divideScalar(distance);
    axis.crossVectors(d,back).normalize();lift.crossVectors(back,axis).normalize();
    // Great-circle contact from the insertion back to where the muscle peels off in a straight line.
    const start=Math.acos(THREE.MathUtils.clamp(d.dot(back),-1,1)),peel=Math.min(start,Math.acos(1/distance));
    const arc=start-peel;const straight=Math.sqrt(distance*distance-1),total=arc+straight;
    for(let i=0;i<=rows;i++){
      const s=i/rows*grow,along=(1-s)*total; // s: 0 at the orbit's apex, 1 at the tendon
      let contact=1;
      if(along<arc){
        const a=start-along;center.copy(back).multiplyScalar(Math.cos(a)).addScaledVector(lift,Math.sin(a));out.copy(center);
      }else{
        const a=peel;out.copy(back).multiplyScalar(Math.cos(a)).addScaledVector(lift,Math.sin(a));
        tangent.copy(back).multiplyScalar(Math.sin(a)).addScaledVector(lift,-Math.cos(a));
        center.copy(out).addScaledVector(tangent,along-arc);contact=Math.max(0,1-(along-arc)/.5);
      }
      const v=i/rows,belly=Math.sin(Math.PI*Math.min(1,s*1.08));
      const half=this.width*Math.min(1,grow*2.5)*(.3+.7*THREE.MathUtils.smoothstep(s,0,.5))*(1+.1*THREE.MathUtils.smoothstep(s,.82,1));
      const thick=Math.min(1,grow*2.5)*(.012+.062*Math.pow(Math.max(0,belly),.8))*(1-.75*THREE.MathUtils.smoothstep(s,.72,.95))*(v>.985?.35:1);
      for(let j=0;j<=sides;j++){
        const phi=-Math.PI/2+j/sides*Math.PI*2,across=Math.cos(phi)*half;
        const drop=(1-Math.sqrt(Math.max(0,1-across*across)))*contact;
        // Superellipse: a strap, not a rope.
        const raise=thick*(1+Math.sign(Math.sin(phi))*Math.pow(Math.abs(Math.sin(phi)),.6));
        point.copy(center).addScaledVector(axis,across).addScaledVector(out,raise-drop+.004);
        this.position.setXYZ(i*(sides+1)+j,point.x,point.y,point.z);
      }
    }
    this.position.needsUpdate=true;this.mesh.geometry.computeVertexNormals();
  }
}

/** A lidless anatomical globe: sclera, cornea, iris, lens, retina, and four rectus muscles. */
export class Eyeball {
  readonly group=new THREE.Group();
  readonly rotation=new THREE.Quaternion();
  private attached={value:0};
  private globe=new THREE.Group();private muscles:Muscle[];
  private iris:THREE.BufferAttribute;private irisRadii:number[]=[];private irisAngles:number[]=[];private pupilDisc:THREE.Mesh;private lastPupil=0;
  private cut=new THREE.Plane(new THREE.Vector3(0,0,-1),1e3);
  private cap:THREE.Mesh;private capUniforms={uDepth:{value:0}};private lens:THREE.Mesh;
  private lensRim={uTint:{value:new THREE.Color('#9fc9e6')},uStrength:{value:0}};private corneaRim={uTint:{value:new THREE.Color('#bcd9ea')},uStrength:{value:0}};
  private euler=new THREE.Euler(0,0,0,'YXZ');private world=new THREE.Vector3();private scale=new THREE.Vector3();private facing=new THREE.Vector3();
  private textures:THREE.Texture[]=[];private materials:THREE.Material[]=[];

  private hit:THREE.Mesh;private pupilMaterial:THREE.MeshBasicMaterial;
  constructor(iris:THREE.Texture,environment:THREE.Texture,spine:THREE.Texture){
    const keep=<T extends THREE.Material>(material:T):T=>{this.materials.push(material);return material;};
    const clippingPlanes=[this.cut],envMap=environment;
    const sclera=scleraTexture(),retina=retinaTexture(),fibre=muscleTextures();
    iris.colorSpace=THREE.SRGBColorSpace;iris.wrapS=THREE.RepeatWrapping;iris.anisotropy=8;
    spine.colorSpace=THREE.SRGBColorSpace;
    this.textures.push(sclera,retina,fibre.map,fibre.bump,iris,spine);

    const shell=(radius:number,from:number):THREE.BufferGeometry=>{
      const geometry=new THREE.SphereGeometry(radius,160,120,0,Math.PI*2,from*Math.PI/180,Math.PI-from*Math.PI/180).rotateX(Math.PI/2),uv=geometry.attributes.uv;
      // A partial sphere stretches v over its own arc; the maps are painted pole to pole.
      for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*(1-from/180));
      return geometry;
    };
    const white=new THREE.Mesh(shell(1,26.5),keep(new THREE.MeshPhysicalMaterial({map:sclera,transparent:true,roughness:.42,clearcoat:.85,clearcoatRoughness:.09,envMap,envMapIntensity:.75,clippingPlanes})));
    white.renderOrder=2;

    const inside=new THREE.Mesh(shell(INNER,38),keep(new THREE.MeshPhysicalMaterial({map:retina,emissiveMap:retina,emissive:0xffffff,emissiveIntensity:.34,side:THREE.BackSide,roughness:.5,clearcoat:.5,clearcoatRoughness:.25,envMap,envMapIntensity:.3,clippingPlanes})));

    // Polar strip wrapped onto a shallow cone, so dilation only has to move vertices.
    const rings=28,segments=180,irisGeometry=new THREE.BufferGeometry(),positions:number[]=[],uv:number[]=[],index:number[]=[];
    for(let i=0;i<=rings;i++)for(let j=0;j<=segments;j++){positions.push(0,0,0);uv.push(j/segments,1-i/rings);this.irisRadii.push(i/rings);this.irisAngles.push(j/segments*Math.PI*2);}
    for(let i=0;i<rings;i++)for(let j=0;j<segments;j++){const a=i*(segments+1)+j,b=a+segments+1;index.push(a,b,a+1,b,b+1,a+1);}
    this.iris=new THREE.Float32BufferAttribute(positions,3);irisGeometry.setAttribute('position',this.iris);irisGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));irisGeometry.setIndex(index);
    const diaphragm=new THREE.Mesh(irisGeometry,keep(new THREE.MeshStandardMaterial({map:iris,bumpMap:iris,bumpScale:1.6,roughness:.62,emissiveMap:iris,emissive:0xffffff,emissiveIntensity:.16,side:THREE.DoubleSide,clippingPlanes})));
    this.pupilMaterial=keep(new THREE.MeshBasicMaterial({color:0x020101,map:spine,clippingPlanes}));
    this.pupilDisc=new THREE.Mesh(new THREE.CircleGeometry(1,64),this.pupilMaterial);this.pupilDisc.position.z=.822;
    // Invisible, slightly generous target over the pupil for hover and click.
    this.hit=new THREE.Mesh(new THREE.CircleGeometry(.27,32),keep(new THREE.MeshBasicMaterial({visible:false})));this.hit.position.z=.9;
    this.setPupil(1);irisGeometry.computeVertexNormals();

    const ring=new THREE.TorusGeometry(.5,.085,24,96).scale(1,1,1.5);
    const ciliary=new THREE.Mesh(ring,keep(new THREE.MeshPhysicalMaterial({color:0xa8434f,roughness:.5,clearcoat:.4,envMap,envMapIntensity:.4,clippingPlanes})));ciliary.position.z=.67;
    // Flat-shaded back faces make the sliced ring read as solid tissue.
    ciliary.add(new THREE.Mesh(ring,keep(new THREE.MeshBasicMaterial({color:0x7c2b38,side:THREE.BackSide,clippingPlanes}))));
    const lensGeometry=new THREE.SphereGeometry(1,64,48).scale(.37,.37,.185);
    this.lens=new THREE.Mesh(lensGeometry,keep(new THREE.MeshPhysicalMaterial({color:0xb8d6e8,transparent:true,opacity:.34,roughness:.05,clearcoat:1,envMap,envMapIntensity:1.2,depthWrite:false})));this.lens.position.z=.6;this.lens.renderOrder=3;
    const lensRim=new THREE.Mesh(lensGeometry,keep(new THREE.ShaderMaterial({vertexShader:glassVertex,fragmentShader:glassFragment,uniforms:this.lensRim,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})));this.lens.add(lensRim);

    const radius=.66,sweep=Math.asin(LIMBUS/radius),rise=Math.sqrt(1-LIMBUS*LIMBUS)-radius*Math.cos(sweep);
    const dome=new THREE.SphereGeometry(radius,96,48,0,Math.PI*2,0,sweep).rotateX(Math.PI/2).translate(0,0,rise);
    // Black + additive leaves only the reflections: a clear, wet cornea.
    const cornea=new THREE.Mesh(dome,keep(new THREE.MeshPhysicalMaterial({color:0x000000,roughness:.03,ior:1.42,envMap,envMapIntensity:1.25,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})));cornea.renderOrder=4;
    const corneaRim=new THREE.Mesh(dome,keep(new THREE.ShaderMaterial({vertexShader:glassVertex,fragmentShader:glassFragment,uniforms:this.corneaRim,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})));corneaRim.renderOrder=5;

    // Cut faces of the wall: sclera, choroid and retina, exact at any slice depth.
    this.cap=new THREE.Mesh(new THREE.PlaneGeometry(2.1,2.1).rotateY(Math.PI/2),keep(new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,uniforms:this.capUniforms,
      vertexShader:`uniform float uDepth;varying vec3 vP;void main(){vP=position;vP.x=uDepth;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`,
      fragmentShader:`varying vec3 vP;void main(){float r=length(vP),w=max(fwidth(r),.0008);
        float a=(1.-smoothstep(1.006-w,1.006,r))*smoothstep(${INNER.toFixed(2)}-w,${INNER.toFixed(2)}+w*.5,r);if(a<.02||vP.z/r>.856)discard;
        vec3 c=mix(vec3(.62,.2,.06),vec3(.3,.028,.06),smoothstep(.925-w,.925+w,r));
        c=mix(c,vec3(.72,.63,.55),smoothstep(.95-w,.95+w,r));
        gl_FragColor=vec4(c,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`})));this.cap.frustumCulled=false;this.cap.renderOrder=3;

    this.globe.add(this.hit,white,inside,diaphragm,this.pupilDisc,ciliary,this.lens,cornea,corneaRim,this.cap);
    const muscle=keep(new THREE.MeshPhysicalMaterial({map:fibre.map,bumpMap:fibre.bump,bumpScale:2.2,roughness:.46,clearcoat:.55,clearcoatRoughness:.28,envMap,envMapIntensity:.4,side:THREE.DoubleSide,transparent:true}));
    // Tendons fray into the white once attached, but stay solid while reaching through open air.
    muscle.onBeforeCompile=shader=>{shader.uniforms.uAttached=this.attached;shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float uAttached;')
      .replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=mix(vec3(.62,.3,.25),diffuseColor.rgb,mix(smoothstep(.5,1.,diffuseColor.a),1.,uAttached));diffuseColor.a=mix(1.,diffuseColor.a,uAttached);');};
    // Superior, lateral, inferior, medial.
    this.muscles=[[90,.23,58],[0,.21,61],[-90,.225,57],[180,.235,59]].map(([azimuth,width,angle])=>new Muscle(azimuth*Math.PI/180,width,angle*Math.PI/180,muscle));
    this.group.add(this.globe,...this.muscles.map(item=>item.mesh));
  }

  private setPupil(size:number):void{
    if(Math.abs(size-this.lastPupil)<.002)return;this.lastPupil=size;
    const hole=.165*size,outer=.565;
    for(let i=0;i<this.irisRadii.length;i++){
      const t=this.irisRadii[i],r=hole+(outer-hole)*t,a=this.irisAngles[i];
      this.iris.setXYZ(i,Math.cos(a)*r,Math.sin(a)*r,.835-.035*t);
    }
    this.iris.needsUpdate=true;this.pupilDisc.scale.setScalar(hole*1.35);
  }

  update(pose:EyePose):void{
    this.rotation.setFromEuler(this.euler.set(pose.pitch,pose.yaw,0));this.globe.quaternion.copy(this.rotation);
    this.setPupil(pose.pupil);
    this.pupilMaterial.color.setRGB(.008,.004,.004).lerp(WHITE,pose.peek);
    this.attached.value=THREE.MathUtils.smoothstep(pose.muscles,.88,1);
    for(const muscle of this.muscles)muscle.update(this.rotation,pose.muscles);
    const open=pose.closed<.999,depth=open?pose.closed*1.02:1e3;
    this.cap.visible=open;this.capUniforms.uDepth.value=depth;
    this.lens.visible=open;this.lensRim.uStrength.value=open?1:0;this.corneaRim.uStrength.value=.1+.55*(1-pose.closed);
    // The slice follows the eye through the world; its face looks along local +x.
    this.group.updateWorldMatrix(true,false);this.group.matrixWorld.decompose(this.world,this.scratch,this.scale);
    this.facing.set(1,0,0).applyQuaternion(this.scratch);
    this.cut.normal.copy(this.facing).negate();this.cut.constant=this.world.dot(this.facing)+depth*this.scale.x;
  }
  private scratch=new THREE.Quaternion();
  hitsPupil(raycaster:THREE.Raycaster):boolean{return raycaster.intersectObject(this.hit,false).length>0;}
  /** The pupil's centre and outward normal, in world space. */
  pupil(center:THREE.Vector3,normal:THREE.Vector3):void{
    this.pupilDisc.updateWorldMatrix(true,false);center.setFromMatrixPosition(this.pupilDisc.matrixWorld);
    normal.copy(FRONT).applyQuaternion(this.rotation).transformDirection(this.group.matrixWorld);
  }
  /** How far the nerve head has swung from rest, in this group's space. */
  nerveOffset(target:THREE.Vector3):THREE.Vector3{return target.copy(FRONT).negate().applyQuaternion(this.rotation).add(FRONT);}
  dispose():void{this.group.traverse(object=>(object as THREE.Mesh).geometry?.dispose());this.materials.forEach(item=>item.dispose());this.textures.forEach(item=>item.dispose());}
}
