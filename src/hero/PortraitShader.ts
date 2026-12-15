export const portraitVertex = /* glsl */`
varying vec2 vUv;
uniform float uTime, uBreathingAmplitude;
uniform vec2 uMouse;
void main(){vUv=uv;vec3 p=position;float torso=1.-smoothstep(.15,.45,uv.y);p.x*=1.+sin(uTime*1.3)*uBreathingAmplitude*torso;p.y+=sin(uTime*1.3)*uBreathingAmplitude*torso;p.x+=sin(uTime*.43)*.002;p.x+=uMouse.x*.035*smoothstep(.3,.6,uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
export const portraitFragment = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D uTextureCurrent,uTextureNext,uDepth;
uniform vec2 uMouse,uDepthTexel,uZoomFocalPoint;
uniform float uBlend,uParallaxStrength,uRimLightIntensity,uZoom,uDissolve,uWarp,uTime;
vec4 portrait(vec2 uv){return mix(texture2D(uTextureCurrent,uv),texture2D(uTextureNext,uv),uBlend);}
void main(){
 vec2 uv=uZoomFocalPoint+(vUv-uZoomFocalPoint)/uZoom;
 vec2 radial=uv-uZoomFocalPoint;uv+=radial*dot(radial,radial)*uWarp;
 float depth=texture2D(uDepth,uv).r;
 vec2 edge=smoothstep(vec2(0.),vec2(.07),uv)*(1.-smoothstep(vec2(.93),vec2(1.),uv));
 // Ease displacement to zero across the silhouette boundary to avoid doubled edges.
 float silhouette=min(portrait(uv).a,min(min(portrait(uv+vec2(.03,0.)).a,portrait(uv-vec2(.03,0.)).a),min(portrait(uv+vec2(0.,.03)).a,portrait(uv-vec2(0.,.03)).a)));
 uv+=(depth-.5)*uMouse*uParallaxStrength*edge.x*edge.y*smoothstep(0.,1.,silhouette);
 uv+=sin(uv.yx*14.+uTime)*.0015*sin(uBlend*3.14159);
 uv=clamp(uv,vec2(.001),vec2(.999));
 float dx=texture2D(uDepth,uv+vec2(uDepthTexel.x,0.)).r-texture2D(uDepth,uv-vec2(uDepthTexel.x,0.)).r;
 float dy=texture2D(uDepth,uv+vec2(0.,uDepthTexel.y)).r-texture2D(uDepth,uv-vec2(0.,uDepthTexel.y)).r;
 vec3 normal=normalize(vec3(-dx*35.,-dy*35.,1.));
 vec3 light=normalize(vec3(uMouse*.8+vec2(-.5,.6),1.));
 float key=max(dot(normal,light),0.);
 float rim=pow(1.-max(normal.z,0.),2.)*uRimLightIntensity;
 vec4 color=portrait(uv);
 vec4 blur=portrait(uv+radial*uWarp*.025);
 color=mix(color,blur,uWarp*.2);
 float split=uWarp*.004*dot(radial,radial);
 color.r=mix(color.r,portrait(uv+vec2(split,0.)).r,uWarp);
 color.b=mix(color.b,portrait(uv-vec2(split,0.)).b,uWarp);
 color.rgb*=.78+key*.28;color.rgb+=vec3(.3,.23,.19)*rim;
 float fringe=(1.-smoothstep(.05,.85,color.a));
 color.rgb=mix(color.rgb,vec3(.0196,.0157,.0314),fringe*.75);
 color.a*=1.-uDissolve;color.rgb*=color.a;
 gl_FragColor=color;
}`;
export const atmosphereShader = {
 uniforms:{tDiffuse:{value:null},uTime:{value:0},uGrain:{value:.0008}},
 vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader: `uniform sampler2D tDiffuse;uniform float uTime,uGrain;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);float grain=fract(sin(dot(vUv+fract(uTime),vec2(12.9898,78.233)))*43758.5453)-.5;float vignette=(1.-smoothstep(.2,.85,length(vUv-.5)));c.rgb*=.78+.22*vignette;c.rgb+=vec3(.00152,.00121,.00243)+grain*uGrain;gl_FragColor=vec4(c.rgb,1.);}`
};
