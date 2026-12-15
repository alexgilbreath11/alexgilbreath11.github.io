export const eyeVertex=/* glsl */`
varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
export const eyeFragment=/* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D uOpen,uClosed,uSclera;
uniform vec2 uViewport,uImageSize,uGaze;
uniform float uBlink,uPupil,uTime,uExposure,uGazeStrength,uDetail;
const vec2 center=vec2(.499,.5195);
const float aspect=1.5;
vec2 lids(float x){
 float t=clamp((x-.055)/.89,0.,1.);
 float arch=pow(max(0.,sin(t*3.14159265)),.86);
 float seam=.354+.085*t;
 return vec2(seam-.137*arch,seam+.325*arch);
}
float aperture(vec2 uv){
 vec2 edge=lids(uv.x);
 return smoothstep(.003,.025,uv.y-edge.x)*(1.-smoothstep(-.025,-.003,uv.y-edge.y))*smoothstep(.055,.09,uv.x)*(1.-smoothstep(.91,.945,uv.x));
}
vec3 sampleEye(vec2 uv){return texture2D(uOpen,clamp(uv,vec2(.001),vec2(.999))).rgb;}
void main(){
 vec2 uv=(vUv-.5)*uViewport/uImageSize+.5;
 if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.)))){gl_FragColor=vec4(.01176,.01176,.01176,1.);return;}
 float opening=aperture(uv);
 vec2 gaze=uGaze*vec2(.068,.034)*uGazeStrength;
 vec2 irisPosition=center+gaze;
 vec2 local=(uv-irisPosition)*vec2(aspect,1.);
 local/=vec2(cos(uGaze.x*.24),cos(uGaze.y*.18));
 float r=length(local);
 float irisMask=1.-smoothstep(.244,.265,r);
 // The limbus stays anchored while radial fiber redistribution changes the pupil.
 float pupilWarp=(1.-smoothstep(.075,.245,r))*(1.-1./uPupil);
 vec2 fiber=local*(1.-pupilWarp);
 vec2 source=center+fiber/vec2(aspect,1.);
 // The source's upper rim is hidden by the lid. Reconstruct that small arc from
 // lower-iris tissue so looking down never reveals a baked-in eyelash.
 vec2 lowerSource=center+vec2(fiber.x,-abs(fiber.y))/vec2(aspect,1.);
 vec3 irisColor=mix(sampleEye(source),sampleEye(lowerSource)*.52,smoothstep(.115,.175,fiber.y));
 vec2 texel=vec2(1./1536.,1./1024.);
 vec3 softened=(sampleEye(source+texel)+sampleEye(source-texel))*.5;
 irisColor+=clamp(irisColor-softened,vec3(-.04),vec3(.04))*uDetail*(1.-smoothstep(.1,.17,fiber.y));
 vec3 white=texture2D(uSclera,uv).rgb;
 vec3 globe=mix(white,irisColor,irisMask);
 // Specular reflection tracks the corneal dome more slowly than the iris below it.
 vec2 glint=uv-(center+vec2(-.077,.067)+gaze*.35);
 float spec=exp(-dot(glint*vec2(aspect,1.),glint*vec2(aspect,1.))*95000.);
 globe+=vec3(.85,.91,1.)*spec*.13;
 float upper=lids(uv.x).y;
 globe*=1.-.12*exp(-max(0.,upper-uv.y)*26.)*(1.+uGaze.y*.3);
 vec3 color=mix(sampleEye(uv),globe,opening);
 // Bring actual lid skin down across the globe, then use the matching closed endpoint.
 vec2 boundary=lids(uv.x);
 float seam=mix(boundary.x,boundary.y,.18);
 float top=mix(boundary.y,seam,uBlink);
 float bottom=mix(boundary.x,seam,uBlink);
 float lidZone=smoothstep(.045,.12,uv.x)*(1.-smoothstep(.89,.96,uv.x));
 float upperCover=smoothstep(top-.004,top+.004,uv.y)*lidZone;
 float lowerCover=(1.-smoothstep(bottom-.004,bottom+.004,uv.y))*lidZone;
 vec2 upperUV=uv;
 upperUV.y=boundary.y+(uv.y-top)*(.96-boundary.y)/max(.02,.96-top);
 vec2 lowerUV=uv;
 lowerUV.y=boundary.x-(bottom-uv.y)*(boundary.x-.04)/max(.02,bottom-.04);
 float closure=smoothstep(.0,.12,uBlink);
 color=mix(color,sampleEye(upperUV),upperCover*closure);
 color=mix(color,sampleEye(lowerUV),lowerCover*closure);
 vec3 closed=texture2D(uClosed,uv).rgb;
 color=mix(color,closed,smoothstep(.58,.98,uBlink));
 // Preserve the full eye and lashes, feather only the surrounding skin into darkness.
 vec2 oval=(uv-vec2(.5,.51))/vec2(.59,.48);
 float surround=1.-smoothstep(.65,1.18,length(oval));
 float border=smoothstep(0.,.045,uv.x)*(1.-smoothstep(.955,1.,uv.x))*smoothstep(0.,.14,uv.y)*(1.-smoothstep(.88,1.,uv.y));
 float illumination=.72+.28*exp(-dot((uv-center)*vec2(1.2,1.),(uv-center)*vec2(1.2,1.))*4.);
 color*=uExposure*illumination;
 color=mix(vec3(.00091),color,surround*border);
 gl_FragColor=vec4(max(vec3(0.),color),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`;
