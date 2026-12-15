import * as THREE from 'https://unpkg.com/three@0.184.0/build/three.module.js';

// Shared with the cortical material: a broad, feathered window in screen space.
export const revealGLSL = `
  uniform vec2 uRevealPointer,uRevealResolution;
  uniform float uReveal;
  float revealMask(){
    vec2 offset=(gl_FragCoord.xy-uRevealPointer)/min(uRevealResolution.x,uRevealResolution.y);
    return (1.-smoothstep(.18,.43,length(offset)))*uReveal;
  }
`;
const fiberVertex=`
  attribute float aAlong,aSeed;varying float vAlong,vSeed,vDepth;
  void main(){vec4 p=modelViewMatrix*vec4(position,1.);vAlong=aAlong;vSeed=aSeed;vDepth=-p.z;gl_Position=projectionMatrix*p;}
`;
const fiberFragment=`
  ${revealGLSL}
  uniform float uTime;varying float vAlong,vSeed,vDepth;
  void main(){
    float mask=revealMask();if(mask<.005)discard;
    float phase=fract(vAlong*.8-uTime*.22+vSeed);
    float pulse=pow(max(0.,1.-abs(phase-.5)*14.),3.);
    vec3 color=mix(vec3(.055,.38,.68),vec3(3.5,.65,.08),pulse);
    float depthFade=clamp(1.3-vDepth*.18,.25,.85);
    gl_FragColor=vec4(color,mask*(.5+pulse*.5)*depthFade);
  }
`;
const somaVertex=`
  attribute float aSeed;varying vec3 vNormal,vView;varying float vSeed;
  void main(){vec4 p=modelViewMatrix*vec4(position,1.);vNormal=normalize(normalMatrix*normal);vView=normalize(-p.xyz);vSeed=aSeed;gl_Position=projectionMatrix*p;}
`;
const somaFragment=`
  ${revealGLSL}
  uniform float uTime,uNucleus;varying vec3 vNormal,vView;varying float vSeed;
  void main(){
    float mask=revealMask();if(mask<.005)discard;
    vec3 n=normalize(vNormal);float facing=max(0.,dot(n,normalize(vView)));
    float rim=pow(1.-facing,2.);
    float light=.35+.65*max(0.,dot(n,normalize(vec3(-.4,.7,1.))));
    float pulse=pow(max(0.,sin(uTime*1.2+vSeed*19.)),14.);
    vec3 cytoplasm=vec3(.035,.3,.52)*light+vec3(.12,.55,.8)*rim;
    vec3 nucleus=vec3(.26,.065,.42)*light+vec3(.45,.16,.65)*rim*.6;
    vec3 color=mix(cytoplasm,nucleus,uNucleus)+vec3(.5,.14,.015)*pulse*.22;
    gl_FragColor=vec4(color,mask*mix(.72,.85,uNucleus));
  }
`;
const sparkVertex=`
  attribute float aAlong,aSeed;uniform float uTime,uPixelRatio;
  varying float vPulse;
  void main(){float phase=fract(aAlong*.8-uTime*.22+aSeed);vPulse=pow(max(0.,1.-abs(phase-.5)*14.),3.);
    vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=(2.+vPulse*15.)*uPixelRatio;gl_Position=projectionMatrix*p;}
`;
const sparkFragment=`
  ${revealGLSL}
  varying float vPulse;
  void main(){float d=length(gl_PointCoord-.5);float halo=exp(-d*d*20.);float core=exp(-d*d*140.);
    float mask=revealMask();if(mask<.005)discard;
    vec3 color=mix(vec3(.08,.4,.7),vec3(2.5,.32,.025),vPulse)+core*vPulse*vec3(1.5,1.2,.65);
    gl_FragColor=vec4(color,halo*mask*(.04+vPulse*.85));}
`;

