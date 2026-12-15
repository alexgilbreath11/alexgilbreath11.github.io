import * as THREE from 'three';

/**
 * Painted surface maps. Sclera and retina are equirectangular around the visual
 * axis: the top edge is the front pole (cornea), the bottom edge is the back pole
 * (optic nerve), so vessels can be grown as simple walks between the two.
 */
type Context=CanvasRenderingContext2D;
type Vessel={u:number;from:number;to:number;width:number;color:string;wander:number;branch:number};

const randomizer=(seed:number)=>():number=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};

/**
 * CPU-backed canvas. These maps take tens of thousands of strokes, so never set
 * `context.filter` here: every filtered stroke allocates a canvas-sized layer, which
 * at 4096x2048 exhausts system memory. Paint small and scale up for softness instead.
 */
function surface(width:number,height:number):Context{
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;return canvas.getContext('2d',{willReadFrequently:true})!;
}
function texture(context:Context,color=true):THREE.CanvasTexture{
  const map=new THREE.CanvasTexture(context.canvas);
  if(color)map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=THREE.RepeatWrapping;map.anisotropy=8;return map;
}
function blotches(g:Context,random:()=>number,count:number,colors:string[],min:number,max:number):void{
  const {width:W,height:H}=g.canvas;
  for(let i=0;i<count;i++){
    const x=random()*W,y=random()*H,r=min+random()*(max-min),color=colors[Math.floor(random()*colors.length)];
    // Repeat across the longitude seam.
    for(const shift of [-W,0,W]){
      if(x+shift+r<0||x+shift-r>W)continue;
      const blob=g.createRadialGradient(x+shift,y,0,x+shift,y,r);blob.addColorStop(0,color);blob.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle=blob;g.fillRect(x+shift-r,y-r,r*2,r*2);
    }
  }
}
/** Tapering, forking walk from one latitude to another (both in degrees from the front pole). */
function growVessel(g:Context,random:()=>number,vessel:Vessel,depth=0):void{
  const {width:W,height:H}=g.canvas,direction=Math.sign(vessel.to-vessel.from);
  let u=vessel.u,angle=vessel.from,heading=0;
  const length=Math.abs(vessel.to-vessel.from),step=.9,phase=random()*9;
  let previous:[number,number]=[u*W,angle/180*H];
  g.strokeStyle=vessel.color;g.lineCap='round';
  for(let travelled=0;travelled<length;travelled+=step){
    const t=travelled/length;
    heading=heading*.86+(random()-.5)*vessel.wander+Math.sin(travelled*.42+phase)*vessel.wander*.16;
    angle+=direction*step*Math.max(.35,1-Math.abs(heading)*.4);
    // One degree of longitude shrinks toward the poles.
    u+=heading*step/360/Math.max(.12,Math.sin(angle*Math.PI/180));
    const point:[number,number]=[u*W,angle/180*H];
    g.lineWidth=Math.max(.5,vessel.width*(1-t*.8));
    for(const shift of [-W,0,W]){
      if(Math.max(previous[0],point[0])+shift<-20||Math.min(previous[0],point[0])+shift>W+20)continue;
      g.beginPath();g.moveTo(previous[0]+shift,previous[1]);g.lineTo(point[0]+shift,point[1]);g.stroke();
    }
    if(depth<3&&t>.08&&random()<vessel.branch){
      const side=random()<.5?-1:1;
      growVessel(g,random,{...vessel,u:u+side*.001,from:angle,to:angle+direction*(length-travelled)*(.4+random()*.5),width:vessel.width*(1-t*.8)*.62,wander:vessel.wander*1.25},depth+1);
      heading-=side*.35;
    }
    previous=point;
  }
}

