import * as THREE from 'three';
import { smooth } from './ZoomPortal';

interface LiquidParticle { x:number; y:number; ax:number; ay:number; vx:number; vy:number; radius:number }
const vertexShader=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const fragmentShader=/* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D uMask;
uniform vec2 uResolution;
uniform float uTime,uDispersion;
float surface(vec2 p){
 vec2 q=(p-uResolution*.5)/(1.+uDispersion*3.)+uResolution*.5;
 vec2 uv=q/uResolution;
 return texture2D(uMask,clamp(uv,vec2(0.),vec2(1.))).a*step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
}
void main(){
 vec2 p=vUv*uResolution;
 float body=surface(p);
 float alpha=smoothstep(.18,.72,body)*(1.-uDispersion);
 if(alpha<.005)discard;
 float x=surface(p+vec2(1.2,0.))-surface(p-vec2(1.2,0.));
 float y=surface(p+vec2(0.,1.2))-surface(p-vec2(0.,1.2));
 vec3 normal=normalize(vec3(-x*2.5,-y*2.5,.7));
 float band=sin((p.y/uResolution.y)*25.+normal.y*2.6+sin(uTime*.25)*.12);
 vec3 silver=mix(vec3(.18,.2,.23),vec3(.83,.84,.82),smoothstep(-.55,.5,band));
 silver=mix(silver,vec3(.98,.94,.85),pow(max(0.,dot(normal,normalize(vec3(-.3,.7,1.)))),18.)*.65);
 silver+=vec3(.8,.88,1.)*pow(1.-normal.z,1.1)*.55;
 silver+=pow(max(0.,sin(p.y/uResolution.y*25.+normal.y*2.6)),22.)*.2;
 gl_FragColor=vec4(silver,alpha);
}`;

/** The glyphs themselves are fluid particles: cursor momentum scatters their mass,
 * then damped anchor springs reunite it into a crisp, continuous liquid wordmark. */