/** A stylized neural volume, exposed by movement rather than permanent hover. */
export class NeuralReveal {
  constructor(parent, uniforms, surface){
    this.group=new THREE.Group();this.group.name='neural-volume';this.group.visible=false;parent.add(this.group);
    this.uniforms={...uniforms,uTime:{value:0},uPixelRatio:{value:Math.min(devicePixelRatio,2)}};
    let seed=26017;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    // Cells sit on the cortex itself, just proud of the folds, so the network reads as a
    // living surface layer rather than something seen through the tissue.
    const LIFT=1.025;
    const onSurface=direction=>surface(direction.clone().normalize()).p.multiplyScalar(LIFT);
    const neurons=[];
    while(neurons.length<170){
      const direction=new THREE.Vector3(random()*2-1,random()*2-1,random()*2-1);
      const length=direction.length();if(length>1||length<.2)continue;direction.divideScalar(length);
      neurons.push({direction,point:onSurface(direction),radius:.011+random()*.013,seed:random()});
    }
    // Paths are walked across the surface, re-projected at every step so they hug the gyri.
    const across=(from,to,bend,steps)=>{
      const side=new THREE.Vector3().crossVectors(from,to).normalize(),points=[];
      for(let k=0;k<=steps;k++){
        const t=k/steps,direction=from.clone().lerp(to,t).addScaledVector(side,Math.sin(Math.PI*t)*bend);
        points.push(onSurface(direction));
      }
      return points;
    };
    const linePositions=[],lineAlong=[],lineSeeds=[],sparkPositions=[],sparkAlong=[],sparkSeeds=[];
    const trace=(points,id)=>{
      const curve=new THREE.CatmullRomCurve3(points),samples=curve.getPoints(22);
      for(let i=0;i<samples.length-1;i++){
        linePositions.push(...samples[i].toArray(),...samples[i+1].toArray());lineAlong.push(i/22,(i+1)/22);lineSeeds.push(id,id);
        if(i%2===0){sparkPositions.push(...samples[i].toArray());sparkAlong.push(i/22);sparkSeeds.push(id);}
      }
    };
    const connections=new Set();
    neurons.forEach((neuron,index)=>{
      const nearest=neurons.map((other,i)=>({i,d:other.point.distanceTo(neuron.point)})).filter(item=>item.i!==index&&item.d<.42).sort((a,b)=>a.d-b.d).slice(0,3);
      for(const {i} of nearest){
        const pair=[Math.min(index,i),Math.max(index,i)].join(':');if(connections.has(pair))continue;connections.add(pair);
        trace(across(neuron.direction,neurons[i].direction,(random()-.5)*.12,14),random());
      }
      // Short, tapering dendrites branch from every soma across the surrounding tissue.
      for(let branch=0;branch<5;branch++){
        const tip=neuron.direction.clone().add(new THREE.Vector3(random()-.5,random()-.5,random()-.5).multiplyScalar(.16));
        trace(across(neuron.direction,tip,(random()-.5)*.05,5),random());
      }
    });
    const fiberGeometry=new THREE.BufferGeometry();fiberGeometry.setAttribute('position',new THREE.Float32BufferAttribute(linePositions,3));fiberGeometry.setAttribute('aAlong',new THREE.Float32BufferAttribute(lineAlong,1));fiberGeometry.setAttribute('aSeed',new THREE.Float32BufferAttribute(lineSeeds,1));
    const fiberMaterial=new THREE.ShaderMaterial({uniforms:this.uniforms,vertexShader:fiberVertex,fragmentShader:fiberFragment,transparent:true,depthTest:true,depthWrite:false,blending:THREE.AdditiveBlending});
    const fibers=new THREE.LineSegments(fiberGeometry,fiberMaterial);fibers.renderOrder=10;this.group.add(fibers);
    const makeCells=(nucleus)=>{
      const positions=[],normals=[],seeds=[];
      for(const cell of neurons){
        const geometry=new THREE.SphereGeometry(cell.radius*(nucleus?.46:1),14,10).toNonIndexed();
        const p=geometry.attributes.position,n=geometry.attributes.normal;
        for(let i=0;i<p.count;i++){
          const swell=nucleus?1:1+.13*Math.sin(p.getX(i)*170+cell.seed*7)*Math.cos(p.getY(i)*190);
          positions.push(cell.point.x+p.getX(i)*swell,cell.point.y+p.getY(i)*swell,cell.point.z+p.getZ(i)*swell);normals.push(n.getX(i),n.getY(i),n.getZ(i));seeds.push(cell.seed);
        }
        geometry.dispose();
      }
      const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geometry.setAttribute('aSeed',new THREE.Float32BufferAttribute(seeds,1));
      const material=new THREE.ShaderMaterial({uniforms:{...this.uniforms,uNucleus:{value:nucleus?1:0}},vertexShader:somaVertex,fragmentShader:somaFragment,transparent:true,depthTest:true,depthWrite:false});
      const mesh=new THREE.Mesh(geometry,material);mesh.renderOrder=nucleus?12:11;this.group.add(mesh);
    };
    makeCells(false);makeCells(true);
    const sparkGeometry=new THREE.BufferGeometry();sparkGeometry.setAttribute('position',new THREE.Float32BufferAttribute(sparkPositions,3));sparkGeometry.setAttribute('aAlong',new THREE.Float32BufferAttribute(sparkAlong,1));sparkGeometry.setAttribute('aSeed',new THREE.Float32BufferAttribute(sparkSeeds,1));
    const sparks=new THREE.Points(sparkGeometry,new THREE.ShaderMaterial({uniforms:this.uniforms,vertexShader:sparkVertex,fragmentShader:sparkFragment,transparent:true,depthTest:true,depthWrite:false,blending:THREE.AdditiveBlending}));sparks.renderOrder=13;this.group.add(sparks);
  }
  update(time,reveal,reducedMotion){this.group.visible=reveal>.003;this.uniforms.uTime.value=reducedMotion?0:time;}
  dispose(){this.group.traverse(object=>{object.geometry?.dispose();object.material?.dispose();});this.group.removeFromParent();}
}
