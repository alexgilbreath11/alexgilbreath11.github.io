/* Shared procedural anatomy for the standalone and combined portfolios. */
(() => {
class SpineAnatomy {
  makeBoneTexture(T) {
    const S=768,c=document.createElement('canvas');c.width=c.height=S;
    const g=c.getContext('2d');const bump=document.createElement('canvas');bump.width=bump.height=S;const bg=bump.getContext('2d');
    g.fillStyle='#f5f0e5';g.fillRect(0,0,S,S);bg.fillStyle='#888888';bg.fillRect(0,0,S,S);
    let seed=763;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<450;i++){
      const x=random()*S,y=random()*S,r=6+random()*45,gradient=g.createRadialGradient(x,y,0,x,y,r);
      gradient.addColorStop(0,'rgba(163,137,99,.065)');gradient.addColorStop(1,'rgba(163,137,99,0)');g.fillStyle=gradient;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
    }
    for(let i=0;i<9000;i++){
      const x=random()*S,y=random()*S,r=.25+random()*.7;
      g.fillStyle='rgba(142,120,93,.12)';g.beginPath();g.ellipse(x,y,r,r*1.4,random()*Math.PI,0,Math.PI*2);g.fill();
      bg.fillStyle='rgba(35,35,35,.26)';bg.beginPath();bg.arc(x,y,r,0,Math.PI*2);bg.fill();
    }
    const texture=new T.CanvasTexture(c),relief=new T.CanvasTexture(bump);
    for(const tex of [texture,relief]){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2,2);tex.anisotropy=4;}
    texture.encoding=T.sRGBEncoding;texture.userData.relief=relief;return texture;
  }

  makeDiscTexture(T) {
    const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
    g.fillStyle='#e9dfd3';g.fillRect(0,0,256,256);g.lineWidth=1;
    for(let y=0;y<256;y+=7){g.strokeStyle='rgba(133,111,95,.16)';g.beginPath();for(let x=0;x<=256;x+=4){const yy=y+Math.sin(x*.06+y*.1)*.9;if(x===0)g.moveTo(x,yy);else g.lineTo(x,yy);}g.stroke();}
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,1);t.encoding=T.sRGBEncoding;return t;
  }

  buildSpine(T) {
    this.spine = new T.Group();
    if(T.ColorManagement)T.ColorManagement.legacyMode=false;
    const bone = this.props.spineColor ?? '#e7ddc8';
    const opq = this.props.opacity ?? 1;

    const boneTex = this.makeBoneTexture(T);
    // matte bone with porous surface texture + subtle relief
    this.bodyMat = new T.MeshPhysicalMaterial({ color: new T.Color(bone), map: boneTex, bumpMap: boneTex.userData.relief, bumpScale: 0.006, roughness: 0.64, metalness: 0, clearcoat: 0.05, clearcoatRoughness: 0.6, transparent: opq < 1, opacity: opq });
    this.processMat = this.bodyMat;
    // one material per clickable region so each can glow independently
    this.regionMats = [0, 1, 2, 3, 4].map(() => this.bodyMat.clone());
    this.pickMat = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
    // pale pink cartilage discs
    const discTexture=SpineAnatomy.prototype.makeDiscTexture.call(this,T);
    this.discMat = new T.MeshPhysicalMaterial({color:0xe8ddd1,map:discTexture,bumpMap:discTexture,bumpScale:.003,roughness:.49,metalness:0,clearcoat:.12,clearcoatRoughness:.35,transparent:opq<1,opacity:opq});
    this.facetMat=new T.MeshPhysicalMaterial({color:0xe5dfd2,roughness:.37,metalness:0,clearcoat:.12,clearcoatRoughness:.35});
    this.discMats = [this.discMat];
    this.cordMat = new T.MeshStandardMaterial({ color: 0xe9dcc0, roughness: 0.6, metalness: 0.0 });
    this.haloMat = new T.MeshBasicMaterial({ visible: false });

    const N = 24;
    const nodes = [];
    let y=4.3;
    for(let i=0;i<N;i++){
      const t=i/(N-1),region=i<7?0:i<19?1:2;
      const height=region===0?.20+i*.008:region===1?.28+(i-7)*.006:.39+(i-19)*.014;
      const gap=region===0?.065:region===1?.075:.11;
      if(i>0)y-=(nodes[i-1].height+height)/2+gap;
      const r=region===0?.27+i*.016:region===1?.38+(i-7)*.014:.57+(i-19)*.033;
      // Separate cervical/lumbar lordotic curves and a thoracic kyphotic curve.
      const z=.38*Math.exp(-Math.pow((t-.13)/.15,2))-.56*Math.exp(-Math.pow((t-.55)/.23,2))+.43*Math.exp(-Math.pow((t-.94)/.16,2));
      nodes.push({y,z,r,t,height,gap,region});
    }
    this.spine.userData.anatomy={cervical:7,thoracic:12,lumbar:5};

    for (let i = 0; i < N; i++) {
      const n = nodes[i];
      const v = new T.Group();
      v.position.set(0, n.y, n.z);
      // tangent tilt
      const prev = nodes[Math.max(0, i - 1)], next = nodes[Math.min(N - 1, i + 1)];
      const dz = next.z - prev.z, dy = next.y - prev.y;
      v.rotation.x = -Math.atan2(dz, Math.abs(dy) || 1) * 0.85;

      this.curRegion = i < 7 ? 0 : i < 19 ? 1 : 2;
      this.curMat = this.regionMats[this.curRegion];
      if(i===0)SpineAnatomy.prototype.makeAtlas.call(this,T,v,n);
      else this.makeVertebra(T,v,n,i);
      v.name=i<7?'C'+(i+1):i<19?'T'+(i-6):'L'+(i-18);

      // invisible pick proxy covering the whole vertebra incl. processes
      const px = new T.Mesh(new T.SphereGeometry(n.r * 1.15 + 0.42, 10, 8), this.pickMat);
      px.position.set(0, 0, -n.r * 0.55);
      px.userData.region = this.curRegion;
      v.add(px); this.proxies.push(px);

      this.spine.add(v);

      // disc to next vertebra
      if (i > 0 && i < N - 1) {
        const nx = nodes[i + 1];
        const dm = this.discMats[i % this.discMats.length];
        const dr = (n.r + nx.r) / 2;
        const dprof = [[0.5,-0.5],[0.95,-0.5],[1.03,-0.32],[1.05,0],[1.03,0.32],[0.95,0.5],[0.5,0.5]]
          .map(p => new T.Vector2(Math.max(0.002, p[0] * dr), p[1] * nx.gap*.92));
        const disc = new T.Mesh(new T.LatheGeometry(dprof, 40), dm);
        disc.scale.z = 0.86;
        disc.position.set(0, (n.y + nx.y) / 2, (n.z + nx.z) / 2 + 0.05 * dr);
        disc.rotation.x = v.rotation.x;disc.name='intervertebral-disc';
        disc.castShadow = true; disc.receiveShadow = true;
        this.spine.add(disc);
      }
    }

    const last=nodes[N-1];
    const lumbosacralDisc=new T.Mesh(new T.CylinderGeometry(last.r*.92,last.r*.88,.105,48),this.discMat);lumbosacralDisc.scale.z=.8;lumbosacralDisc.position.set(0,last.y-last.height*.5-.055,last.z);lumbosacralDisc.rotation.x=.17;lumbosacralDisc.castShadow=true;lumbosacralDisc.receiveShadow=true;this.spine.add(lumbosacralDisc);
    this.makeSacrum(T, last);

    // spinal cord through the canal (offset behind bodies)
    const pts = nodes.map(n => new T.Vector3(0, n.y, n.z - n.r * 0.55));
    const curve = new T.CatmullRomCurve3(pts);
    this.cordMesh = new T.Mesh(new T.TubeGeometry(curve, 80, 0.075, 10, false), this.cordMat);
    this.spine.add(this.cordMesh);

    this.spine.position.y = 1.1;
    this.renderer.domElement.dataset.anatomy='regional-vertebrae';
    this.renderer.domElement.dataset.vertebrae='24';
    this.scene.add(this.spine);
  }

  // fused sacrum wedge + tapering coccyx, each its own clickable region
  makeSacrum(T, last) {
    const topY = last.y - last.height*.5 - .12, topZ = last.z;
    const sMat = this.regionMats[3];
    const sac = new T.Group();
    sac.position.set(0, topY - .78, topZ - .52);
    sac.rotation.x = 0.34;
    // A tapered sacrum with actual paired foramina through the bone.
    const shape=new T.Shape();shape.moveTo(-.68,.83);shape.bezierCurveTo(-.83,.62,-.63,.1,-.20,-.83);shape.quadraticCurveTo(0,-1.02,.20,-.83);shape.bezierCurveTo(.63,.1,.83,.62,.68,.83);shape.quadraticCurveTo(0,1.03,-.68,.83);
    for(let k=0;k<4;k++)for(const side of [-1,1]){const hole=new T.Path();hole.absellipse(side*(.38-k*.065),.51-k*.32,.07-k*.006,.09-k*.008,0,Math.PI*2,true);shape.holes.push(hole);}
    const geometry=new T.ExtrudeGeometry(shape,{depth:.32,bevelEnabled:true,bevelSegments:3,steps:2,bevelSize:.035,bevelThickness:.035,curveSegments:24});
    const positions=geometry.attributes.position;
    for(let i=0;i<positions.count;i++){const y=positions.getY(i);positions.setZ(i,positions.getZ(i)-.20+.23*(y+.25)*(y+.25));}
    geometry.computeVertexNormals();
    const wedge=new T.Mesh(geometry,sMat);wedge.castShadow=true;wedge.receiveShadow=true;wedge.name='sacrum-with-foramina';sac.add(wedge);
    for(let k=0;k<4;k++){
      const y=.36-k*.32,w=.25-k*.04;
      const ridge=new T.Mesh(this.tube(T,[[-w,y,.20],[0,y-.035,.24],[w,y,.20]],.023,18),sMat);ridge.castShadow=true;sac.add(ridge);
    }
    // alae — the wings that meet the pelvis
    for (const s of [-1, 1]) {
      const ala = new T.Mesh(new T.SphereGeometry(0.40, 16, 12), sMat);
      ala.scale.set(1.05, 0.44, 0.30);
      ala.position.set(s * 0.52, 0.50, -0.02);
      ala.castShadow = true; ala.receiveShadow = true; sac.add(ala);
    }
    const sPx = new T.Mesh(new T.SphereGeometry(1.15, 10, 8), this.pickMat);
    sPx.userData.region = 3; sac.add(sPx); this.proxies.push(sPx);
    this.spine.add(sac);

    // coccyx — four shrinking segments curving anteriorly
    const cMat = this.regionMats[4];
    const cx = new T.Group();
    // articulates directly with the sacrum's lower border
    cx.position.set(0, topY - 1.90, topZ - .75);
    for (let k = 0; k < 4; k++) {
      const rr = 0.235 - k * 0.040;
      const seg = new T.Mesh(new T.SphereGeometry(rr, 14, 10), cMat);
      seg.scale.set(1.1, 1.0, 0.66);
      seg.position.set(0, -k * 0.20, 0.05 + k * 0.07);
      seg.castShadow = true; seg.receiveShadow = true;
      cx.add(seg);
    }
    const cPx=new T.Mesh(new T.SphereGeometry(.5,10,8),this.pickMat);cPx.position.y=-.3;cPx.userData.region=4;cx.add(cPx);this.proxies.push(cPx);
    this.spine.add(cx);
  }

  makeAtlas(T,v,n) {
    const bone=this.curMat;
    const ring=new T.Mesh(new T.TorusGeometry(.29,.075,14,64),bone);ring.rotation.x=Math.PI/2;ring.scale.set(1.25,.95,1);ring.position.z=-.12;this.addBone(T,v,ring);
    for(const side of [-1,1]){
      const mass=new T.Mesh(new T.SphereGeometry(.13,24,18),bone);mass.scale.set(.85,1.1,1.4);mass.position.set(side*.3,0,-.1);this.addBone(T,v,mass);
      const facet=new T.Mesh(new T.SphereGeometry(.11,24,14),this.facetMat);facet.scale.set(.8,.22,1.3);facet.position.set(side*.3,.12,-.1);this.addBone(T,v,facet,true);
    }
  }

  // deterministic per-vertebra jitter so no two bones are identical
  jit(i, k) {
    const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
    return (x - Math.floor(x)) * 2 - 1;
  }

  tube(T, ptsArr, rad, seg) {
    const curve = new T.CatmullRomCurve3(ptsArr.map(p => new T.Vector3(p[0], p[1], p[2])));
    return new T.TubeGeometry(curve, seg || 20, rad, 12, false);
  }

  addBone(T, v, mesh, isProcess) {
    mesh.castShadow = true; mesh.receiveShadow = true;
    v.add(mesh);
    if (isProcess) this.processMeshes.push(mesh);
    return mesh;
  }

  makeVertebra(T, v, n, i) {
    const r = n.r, t = n.t, bh = n.height;
    const cervical=i<7,thoracic=i>=7&&i<19;
    const bone = this.curMat || this.bodyMat;
    const J = k => this.jit(i, k);

    // vertebral body — waisted drum, concave sides, flared endplate rims
    const prof = [
      [0,-0.46],[0.65,-0.47],[0.95,-0.50],[1.0,-0.43],[0.96,-0.30],
      [0.93,-0.15],[0.92,0],[0.93,0.15],[0.96,0.30],
      [1.0,0.43],[0.95,0.50],[0.65,0.47],[0,0.46]
    ];
    const pts = prof.map(p => new T.Vector2(Math.max(0.002, p[0] * r * (1 + J(1) * 0.03)), p[1] * bh));
    const body = this.addBone(T, v, new T.Mesh(new T.LatheGeometry(pts, 48), bone));
    body.scale.z = cervical?.82:thoracic?.9:.78; body.position.z = 0.05 * r;
    const surface=body.geometry.attributes.position;
    for(let k=0;k<surface.count;k++){
      const x=surface.getX(k),y=surface.getY(k),z=surface.getZ(k);
      const subtle=.004*Math.sin(x*21+i)*Math.sin(z*19+y*27);
      surface.setXYZ(k,x*(1+subtle),y,z+(z<0?.09*r*Math.exp(-x*x/(r*r*.18)):0));
    }
    body.geometry.computeVertexNormals();
    if(i===1){
      const dens=new T.Mesh(new T.CylinderGeometry(.072,.095,.29,24),bone);dens.position.set(0,.22,-.12);this.addBone(T,v,dens);
      const tip=new T.Mesh(new T.SphereGeometry(.073,24,18),bone);tip.position.set(0,.365,-.12);this.addBone(T,v,tip);
    }
    const halo = new T.Mesh(new T.LatheGeometry(pts, 18), this.haloMat);
    halo.scale.set(1.13, 1.03, 1.13 * 0.86); halo.position.z = body.position.z;
    v.add(halo);

    const canalR = r * 0.5, cz = -(0.5 * r + canalR * 0.6);

    // pedicles — short thick struts from the body back to the lamina
    for (const s of [-1, 1]) {
      const ped = this.addBone(T, v, new T.Mesh(this.tube(T, [
        [s * canalR * 0.60, 0, -0.30 * r],
        [s * canalR * 0.86, 0.01, cz + canalR * 0.45],
        [s * canalR * 0.92, 0.0, cz + canalR * 0.05]
      ], r * 0.145, 12), bone));
      ped.scale.y = 1.25;
    }

    // laminae — the two flat plates sweeping posteriorly to meet at the midline
    for (const s of [-1, 1]) {
      const lam = this.addBone(T, v, new T.Mesh(this.tube(T, [
        [s * canalR * 0.92, 0, cz + canalR * 0.05],
        [s * canalR * 0.80, -0.01, cz - canalR * 0.55],
        [s * canalR * 0.34, -0.02, cz - canalR * 0.95],
        [0, -0.025, cz - canalR * 1.05]
      ], r * 0.135, 18), bone));
      lam.scale.y = 1.5;
    }

    // articular facets — angled oval joint surfaces, superior and inferior
    for (const s of [-1, 1]) for (const dy of [1, -1]) {
      const fac = this.addBone(T, v, new T.Mesh(new T.SphereGeometry(r * 0.21, 18, 14), bone), true);
      fac.scale.set(0.62, 1.05, 0.9);
      fac.rotation.x = dy * (cervical?.55:thoracic?.28:.12);
      fac.position.set(s * canalR * 0.95, dy * (bh * 0.62 + 0.02), cz + canalR * 0.05 + J(dy + 3) * 0.01);
      // slim connecting neck up to the facet
      const nk = this.addBone(T, v, new T.Mesh(new T.CylinderGeometry(r * 0.12, r * 0.14, bh * 0.6, 10), bone), true);
      nk.position.set(s * canalR * 0.93, dy * bh * 0.34, cz + canalR * 0.06);
    }

    // transverse processes — tapering lateral wings that sweep back with bulbous tips
    const tpLen = (0.40 + t * 0.16) * (1 + J(5) * 0.06);
    for (const s of [-1, 1]) {
      const wing = this.addBone(T, v, new T.Mesh(this.tube(T, [
        [s * canalR * 0.85, 0.01, cz + canalR * 0.1],
        [s * (canalR + tpLen * 0.45), 0.035, cz - canalR * 0.12],
        [s * (canalR + tpLen), 0.05, cz - canalR * 0.42]
      ], r * 0.135, 16), bone), true);
      wing.scale.y = 0.82;
      if(cervical){
        const foramen=new T.Mesh(new T.TorusGeometry(.065,.025,10,24),bone);foramen.rotation.x=Math.PI/2;foramen.position.set(s*(canalR+tpLen*.55),.06,cz+.035);this.addBone(T,v,foramen,true);
      }
      const tip = this.addBone(T, v, new T.Mesh(new T.SphereGeometry(r * 0.155, 16, 12), bone), true);
      tip.scale.set(1.1, 0.78, 0.92);
      tip.position.set(s * (canalR + tpLen), 0.05, cz - canalR * 0.42);
    }

    // spinous process — a thin blade curving posteriorly and downward, thickened tip
    const spLen = (cervical?.40:thoracic?.76:.47)*(1+J(7)*.05);
    const drop=thoracic?.30:.08;
    const blade = this.addBone(T, v, new T.Mesh(this.tube(T, [
      [0, -0.03, cz - canalR * 1.0],
      [0, -.06-drop*.4, cz - canalR - spLen * 0.42],
      [0, -.08-drop, cz - canalR - spLen * 0.86]
    ], r * 0.30, 20), bone), true);
    blade.scale.x = cervical?.36:thoracic?.32:.7;
    const spTip = this.addBone(T, v, new T.Mesh(new T.SphereGeometry(r * 0.26, 16, 12), bone), true);
    spTip.scale.set(cervical?.4:thoracic?.38:.8,.6,1.0);
    spTip.position.set(0, -.08-drop, cz - canalR - spLen * 0.86);
    if(cervical&&i<6){
      for(const side of [-1,1]){const fork=new T.Mesh(new T.SphereGeometry(r*.105,14,10),bone);fork.scale.set(.8,.7,1.6);fork.position.set(side*r*.12,-.08-drop,cz-canalR-spLen*.93);this.addBone(T,v,fork,true);}
    }
  }

}
window.SpineAnatomy = SpineAnatomy.prototype;
})();