export function scleraTexture():THREE.CanvasTexture{
  const g=surface(4096,2048),random=randomizer(7741),{width:W,height:H}=g.canvas;
  const base=g.createLinearGradient(0,0,0,H);
  for(const [degree,color] of [[0,'#2a1c14'],[29,'#33241b'],[32.5,'#9b8a7d'],[36,'#e2d8cf'],[48,'#f1eae2'],[80,'#eee2d8'],[115,'#e4cbbd'],[150,'#d3a695'],[180,'#c69583']] as const)base.addColorStop(degree/180,color);
  g.fillStyle=base;g.fillRect(0,0,W,H);
  blotches(g,random,190,['rgba(214,150,132,.10)','rgba(255,250,242,.12)','rgba(206,176,120,.07)','rgba(150,160,190,.06)'],60,330);
  // Deep vessels sit beneath crisp surface ones; enlarging a small layer softens them.
  const deep=surface(512,256);
  for(let i=0;i<22;i++)growVessel(deep,random,{u:random(),from:130+random()*30,to:58+random()*22,width:1.1+random()*.8,color:'rgb(150,84,96)',wander:.35,branch:.02});
  g.save();g.globalAlpha=.3;g.imageSmoothingQuality='high';g.drawImage(deep.canvas,0,0,W,H);g.restore();
  for(let i=0;i<46;i++)growVessel(g,random,{u:(i+random())/46,from:118+random()*45,to:37+random()*24,width:3.6+random()*3.8,color:`rgba(${160+random()*28|0},${34+random()*24|0},${32+random()*18|0},${.4+random()*.32})`,wander:.62,branch:.045});
  for(let i=0;i<120;i++)growVessel(g,random,{u:random(),from:82+random()*45,to:35+random()*22,width:1.3+random()*1.3,color:`rgba(188,52,46,${.18+random()*.24})`,wander:.9,branch:.05});
  // A feathered edge lets the white melt into the iris instead of ending on a hard ring.
  const fade=g.createLinearGradient(0,27/180*H,0,33/180*H);fade.addColorStop(0,'rgba(0,0,0,1)');fade.addColorStop(1,'rgba(0,0,0,0)');
  g.globalCompositeOperation='destination-out';g.fillStyle=fade;g.fillRect(0,0,W,33/180*H);
  return texture(g);
}

export function retinaTexture():THREE.CanvasTexture{
  const g=surface(2048,1024),random=randomizer(3109),{width:W,height:H}=g.canvas;
  const base=g.createLinearGradient(0,0,0,H);
  for(const [degree,color] of [[0,'#4d150c'],[45,'#7c2813'],[75,'#b4481e'],[120,'#d76a2c'],[165,'#eb8b41'],[180,'#f2a457']] as const)base.addColorStop(degree/180,color);
  g.fillStyle=base;g.fillRect(0,0,W,H);
  blotches(g,random,130,['rgba(120,28,10,.13)','rgba(255,178,92,.12)','rgba(176,58,20,.12)'],30,180);
  // Macula, on the half of the retina exposed by the cutaway.
  for(const x of [W*.03,W*1.03]){
    const spot=g.createRadialGradient(x,H*156/180,2,x,H*156/180,54);spot.addColorStop(0,'rgba(120,26,10,.85)');spot.addColorStop(.35,'rgba(168,52,18,.5)');spot.addColorStop(1,'rgba(190,70,24,0)');
    g.save();g.translate(x,H*156/180);g.scale(2.1,1);g.translate(-x,-H*156/180);g.fillStyle=spot;g.fillRect(x-60,H*156/180-60,120,120);g.restore();
  }
  for(let i=0;i<15;i++){
    const vein=i%2===0;
    growVessel(g,random,{u:(i+.5)/15+(random()-.5)*.03,from:177,to:52+random()*26,width:vein?6.5:4.6,color:vein?'rgba(88,10,22,.82)':'rgba(176,20,14,.82)',wander:.42,branch:.06});
  }
  const disc=g.createLinearGradient(0,H*171/180,0,H);disc.addColorStop(0,'rgba(255,214,150,0)');disc.addColorStop(.45,'rgba(255,220,160,.8)');disc.addColorStop(1,'rgba(255,236,196,.95)');
  g.fillStyle=disc;g.fillRect(0,H*171/180,W,H*9/180);
  return texture(g);
}

