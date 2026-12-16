// The photos are shown as they are. Everything here is light, or moves the whole figure; nothing reshapes the face.
export const portraitVertex = /* glsl */`
varying vec2 vUv;
uniform float uTime, uBreathingAmplitude;
void main(){vUv=uv;vec3 p=position;p.y+=sin(uTime*1.3)*uBreathingAmplitude*uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
export const portraitFragment = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D uTextureCurrent,uTextureNext;
uniform vec2 uMouse,uZoomFocalPoint;
uniform vec3 uFaceCurrent,uFaceNext,uWarm,uCool;
uniform float uBlend,uRimLightIntensity,uDissolve,uWarp;
// During a change of look both photos travel together from one head position to the other. At rest (uBlend 0 or 1) the photo is untouched.
vec2 follow(vec2 uv,vec3 own){
 vec3 face=mix(uFaceCurrent,uFaceNext,uBlend);
 return mix(uv,own.xy+(uv-face.xy)*own.z/face.z,smoothstep(.2,.36,uv.y));
}
vec4 photo(sampler2D map,vec2 uv,float blur){vec4 c=texture2D(map,uv,blur);return vec4(c.rgb*c.a,c.a);}
vec4 portrait(vec2 uv,float blur){return mix(photo(uTextureCurrent,follow(uv,uFaceCurrent),blur),photo(uTextureNext,follow(uv,uFaceNext),blur),uBlend);}
void main(){
 vec2 uv=vUv,radial=uv-uZoomFocalPoint;uv+=radial*dot(radial,radial)*uWarp;
 uv=clamp(uv,vec2(.001),vec2(.999));
 vec4 color=portrait(uv,0.);
 float split=uWarp*.004*dot(radial,radial);
 color.r=mix(color.r,portrait(uv+vec2(split,0.),0.).r,uWarp);
 color.b=mix(color.b,portrait(uv-vec2(split,0.),0.).b,uWarp);
 // The room's light leans a little toward the pointer.
 color.rgb*=1.12+.07*dot(uMouse,(uv-vec2(.51,.6))*2.);
 // Light from behind catches the outline: warm on the left, violet on the right.
 float open=1.-portrait(uv,5.).a,near=1.-portrait(uv,3.).a;
 float rim=(open*open*.35+near*near*1.1)*color.a*uRimLightIntensity*smoothstep(.02,.4,uv.y);
 vec3 glow=mix(uWarm,uCool,smoothstep(.36,.66,uv.x));
 float grain=dot(color.rgb/max(color.a,.001),vec3(.3,.59,.11));
 color.rgb+=glow*rim*(.04+1.6*grain);
 // The figure sinks into the dark at the foot of the page, under the button and its caption.
 color.rgb*=mix(.05,1.,smoothstep(-.04,.4,uv.y));
 color*=1.-uDissolve;
 gl_FragColor=color;
}`;
/** Two soft lamps behind the figure. */
export const backlightFragment = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform vec2 uMouse;
uniform vec3 uWarm,uCool;
uniform float uTime,uStrength,uAspect;
float lamp(vec2 p,vec2 at,float size){float d=length((p-at)/size);return exp(-d*d*1.6)+.1*exp(-d*1.5);}
void main(){
 vec2 p=(vUv-.5)*vec2(uAspect,1.)*2.;
 float breathe=.5+.5*sin(uTime*.45);
 vec3 c=uWarm*lamp(p,vec2(-.2,.05)+uMouse*.05,.27)*(.92+.08*breathe);
 c+=uCool*lamp(p,vec2(.21,.02)+uMouse*.035,.29)*(1.1-.08*breathe);
 c+=mix(uWarm,uCool,.4)*lamp(p,vec2(.02,.14),.24)*.55;
 vec2 edge=smoothstep(vec2(0.),vec2(.22),vUv)*(1.-smoothstep(vec2(.78),vec2(1.),vUv));
 gl_FragColor=vec4(c*edge.x*edge.y*uStrength,1.);
}`;
export const backlightVertex = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
export const atmosphereShader = {
 uniforms:{tDiffuse:{value:null},uTime:{value:0},uGrain:{value:.0022}},
 vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader: `uniform sampler2D tDiffuse;uniform float uTime,uGrain;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);float grain=fract(sin(dot(vUv+fract(uTime),vec2(12.9898,78.233)))*43758.5453)-.5;float vignette=(1.-smoothstep(.2,.85,length(vUv-.5)));c.rgb*=.78+.22*vignette;c.rgb+=vec3(.00152,.00121,.00243)+grain*uGrain;gl_FragColor=vec4(c.rgb,1.);}`
};
