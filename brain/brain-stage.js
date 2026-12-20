import * as THREE from 'https://unpkg.com/three@0.184.0/build/three.module.js';
import {NeuralReveal,revealGLSL} from './neural-reveal.js';
import {buildCortex} from './cortex.js';

/* ---------- 3D value noise (gradient/Perlin) ---------- */
const P = new Uint8Array(512);
(() => {
  const p = Array.from({ length: 256 }, (_, i) => i);
  let s = 1337;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 255; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
})();
const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
function grad(h, x, y, z) {
  switch (h & 15) {
    case 0: return x + y; case 1: return -x + y; case 2: return x - y; case 3: return -x - y;
    case 4: return x + z; case 5: return -x + z; case 6: return x - z; case 7: return -x - z;
    case 8: return y + z; case 9: return -y + z; case 10: return y - z; case 11: return -y - z;
    case 12: return y + x; case 13: return -y + z; case 14: return y - x; default: return -y - z;
  }
}
function noise(x, y, z) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
  x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
  const u = fade(x), v = fade(y), w = fade(z);
  const A = P[X] + Y, AA = P[A] + Z, AB = P[A + 1] + Z;
  const B = P[X + 1] + Y, BA = P[B] + Z, BB = P[B + 1] + Z;
  const lerp = (t, a, b) => a + t * (b - a);
  return lerp(w,
    lerp(v, lerp(u, grad(P[AA], x, y, z), grad(P[BA], x - 1, y, z)),
      lerp(u, grad(P[AB], x, y - 1, z), grad(P[BB], x - 1, y - 1, z))),
    lerp(v, lerp(u, grad(P[AA + 1], x, y, z - 1), grad(P[BA + 1], x - 1, y, z - 1)),
      lerp(u, grad(P[AB + 1], x, y - 1, z - 1), grad(P[BB + 1], x - 1, y - 1, z - 1))));
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

/* ---------- anatomy ---------- */
const REGIONS = [
  { id: 'frontal', label: 'Frontal lobe', anchor: [0.52, 0.26, 0.66], core: '#e0aa9b' },
  { id: 'parietal', label: 'Parietal lobe', anchor: [0.40, 0.60, -0.14], core: '#d9a192' },
  { id: 'temporal', label: 'Temporal lobe', anchor: [0.66, -0.34, 0.10], core: '#cf9486' },
  { id: 'occipital', label: 'Occipital lobe', anchor: [0.34, 0.16, -0.86], core: '#cd9385' },
  { id: 'cerebellum', label: 'Cerebellum', anchor: [0.24, -0.44, -0.86], core: '#af7663' }
];
const RINDEX = {}; REGIONS.forEach((r, i) => (RINDEX[r.id] = i));

function regionOf(c) {
  const j = 0.055 * noise(c.x * 2.3, c.y * 2.3, c.z * 2.3);
  if (c.y < -0.16 + j && c.z > -0.42 && Math.abs(c.x) > 0.20) return 'temporal';
  if (c.z > 0.28 + j) return 'frontal';
  if (c.z < -0.46 + j) return 'occipital';
  if (c.y > -0.02 + j) return 'parietal';
  return 'temporal';
}

const TISSUE_VERT = `
  attribute float aSulc;
  varying vec3 vN; varying vec3 vV; varying float vS; varying vec3 vP; varying vec3 vViewP;
  void main(){
    vec4 mv = modelViewMatrix * vec4(position,1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    vS = aSulc; vP = position; vViewP=mv.xyz;
    gl_Position = projectionMatrix * mv;
  }`;