export class ParticleTitle {
  private renderer:THREE.WebGLRenderer;
  private scene=new THREE.Scene();
  private camera=new THREE.Camera();
  private material:THREE.ShaderMaterial;
  private mesh:THREE.Mesh;
  private source=document.createElement('canvas');
  private field=document.createElement('canvas');
  private context:CanvasRenderingContext2D;
  private texture:THREE.CanvasTexture;
  private width=0;private height=0;private dpr=1;
  private particles:LiquidParticle[]=[];
  private previous={x:-1000,y:-1000};
  constructor(private canvas:HTMLCanvasElement){
    this.renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,premultipliedAlpha:false});
    this.renderer.setClearColor(0,0);this.context=this.field.getContext('2d')!;
    this.texture=new THREE.CanvasTexture(this.field);
    this.material=new THREE.ShaderMaterial({vertexShader,fragmentShader,transparent:true,depthTest:false,uniforms:{uMask:{value:this.texture},uResolution:{value:new THREE.Vector2()},uTime:{value:0},uDispersion:{value:0}}});
    this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.material);this.scene.add(this.mesh);this.resize();
  }
  resize():void{
    const bounds=this.canvas.getBoundingClientRect();this.width=bounds.width;this.height=bounds.height;this.dpr=Math.min(devicePixelRatio,2);
    this.renderer.setPixelRatio(this.dpr);this.renderer.setSize(this.width,this.height,false);
    for(const c of [this.source,this.field]){c.width=Math.round(this.width*this.dpr);c.height=Math.round(this.height*this.dpr);}
    const g=this.source.getContext('2d',{willReadFrequently:true})!;g.scale(this.dpr,this.dpr);g.textAlign='center';g.textBaseline='middle';g.fillStyle='white';
    const size=Math.min((this.width-40)/5.4,this.height*.62);
    g.font=`italic ${size}px "Instrument Serif", Georgia, serif`;g.fillText('Alex Gilbreath',this.width/2,this.height*.52);
    const pixels=g.getImageData(0,0,this.source.width,this.source.height).data;
    // Wider spacing on big screens keeps the particle count, and the cost, steady.
    const spacing=this.width<600?1.7:2.4*Math.max(1,this.height/128);this.particles=[];
    for(let y=0;y<this.height;y+=spacing)for(let x=0;x<this.width;x+=spacing){
      const index=(Math.floor(y*this.dpr)*this.source.width+Math.floor(x*this.dpr))*4+3;
      if(pixels[index]>100)this.particles.push({x,y,ax:x,ay:y,vx:0,vy:0,radius:spacing*.75});
    }
    // Texture storage on the GPU has a fixed size. Without a fresh one, a resized name is drawn into
    // a corner of the old texture: squashed, and with the old name still showing beside it.
    this.texture.dispose();
    this.context.setTransform(this.dpr,0,0,this.dpr,0,0);
    this.material.uniforms.uResolution.value.set(this.width,this.height);this.previous={x:-1000,y:-1000};
  }
  update(dt:number,time:number,progress:number,pointer:{x:number;y:number},reduced:boolean):void{
    const rect=this.canvas.getBoundingClientRect(),mx=pointer.x-rect.left,my=pointer.y-rect.top;
    const inside=mx>0&&mx<this.width&&my>0&&my<this.height;
    const elapsed=Math.min(dt,.1)*60;
    const substeps=Math.max(1,Math.ceil(elapsed)),step=elapsed/substeps;
    const vx=this.previous.x<-900?0:THREE.MathUtils.clamp((mx-this.previous.x)/Math.max(elapsed,.1),-35,35);
    const vy=this.previous.y<-900?0:THREE.MathUtils.clamp((my-this.previous.y)/Math.max(elapsed,.1),-35,35);
    this.previous={x:mx,y:my};
    const reach=this.width<600?62:100;
    let displacement=0,peak=0;
    for(const p of this.particles){
      for(let iteration=0;iteration<substeps;iteration++){
      const dx=p.x-mx,dy=p.y-my,d=Math.hypot(dx,dy),influence=inside&&!reduced?Math.max(0,1-d/reach)**2:0;
      const distance=Math.max(d,1);
      // Viscous drag carries the actual letter material with the mouse; curl
      // peels off rivulets and radial pressure breaks them into droplets.
      const fx=(p.ax-p.x)*.018+influence*(dx/distance*2.8-dy/distance*1.5+vx*.65);
      const fy=(p.ay-p.y)*.018+influence*(dy/distance*2.8+dx/distance*1.5+vy*.65);
      p.vx=(p.vx+fx*step)*Math.pow(.89,step);p.vy=(p.vy+fy*step)*Math.pow(.89,step);
      p.x+=p.vx*step;p.y+=p.vy*step;
      if(influence===0&&Math.hypot(p.x-p.ax,p.y-p.ay)<.4&&Math.hypot(p.vx,p.vy)<.15){p.x=p.ax;p.y=p.ay;p.vx=0;p.vy=0;}
      }
      if(reduced){p.x=p.ax;p.y=p.ay;p.vx=0;p.vy=0;}
      const offset=Math.hypot(p.x-p.ax,p.y-p.ay);displacement+=offset;peak=Math.max(peak,offset);
    }
    const g=this.context;g.clearRect(0,0,this.width,this.height);
    const fluidMix=smooth(.15,3,peak);
    if(fluidMix<1){g.globalAlpha=1-fluidMix;g.drawImage(this.source,0,0,this.width,this.height);}
    if(fluidMix>0){
      g.globalAlpha=fluidMix;g.fillStyle='white';g.filter='blur(.65px)';g.beginPath();
      for(const p of this.particles){g.moveTo(p.x+p.radius,p.y);g.arc(p.x,p.y,p.radius,0,Math.PI*2);}
      g.fill();g.filter='none';
    }
    g.globalAlpha=1;this.texture.needsUpdate=true;
    this.material.uniforms.uTime.value=reduced?0:time;this.material.uniforms.uDispersion.value=smooth(.04,.23,progress);
    this.canvas.dataset.liquidEnergy=(displacement/Math.max(1,this.particles.length)/20).toFixed(3);
    if(progress<.24)this.renderer.render(this.scene,this.camera);
  }
  dispose():void{this.texture.dispose();this.material.dispose();this.mesh.geometry.dispose();this.renderer.dispose();}
}