/** Striated muscle belly with a pale tendon at v=1, where it grips the sclera. */
export function muscleTextures():{map:THREE.CanvasTexture;bump:THREE.CanvasTexture}{
  const paint=(color:boolean):THREE.CanvasTexture=>{
    const g=surface(512,1024),random=randomizer(902),{width:W,height:H}=g.canvas;
    g.fillStyle=color?'#a8352f':'#808080';g.fillRect(0,0,W,H);
    for(let i=0;i<950;i++){
      const x=random()*W,light=random(),y=random()*H,length=180+random()*700,bend=(random()-.5)*16;
      g.strokeStyle=color?(light>.5?`rgba(226,124,108,${.06+random()*.2})`:`rgba(92,14,18,${.08+random()*.22})`):(light>.5?'rgba(255,255,255,.22)':'rgba(0,0,0,.25)');
      g.lineWidth=.7+random()*3;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+bend,y+length/2,x,y+length);g.stroke();
    }
    if(color){
      // Canvas top maps to v=1.
      const tendon=g.createLinearGradient(0,0,0,H*.3);tendon.addColorStop(0,'rgba(236,222,212,.95)');tendon.addColorStop(.28,'rgba(230,190,176,.7)');tendon.addColorStop(.8,'rgba(200,110,96,0)');
      g.fillStyle=tendon;g.fillRect(0,0,W,H*.3);
      g.globalAlpha=.3;for(let i=0;i<160;i++){const x=random()*W;g.strokeStyle=random()>.5?'#fff4ea':'#c98878';g.lineWidth=1+random()*2;g.beginPath();g.moveTo(x,0);g.lineTo(x+(random()-.5)*10,H*(.05+random()*.13));g.stroke();}
      // The tendon frays into the sclera rather than ending on a cut edge.
      g.globalAlpha=1;g.globalCompositeOperation='destination-out';
      const fray=g.createLinearGradient(0,0,0,H*.085);fray.addColorStop(0,'rgba(0,0,0,1)');fray.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=fray;g.fillRect(0,0,W,H*.085);
      for(let i=0;i<90;i++){const y=H*(.02+random()*.09);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(random()*W,0,2+random()*6,y);}
      g.globalCompositeOperation='source-over';
    }
    return texture(g,color);
  };
  return {map:paint(true),bump:paint(false)};
}

/** Bundled fibres under a thin, vascular sheath. u runs around the nerve, v along it. */
export function nerveTextures():{map:THREE.CanvasTexture;bump:THREE.CanvasTexture}{
  const paint=(color:boolean):THREE.CanvasTexture=>{
    const g=surface(512,2048),random=randomizer(5520),{width:W,height:H}=g.canvas;
    g.fillStyle=color?'#dfb98c':'#808080';g.fillRect(0,0,W,H);
    for(let i=0;i<520;i++){
      const x=random()*W,y=random()*H-300,length=400+random()*1200,light=random()>.5;
      g.strokeStyle=color?(light?`rgba(255,232,194,${.08+random()*.2})`:`rgba(138,78,46,${.06+random()*.18})`):(light?'rgba(255,255,255,.2)':'rgba(0,0,0,.24)');
      g.lineWidth=1+random()*5;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+(random()-.5)*26,y+length*.3,x+(random()-.5)*26,y+length*.7,x,y+length);g.stroke();
    }
    if(color)for(let i=0;i<9;i++){
      let x=random()*W;const phase=random()*9;g.strokeStyle=`rgba(168,44,36,${.3+random()*.25})`;g.lineWidth=1.5+random()*2.2;g.beginPath();g.moveTo(x,0);
      for(let y=0;y<=H;y+=16){x+=(random()-.5)*7;g.lineTo(x+Math.sin(y*.009+phase)*14,y);}g.stroke();
    }
    return texture(g,color);
  };
  return {map:paint(true),bump:paint(false)};
}