const TISSUE_FRAG = `
  ${revealGLSL}
  uniform vec3 uBase,uAccent,cF,cP,cT,cO;
  uniform vec4 uLobeGlow,uLobeDim;
  uniform float uGlow,uBoost,uDim,uDimTo,uLobes;
  varying vec3 vN,vV,vP,vViewP; varying float vS;
  float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
  float tissueNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
  void main(){
    vec3 N=normalize(vN),V=normalize(vV);
    float wob=.035*sin(vP.y*7.+vP.x*5.);
    float aT=(1.-smoothstep(-.20,-.12,vP.y+wob))*smoothstep(-.48,-.40,vP.z)*smoothstep(.16,.24,abs(vP.x));
    float wF=smoothstep(.26,.33,vP.z+wob),wO=1.-smoothstep(-.50,-.42,vP.z+wob);
    float aF=wF*(1.-aT),aO=wO*(1.-aT)*(1.-wF),aP=max(0.,1.-aT-aF-aO);
    vec3 lobe=(cF*aF+cP*aP+cT*aT+cO*aO)/max(.0001,aF+aP+aT+aO);
    vec3 tint=mix(uBase,lobe,uLobes);
    // Blend by position rather than by mesh, so the edge of a chosen lobe is soft.
    vec4 share=vec4(aF,aP,aT,aO)/max(.0001,aF+aP+aT+aO);
    float glow=uLobes<.5?uGlow:dot(share,uLobeGlow),dimmed=uLobes<.5?uDim:dot(share,uLobeDim);
    float mottling=tissueNoise(vP*17.);
    float fine=tissueNoise(vP*95.);
    // Object-space detail stays fixed to the tissue during rotation.
    float grain=tissueNoise(vP*245.);
    float fibers=tissueNoise(vP*vec3(47.,80.,32.)+mottling);
    float microHeight=fine*.0016+grain*.00058+fibers*.0026;
    vec3 q0=dFdx(vViewP),q1=dFdy(vViewP),R1=cross(q1,N),R2=cross(N,q0);
    float det=dot(q0,R1);
    N=normalize(abs(det)*N-sign(det)*(dFdx(microHeight)*R1+dFdy(microHeight)*R2));
    float groove=smoothstep(.16,.92,vS);
    float ao=mix(1.,.2,groove);
    vec3 base=tint*mix(.74,1.15,mottling)*mix(.89,1.1,fine);
    base*=mix(vec3(.93,.72,.71),vec3(1.07,1.09,1.04),fibers);
    // Narrow vessels with finer tributaries, fading in and out beneath the surface.
    vec3 path=vP*7.5+vec3(fibers*.09,mottling*.62,fine*.06);
    float vessel=abs(tissueNoise(path)-.5);
    float branch=abs(tissueNoise(path*2.3+13.)-.5);
    float trunk=(1.-smoothstep(.004,.026,vessel))*smoothstep(.28,.68,mottling);
    float capillary=(1.-smoothstep(.002,.034,branch))*(1.-smoothstep(.02,.19,vessel));
    base=mix(base,base*vec3(.66,.19,.23),.68*trunk+.35*capillary);
    base=mix(base,base*vec3(.62,.26,.24),groove*.8);
    // Warm wrapped diffuse approximates shallow subsurface tissue scattering.
    vec3 key=normalize(vec3(-.45,.70,.62)),fill=normalize(vec3(.72,.1,.45));
    float diffuse=max(dot(N,key),0.);
    float wrap=pow(max(0.,(dot(N,key)+.45)/1.45),2.);
    vec3 color=base*(.13+.78*diffuse+.15*max(dot(N,fill),0.))*ao;
    color+=base*vec3(1.,.63,.55)*wrap*.15*(1.-groove*.6);
    // Broad moist highlight, with small-scale roughness variation rather than plastic glare.
    vec3 H=normalize(key+V);float NoH=max(dot(N,H),0.);
    float roughness=mix(.35,.51,fine);float a2=pow(roughness,4.);
    float denom=NoH*NoH*(a2-1.)+1.;
    float distribution=a2/(3.14159*denom*denom+.0001);
    float fresnel=.028+.972*pow(1.-max(dot(H,V),0.),5.);
    color+=vec3(1.,.91,.85)*distribution*fresnel*.35*diffuse*ao;
    float rim=pow(1.-max(dot(N,V),0.),3.);
    color+=(base*.12+vec3(.10,.13,.20)*max(0.,dot(N,normalize(vec3(.8,.3,-.5)))))*rim*(1.-groove*.8);
    color=mix(color,color*1.16+uAccent*.03,glow);
    color*=1.+.04*uBoost;color*=1.-uDimTo*dimmed;
    float reveal=revealMask();
    // the network lies on the cortex, so the tissue only dims a little beneath it
    color=mix(color,color*.5,reveal*.8);
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

class BrainStage extends HTMLElement {
  connectedCallback() {
    if (this._up) return; this._up = true;
    this.style.display = 'block'; this.style.position = 'absolute';
    this.style.inset = '0'; this.style.width = '100%'; this.style.height = '100%';
    this._paused = false; this._hover = null; this._selected = null;
    this._spin = 0.16; this._spinNow = 0.16; this._boost = 0; this._mx = 0; this._my = 0;
    this._lastMotion=-Infinity;this._reveal=0;this._motionPoint=null;
    this._reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this._init();
  }

  _init() {
    const w = this.clientWidth || 800, h = this.clientHeight || 600;
    const renderer = this._renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.setClearAlpha(0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    Object.assign(renderer.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' });
    this.appendChild(renderer.domElement);

    const scene = this._scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffe9db, 0x30252b, 1.2));
    const tissueKey = new THREE.DirectionalLight(0xffeee2, 2.1);tissueKey.position.set(-3,5,4);scene.add(tissueKey);
    const cam = this._cam = new THREE.PerspectiveCamera(32, w / h, 0.1, 40);
    cam.position.set(0.15, 0.16, 3.9);
    cam.lookAt(0, -0.03, 0);

    const root = this._root = new THREE.Group();
    const brain = this._brain = new THREE.Group();
    root.add(brain); scene.add(root);
    root.rotation.set(-0.06, -1.32, 0);

    this._dimTo = { value: 0.05 };
    this._lobeGlow = { value: new THREE.Vector4() }; this._lobeDim = { value: new THREE.Vector4() };
    const CORES = {};
    REGIONS.forEach(r => (CORES[r.id] = r.core));
    CORES.stem = '#b89989';
    const FILLS = { frontal: 0.17, parietal: 0.145, temporal: 0.115, occipital: 0.09, cerebellum: 0.09 };
    this._revealUniforms={uReveal:{value:0},uRevealPointer:{value:new THREE.Vector2(-10000,-10000)},uRevealResolution:{value:new THREE.Vector2(w,h)}};
    const mkMat = (lobeId = -1, baseHex = '#5980a6') => new THREE.ShaderMaterial({
      uniforms: {
        ...this._revealUniforms,
        uBase: { value: new THREE.Color(baseHex) }, uAccent: { value: new THREE.Color('#9dc2e0') },
        uGlow: { value: 0 }, uBoost: { value: 0 }, uDim: { value: 0 }, uDimTo: this._dimTo, uLobeGlow: this._lobeGlow, uLobeDim: this._lobeDim,
        cF: { value: new THREE.Color(CORES.frontal) }, cP: { value: new THREE.Color(CORES.parietal) },
        cT: { value: new THREE.Color(CORES.temporal) }, cO: { value: new THREE.Color(CORES.occipital) },
        uLobes: { value: lobeId >= 0 ? 1 : 0 }
      },
      vertexShader: TISSUE_VERT, fragmentShader: TISSUE_FRAG,
      side: THREE.FrontSide, transparent: false, depthWrite: true
    });

    /* ---- cerebrum, split into anatomical regions ---- */
    const { geometry: cortex, surface: cerebrum } = buildCortex();
    const v = new THREE.Vector3(), ctr = new THREE.Vector3();
    // One shared set of vertices; each lobe only owns its triangles, so no seams open between them.
    const cp = cortex.attributes.position, faces = cortex.index.array;
    const buckets = {}; REGIONS.forEach(r => (buckets[r.id] = []));
    for (let i = 0; i < faces.length; i += 3) {
      ctr.set(0, 0, 0);
      for (let k = 0; k < 3; k++) ctr.add(v.fromBufferAttribute(cp, faces[i + k]));
      buckets[regionOf(ctr.multiplyScalar(1 / 3))].push(faces[i], faces[i + 1], faces[i + 2]);
    }
    this._regionMeshes = {};
    for (const r of REGIONS) {
      const own = buckets[r.id]; if (!own.length) continue;
      const g = new THREE.BufferGeometry();
      for (const name of ['position', 'normal', 'aSulc']) g.setAttribute(name, cortex.attributes[name]);
      g.setIndex(own);
      const m = new THREE.Mesh(g, mkMat(['frontal', 'parietal', 'temporal', 'occipital'].indexOf(r.id)));
      m.name = r.id; m.userData.region = r.id;
      brain.add(m); this._regionMeshes[r.id] = [m];
    }

    /* ---- cerebellum: foliated ellipsoid ---- */
    const cb = new THREE.SphereGeometry(1, 180, 130);
    const cbp = cb.attributes.position;
    const cbs = new Float32Array(cbp.count);
    for (let i = 0; i < cbp.count; i++) {
      v.set(cbp.getX(i), cbp.getY(i), cbp.getZ(i)).normalize();
      let x = v.x * 0.39, y = v.y * 0.22, z = v.z * 0.29;
      const len = Math.hypot(x, y, z);
      // horizontal foliation + vermis groove at the midline
      const phase = y * 180 + 3.2 * noise(x * 8, y * 5, z * 8);
      const fl = 1 - Math.pow(0.5 + 0.5 * Math.cos(phase), 0.45);
      let disp = 0.012 * (1 - fl) - 0.006 * fl;
      disp -= 0.022 * Math.exp(-Math.pow(x / 0.028, 2));
      const k = (len + disp) / len;
      cbp.setXYZ(i, x * k, y * k, z * k);
      cbs[i] = fl;
    }
    cb.setAttribute('aSulc', new THREE.Float32BufferAttribute(cbs, 1));
    cb.computeVertexNormals();
    const cbMesh = new THREE.Mesh(cb, mkMat(-1, CORES.cerebellum));
    cbMesh.position.set(0, -0.42, -0.58); cbMesh.rotation.x = 0.24;
    cbMesh.name = 'cerebellum'; cbMesh.userData.region = 'cerebellum';
    brain.add(cbMesh);
    this._regionMeshes.cerebellum = (this._regionMeshes.cerebellum || []).concat(cbMesh);

    /* ---- brainstem (pons + medulla), not selectable ---- */
    const stemMat = mkMat(-1, CORES.stem);
    const pons = new THREE.Mesh(new THREE.SphereGeometry(0.12, 48, 32), stemMat);
    pons.scale.set(0.8, 1.45, 0.85); pons.position.set(0, -0.34, -0.26);
    const med = new THREE.Mesh(new THREE.SphereGeometry(0.075, 40, 26), stemMat);
    med.scale.set(0.85, 1.7, 0.85); med.position.set(0, -0.52, -0.31);
    brain.add(pons, med);
    this._stemMat = stemMat;

    this._neuralReveal=new NeuralReveal(brain,this._revealUniforms,cerebrum);

    /* ---- interaction ---- */
    this._ray = new THREE.Raycaster();
    this._ndc = new THREE.Vector2(-2, -2);
    this._pick = Object.values(this._regionMeshes).flat();
    this._onMove = e => {
      if (e.isPrimary === false) return;
      if(this._motionPoint&&Math.hypot(e.clientX-this._motionPoint.x,e.clientY-this._motionPoint.y)>.5)this._lastMotion=performance.now();
      this._motionPoint={x:e.clientX,y:e.clientY};
      // A resting finger trembles: only start turning the brain once it clearly moves.
      const still = this._finger && Math.hypot(e.clientX - this._downX, e.clientY - this._downY) < 10 && !this._dragDistance;
      if (this._dragging && !still) {
        const dx = e.clientX - this._lastX, dy = e.clientY - this._lastY;
        this._dragDistance += Math.abs(dx) + Math.abs(dy);
        this._aim = undefined; this._root.rotation.y += dx * 0.006;
        this._tilt = clamp((this._tilt || 0) + dy * 0.004, -0.65, 0.65);
        this._lastX = e.clientX; this._lastY = e.clientY;
      }
      const r = this.getBoundingClientRect();
      this._ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this._mx = (e.clientX - r.left) / r.width - 0.5;
      this._my = (e.clientY - r.top) / r.height - 0.5;
      this._cx = e.clientX; this._cy = e.clientY;
    };
    this._onLeave = () => { this._lastMotion=-Infinity;this._motionPoint=null;this._ndc.set(-2, -2); this._mx = this._my = 0; this._setHover(null); };
    this._onClick = e => {
      if (this._dragDistance > 5) return;
      this._onMove(e);
      const region = this._regionNear(e.clientX, e.clientY, this._finger ? [0, 10, 20] : [0]);
      // A lifted finger is not hovering over anything.
      if (this._finger) this._onLeave(); else this._setHover(region);
      if (region) this.selectRegion(region);
      else this.clearSelection();
    };
    renderer.domElement.style.touchAction = 'pan-y';
    this.addEventListener('pointerdown', e => {
      if (!e.isPrimary) return;
      this._finger = e.pointerType !== 'mouse'; this._downX = e.clientX; this._downY = e.clientY;
      this._dragging = true; this._dragDistance = 0;
      this._lastX = e.clientX; this._lastY = e.clientY;
      this.setPointerCapture(e.pointerId);
      if (this._finger) this._onMove(e); // light up the region under the finger at once
    });
    const endDrag = () => { this._dragging = false; };
    this.addEventListener('pointerup', endDrag);
    this.addEventListener('pointercancel', endDrag);
    this.addEventListener('pointermove', this._onMove);
    this.addEventListener('pointerleave', this._onLeave);
    this.addEventListener('click', this._onClick);

    this._ro = new ResizeObserver(() => this._resize());
    this._ro.observe(this);
    this._buildLabels();
    this._resize();
    const controls = document.createElement('nav');
    controls.className = 'brain-controls';
    controls.dataset.keepout = '';
    controls.setAttribute('aria-label', 'Explore brain regions');
    for (const region of REGIONS) {
      const button = document.createElement('button');
      button.type = 'button'; button.textContent = region.label.replace(' lobe', ''); button.dataset.region = region.id;
      button.addEventListener('click', e => { e.stopPropagation(); this.selectRegion(region.id); });
      controls.appendChild(button);
    }
    const motion = document.createElement('button');
    motion.type = 'button'; motion.className = 'motion'; motion.textContent = 'Pause rotation';
    motion.addEventListener('click', e => {
      e.stopPropagation(); this._motionPaused = !this._motionPaused;
      motion.textContent = this._motionPaused ? 'Resume rotation' : 'Pause rotation';
    });
    controls.appendChild(motion);
    controls.addEventListener('pointerdown', e => e.stopPropagation());
    controls.addEventListener('pointermove', e => e.stopPropagation());
    this.appendChild(controls);

    // skip rendering while scrolled out of view (e.g. embedded above a long page) --
    // keeps the rAF loop alive so it resumes the instant this comes back into view
    this._visible = true;
    this._io = new IntersectionObserver(entries => { this._visible = entries[0].isIntersecting; }, { threshold: 0 });
    this._io.observe(this);

    this._clock = new THREE.Clock();
    this._loop = () => {
      this._raf = requestAnimationFrame(this._loop);
      if (this._visible && this.renderingEnabled !== false && !this.drivenExternally) this._frame();
    };
    this._loop();
  }

  _resize() {
    const w = this.clientWidth || 1, h = this.clientHeight || 1;
    this._renderer.setSize(w, h);
    this._cam.aspect = w / h; this._cam.updateProjectionMatrix();
    const s = Math.min(1, Math.max(0.62, w / 1200));
    this._root.scale.setScalar(Math.min(1, w / h * 1.12));
    this._renderer.getDrawingBufferSize(this._revealUniforms.uRevealResolution.value);
  }

  /** The region being shown: pointed at in the list, else chosen, else under the pointer. */
  _focused() { return this.preview || this._selected || this._hover; }

  /** The region at a point on screen, or the closest one within the given distances in pixels. */
  _regionNear(x, y, reaches) {
    const r = this.getBoundingClientRect(), at = new THREE.Vector2();
    for (const reach of reaches) for (let i = 0; i < (reach ? 8 : 1); i++) {
      const px = x + Math.cos(i * Math.PI / 4) * reach, py = y + Math.sin(i * Math.PI / 4) * reach;
      this._ray.setFromCamera(at.set((px - r.left) / r.width * 2 - 1, 1 - (py - r.top) / r.height * 2), this._cam);
      const hit = this._ray.intersectObjects(this._pick, false)[0];
      if (hit) return hit.object.userData.region;
    }
    return null;
  }

  _setHover(id) {
    if (this._hover === id) return;
    this._hover = id;
    this.style.cursor = id ? 'pointer' : 'default';
    const r = REGIONS.find(x => x.id === id);
    this.dispatchEvent(new CustomEvent('brain-hover', {
      detail: { id, label: r ? r.label : null, x: this._cx || 0, y: this._cy || 0 }
    }));
  }

  _buildLabels() {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = this._svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('style', 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible');
    this.appendChild(svg);
    this._labels = REGIONS.map(r => {
      const g = document.createElementNS(NS, 'g');
      const line = document.createElementNS(NS, 'polyline');
      line.setAttribute('fill', 'none');
      line.setAttribute('stroke', '#9dc2e0');
      line.setAttribute('stroke-width', '1');
      const dot = document.createElementNS(NS, 'circle');
      dot.setAttribute('r', '2');
      dot.setAttribute('fill', '#cfe4f5');
      const plate = document.createElementNS(NS, 'rect');
      plate.setAttribute('fill', '#0b0e11');
      plate.setAttribute('opacity', '0.72');
      plate.setAttribute('height', '17');
      const text = document.createElementNS(NS, 'text');
      text.setAttribute('fill', '#dce9f4');
      text.setAttribute('style', 'font-family:"Barlow Condensed",system-ui,sans-serif;font-size:13px;letter-spacing:.18em;text-transform:uppercase');
      text.textContent = r.label.toUpperCase();
      g.append(line, dot, plate, text);
      svg.appendChild(g);
      return { r, g, line, dot, plate, text, o: 0, w: r.label.length * 8.2 + 10, k: 0 };
    });
  }

  _keepOuts() {
    if (this._koFrame === undefined) this._koFrame = 0;
    if (this._koFrame-- <= 0) {
      this._koFrame = 8;
      const host = this.getBoundingClientRect();
      const w = host.width, h = host.height;
      const nodes = document.querySelectorAll('[data-keepout]');
      this._ko = Array.from(nodes).map(n => {
        const r = n.getBoundingClientRect();
        return { x0: r.left - host.left - 8, x1: r.right - host.left + 8, y0: r.top - host.top - 8, y1: r.bottom - host.top + 8 };
      });
      // page chrome: name block, nav, figure caption, readout (a host that frames the brain marks its own)
      if (!this.framing) this._ko.push(
        { x0: 0, x1: w * 0.30, y0: 0, y1: h * 0.40 },
        { x0: w * 0.60, x1: w, y0: 0, y1: h * 0.16 },
        { x0: 0, x1: w * 0.30, y0: h - 44, y1: h },
        { x0: w * 0.30, x1: w * 0.70, y0: h - 56, y1: h }
      );
    }
    return this._ko || [];
  }

  _updateLabels(dt) {
    if (!this._labels) return;
    // Too narrow for labels beside the brain; the region buttons name them instead.
    this._svg.style.display = this.framing && this.clientWidth <= 900 ? 'none' : '';
    if (this._svg.style.display) return;
    const w = this.clientWidth, h = this.clientHeight;
    // Labels grow with big screens, in step with the page's own type (1440 × 900 is 1×).
    const k = Math.min(2.2, Math.max(1, Math.min(innerWidth / 1440, innerHeight / 900)));
    const camPos = this._cam.position;
    const p = new THREE.Vector3(), nrm = new THREE.Vector3();
    const active = this._focused();
    for (const L of this._labels) {
      p.set(L.r.anchor[0], L.r.anchor[1], L.r.anchor[2]);
      nrm.copy(p).normalize().transformDirection(this._brain.matrixWorld);
      let toCamT = camPos.clone().sub(p.clone().applyMatrix4(this._brain.matrixWorld)).normalize();
      // mirror to whichever hemisphere currently faces the camera
      if (nrm.dot(toCamT) < 0.12) {
        p.x = -p.x;
        nrm.copy(p).normalize().transformDirection(this._brain.matrixWorld);
      }
      p.applyMatrix4(this._brain.matrixWorld);
      const toCam = camPos.clone().sub(p).normalize();
      const facing = nrm.dot(toCam);
      const want = facing > 0.10 && !(this.framing && L.blocked) ? 1 : 0;
      L.o += (want - L.o) * Math.min(1, dt * 5);
      const s = p.clone().project(this._cam);
      const sx = (s.x * 0.5 + 0.5) * w, sy = (-s.y * 0.5 + 0.5) * h;
      const cen = new THREE.Vector3().setFromMatrixPosition(this._brain.matrixWorld).project(this._cam);
      const cx = (cen.x * 0.5 + 0.5) * w, cy = (-cen.y * 0.5 + 0.5) * h;
      let dx = sx - cx, dy = sy - cy;
      const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      // Stand just outside the silhouette, so a label never sits on the tissue.
      const turn = this._root.rotation.y, unit = h * 0.447 * this._cam.zoom * this._root.scale.x;
      const out = 26 * k + unit / Math.hypot(dx / Math.hypot(1.02 * Math.sin(turn), 0.78 * Math.cos(turn)), dy / 0.72);
      let ex = cx + dx * out, ey = cy + dy * out;
      ey = clamp(ey, 104, h - 78);
      ex = clamp(ex, 96, w - 96);
      // keep out of the name block (top-left) and the nav (top-right)
      // keep clear of page chrome and the drifting photo frames
      const blocks = this._keepOuts();
      let side = ex >= cx ? 1 : -1;
      let blocked = false;
      if (blocks.length) {
        const plateW = L.w;
        const hits = (yy, sgn) => {
          const x0 = sgn > 0 ? ex + 32 * k : ex - 32 * k - plateW;
          const r0 = { x0, x1: x0 + plateW, y0: yy - 10 * k, y1: yy + 8 * k };
          return blocks.some(b => r0.x1 > b.x0 && r0.x0 < b.x1 && r0.y1 > b.y0 && r0.y0 < b.y1);
        };
        if (hits(ey, side)) {
          let found = false;
          for (const sgn of [side, -side]) {
            // In a framed view the other side is the brain itself: hide a background label rather than cover it.
            if (this.framing && sgn !== side && active !== L.r.id) break;
            for (const off of [0, 40, -40, 80, -80, 120, -120, 160, -160]) {
              const cand = clamp(ey + off, 104, h - 78);
              if (!hits(cand, sgn)) { ey = cand; side = sgn; found = true; break; }
            }
            if (found) break;
          }
          blocked = !found;
        }
      }
      L.blocked = blocked;
      if (blocked) L.o = Math.max(0, L.o - dt * 4);
      const right = side > 0;
      L.ey = (L.ey === undefined) ? ey : L.ey + (ey - L.ey) * Math.min(1, dt * 6);
      ey = L.ey;
      if (L.k !== k || !L.measured) {
        L.k = k;
        L.text.style.fontSize = (13 * k).toFixed(2) + 'px';
        L.plate.setAttribute('height', (17 * k).toFixed(1));
        // Measure the real text, so the plate fits whatever font actually loaded.
        let len = 0; try { len = L.text.getComputedTextLength(); } catch (e) { /* not laid out yet */ }
        L.measured = len > 0 && document.fonts.status === 'loaded';
        L.w = (len > 0 ? len : L.r.label.length * 8.2 * k) + 10 * k;
      }
      const tick = (right ? 30 : -30) * k;
      L.line.setAttribute('points', `${sx.toFixed(1)},${sy.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)} ${(ex + tick).toFixed(1)},${ey.toFixed(1)}`);
      L.dot.setAttribute('cx', sx.toFixed(1)); L.dot.setAttribute('cy', sy.toFixed(1));
      L.text.setAttribute('x', (ex + tick + (right ? 7 : -7) * k).toFixed(1));
      L.text.setAttribute('y', (ey + 4 * k).toFixed(1));
      L.text.setAttribute('text-anchor', right ? 'start' : 'end');
      const px0 = ex + tick + (right ? 7 : -7) * k;
      L.plate.setAttribute('x', (right ? px0 - 5 * k : px0 - L.w + 5 * k).toFixed(1));
      L.plate.setAttribute('y', (ey - 9 * k).toFixed(1));
      L.plate.setAttribute('width', L.w.toFixed(1));
      const on = active === L.r.id;
      L.g.setAttribute('opacity', (L.o * (active ? (on ? 1 : 0.30) : 0.78)).toFixed(3));
      L.line.setAttribute('stroke', on ? '#e9f3fb' : '#9dc2e0');
      L.text.setAttribute('fill', on ? '#ffffff' : '#dce9f4');
    }
  }

  _frame() {
    const dt = Math.min(0.05, this._clock.getDelta()), t = this._clock.elapsedTime;
    const journey = this._guest ? clamp(this.journey || 0, 0, 1) : 0;
    if (journey > 0) { this._ndc.set(-2, -2); this._lastMotion = -Infinity; this._dragging = false; this._setHover(null); }
    // hover pick
    if (this._ndc.x > -1.5) {
      this._ray.setFromCamera(this._ndc, this._cam);
      const hit = this._ray.intersectObjects(this._pick, false)[0];
      this._setHover(hit ? hit.object.userData.region : null);
    }
    const moving=performance.now()-this._lastMotion<180&&this._hover!==null;
    const targetReveal=moving?1:0;
    this._reveal+=(targetReveal-this._reveal)*(1-Math.exp(-dt*(moving?12:4.5)));
    if(this._reveal<.001)this._reveal=0;
    this._revealUniforms.uReveal.value=this._reveal;
    const resolution=this._revealUniforms.uRevealResolution.value;
    this._revealUniforms.uRevealPointer.value.set((this._ndc.x*.5+.5)*resolution.x,(this._ndc.y*.5+.5)*resolution.y);
    this._neuralReveal.update(t,this._reveal,this._reducedMotion);
    this.dataset.neuralReveal=this._reveal.toFixed(3);
    this.dataset.neuralMoving=String(moving);
    const idleSpin = (this._dragging || this._aim !== undefined || this._noSpin || this._motionPaused) ? 0 : 0.12;
    // pointer position steers the rotation: right/left spins about Y, top/bottom tilts about X
    const dz = v => (Math.abs(v) < 0.05 ? 0 : Math.sign(v) * (Math.abs(v) - 0.05) / 0.45);
    const steerY = 0;
    const steerX = 0;
    this._velY = (this._velY || 0) + ((idleSpin + steerY) - (this._velY || 0)) * Math.min(1, dt * 3.0);
    this._velX = (this._velX || 0) + (steerX - (this._velX || 0)) * Math.min(1, dt * 3.0);
    this._driftAmt = (this._driftAmt === undefined) ? 1 : this._driftAmt + ((this._paused ? 0 : 1) - this._driftAmt) * Math.min(1, dt * 1.8);
    const d = this._driftAmt;

    if (journey > 0) this._velY = 0;
    this._root.rotation.y += this._velY * dt;
    if (this._aim !== undefined) {
      const full = Math.PI * 2, turn = ((this._aim - this._root.rotation.y) % full + full * 1.5) % full - Math.PI;
      this._root.rotation.y += turn * (this._reducedMotion ? 1 : 1 - Math.exp(-dt * 3.2));
    }
    this._reframe(dt, journey);
    this._tilt = clamp((this._tilt || 0) + this._velX * dt, -0.72, 0.72);
    if (Math.abs(steerX) < 0.002) this._tilt += (0 - this._tilt) * Math.min(1, dt * 0.8);
    this._root.rotation.x = this._tilt - 0.06 + Math.sin(t * 0.47) * 0.035 * d;
    this._tz = (this._tz || 0) + ((Math.sin(t * 0.33) * 0.05 * d) - (this._tz || 0)) * Math.min(1, dt * 2.2);
    this._root.rotation.z = this._tz;
    this._brain.position.y = Math.sin(t * 0.62) * 0.035 * d;
    this._brain.position.x = Math.sin(t * 0.41 + 1.1) * 0.022 * d;

    const wantBoost = this._hover ? 1 : 0;
    this._boost += (wantBoost - this._boost) * Math.min(1, dt * 4.5);
    const active = this._focused();
    // A chosen region stands out clearly; passing over one only hints.
    this._dimTo.value += ((this._selected || this.preview ? 0.5 : 0.05) - this._dimTo.value) * Math.min(1, dt * 5);
    for (const r of REGIONS) {
      const on = r.id === active ? 1 : 0;
      const dim = active && !on ? 1 : 0;
      for (const m of (this._regionMeshes[r.id] || [])) {
        const u = m.material.uniforms;
        u.uGlow.value += (on - u.uGlow.value) * Math.min(1, dt * 5.5);
        u.uBoost.value = this._boost;
        u.uDim.value += (dim - u.uDim.value) * Math.min(1, dt * 4.0);
        const lobe = RINDEX[r.id];
        if (lobe < 4) { this._lobeGlow.value.setComponent(lobe, u.uGlow.value); this._lobeDim.value.setComponent(lobe, u.uDim.value); }
      }
    }
    this._stemMat.uniforms.uBoost.value = this._boost;
    this._stemMat.uniforms.uDim.value += ((active ? 1 : 0) - this._stemMat.uniforms.uDim.value) * Math.min(1, dt * 4);
    if (this._guest) this._travel(journey, t);
    this._renderer.render(this._scene, this._cam);
    if (journey > 0) this._restorePose();
    if (journey < 0.12) this._updateLabels(dt);
  }

  /* ---- optional guest: another organ sharing this scene and camera ---- */
  get renderer() { return this._renderer; }
  /** Draw one frame now; for hosts that set `drivenExternally` and run their own loop. */
  tick() { if (this._clock && this._visible && this.renderingEnabled !== false) this._frame(); }
  async host(object, update) {
    this._guest = { object, update }; object.visible = true; this._scene.add(object);
    // compile up front so the first scroll into the journey does not hitch
    update(this._cam, 0, 1);
    await this._renderer.compileAsync(this._scene, this._cam);
    object.traverse(o => { for (const m of [o.material].flat()) for (const k of ['map', 'bumpMap']) if (m && m[k]) this._renderer.initTexture(m[k]); });
    this._frameBrain();
  }
  /** Turn the nearer side of a region toward the camera, kept partly in profile so the brain still reads. */
  _aimAt(id) {
    const [x, , z] = REGIONS.find(r => r.id === id).anchor, full = Math.PI * 2;
    const turns = [1, -1].map(side => {
      const to = Math.atan2(-side * (x + 0.55), z);
      return ((to - this._root.rotation.y) % full + full * 1.5) % full - Math.PI;
    });
    this._aim = this._root.rotation.y + (Math.abs(turns[0]) < Math.abs(turns[1]) ? turns[0] : turns[1]);
  }
  /** `framing` (set by the host page) moves and scales the picture; it lets go as a journey starts,
      and `guestFraming` takes over where the journey ends. */
  _reframe(dt, journey) {
    if (!this.framing) return;
    const ease = this._reducedMotion ? 1 : 1 - Math.exp(-dt * 5), rest = this.guestFraming || { x: 0, y: 0, zoom: 1 };
    const now = this._framed || (this._framed = { ...this.framing }), end = this._guestFramed || (this._guestFramed = { ...rest });
    for (const key of ['x', 'y', 'zoom']) { now[key] += (this.framing[key] - now[key]) * ease; end[key] += (rest[key] - end[key]) * ease; }
    const w = this.clientWidth, h = this.clientHeight, hold = 1 - smooth(0, 0.16, journey), arrived = smooth(0.9, 1, journey), cam = this._cam;
    if (!w || !h) return;
    cam.zoom = 1 + (now.zoom - 1) * hold + (end.zoom - 1) * arrived;
    cam.setViewOffset(w, h, -(now.x * hold + end.x * arrived) * w, -(now.y * hold + end.y * arrived) * h, w, h);
  }
  _frameBrain() { this._cam.position.set(0.15, 0.16, 3.9); this._cam.lookAt(0, -0.03, 0); }
  _travel(journey, t) {
    const root = this._root, brain = this._brain;
    this._guest.object.visible = journey > 0; root.visible = true;
    if (journey !== this._shownJourney) {
      this._shownJourney = journey;
      const chrome = 1 - smooth(0, 0.07, journey);
      for (const el of [this._svg, this.querySelector('.brain-controls')]) {
        if (el) { el.style.opacity = chrome; el.style.visibility = chrome > 0 ? '' : 'hidden'; }
      }
    }
    if (journey === 0) { if (this._travelled) { this._travelled = false; this._frameBrain(); } return; }
    this._travelled = true;
    // ease out of the free spin into a left-facing profile, the side the optic nerve leaves from;
    // the live pose is put back after drawing so scrolling up resumes it untouched
    this._pose = { r: root.rotation.clone(), p: brain.position.clone() };
    const w = smooth(0, 0.2, journey), full = Math.PI * 2, profile = -Math.PI / 2 + 0.12;
    const turn = ((profile - root.rotation.y) % full + full * 1.5) % full - Math.PI;
    root.rotation.set(root.rotation.x * (1 - w), root.rotation.y + turn * w, root.rotation.z * (1 - w));
    brain.position.multiplyScalar(1 - w);
    root.visible = this._guest.update(this._cam, t, journey);
  }
  _restorePose() { this._root.rotation.copy(this._pose.r); this._brain.position.copy(this._pose.p); }

  /* ---- public API ---- */
  selectRegion(id) {
    if (!REGIONS.some(r => r.id === id)) return;
    if (this.aimAtSelection) this._aimAt(id);
    this._selected = id; this._paused = false; this._pauseT = this._clock.elapsedTime;
    this.dispatchEvent(new CustomEvent('brain-select', { detail: { id, label: REGIONS.find(r => r.id === id).label } }));
  }
  clearSelection() {
    if (!this._selected) return;
    this._selected = null; this._paused = false; this._aim = undefined;
    this.dispatchEvent(new CustomEvent('brain-select', { detail: { id: null, label: null } }));
  }
  get regions() { return REGIONS.slice(); }
  set autoSpin(v) { this._noSpin = !v; }
  get autoSpin() { return !this._noSpin; }

  disconnectedCallback() {
    cancelAnimationFrame(this._raf);
    this._ro && this._ro.disconnect();
    this._io && this._io.disconnect();
    this._neuralReveal?.dispose();
    const geometries=new Set(),materials=new Set();
    this._scene?.traverse(object=>{if(object.geometry)geometries.add(object.geometry);if(object.material)materials.add(object.material);});
    geometries.forEach(geometry=>geometry.dispose());materials.forEach(material=>material.dispose());
    this._renderer?.dispose();
  }
}
if (!customElements.get('brain-stage')) customElements.define('brain-stage', BrainStage);
