import * as THREE from 'three';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * The portfolio keyboard on the home page, as a real object: two milled metal shells on a copper hinge,
 * moulded keycaps in open sockets and a glass-fronted screen. Units are centimetres, roughly.
 * Each shell's face is its local z = 0, and y = 0 is the hinge.
 */
export interface Cap{letter:string;label:string;color:string;ink:string;mark?:'linkedin'|'gmail'|'resume'|'github'|'instagram'|'me'|'brain'|'eye'|'spine'}
export const CAPS:Cap[]=[
  {letter:'',label:'RÉSUMÉ',color:'#f2560c',ink:'#21150c',mark:'resume'},
  {letter:'',label:'About me',color:'#cf8600',ink:'#ffffff',mark:'me'},
  {letter:'',label:'Instagram',color:'#d62976',ink:'#ffffff',mark:'instagram'},
  {letter:'M',label:'Gmail',color:'#f4f2ed',ink:'#242322',mark:'gmail'},
  {letter:'in',label:'LinkedIn',color:'#0a66c2',ink:'#ffffff',mark:'linkedin'},
  {letter:'',label:'Brain',color:'#17432c',ink:'#fff',mark:'brain'},
  {letter:'',label:'Eye',color:'#651a1c',ink:'#fff',mark:'eye'},
  {letter:'',label:'Spine',color:'#f2640c',ink:'#fff',mark:'spine'},
  {letter:'',label:'GitHub',color:'#f6f8fa',ink:'#24292f',mark:'github'},
  {letter:'↵',label:'DEMO',color:'#34373a',ink:'#f3f0ea'}
];

type Corner=[x:number,y:number,radius:number];
interface Slot{x:number;y:number;w:number;h:number}
interface Key{mesh:THREE.Mesh;slot:Slot;lift:number;speed:number;hover:boolean;down:boolean;tap:number}

const LOWER={w:13,top:-.13,bottom:-5.95,depth:1.55},UPPER={w:12.7,top:5.28,bottom:.13,depth:1.15};
const DECK_TILT=-.74,LID_TILT=-.2,PIVOT=-.2,NOTCH=1.36;
const ROWS=[{y:-1.88,h:2.36},{y:-4.32,h:2.06}],POCKET_W=11.5;
export const SCREEN={w:10.7,h:3.5,y:2.81};
const CAP_BASE=-.46,CAP_TALL=.98;
/** The canvas reaches past its box by this fraction on each side, so tilting never clips the shells. */
export const BLEED=.08;
export const KEYS_PER_ROW=5;

const SLOTS:Slot[]=[
  ...Array.from({length:KEYS_PER_ROW},(_,i)=>({x:(i-2)*2.24,y:ROWS[0].y,w:1.93,h:1.96})),
  ...[0,1,2,3].map(i=>({x:-4.85+i*1.68,y:ROWS[1].y,w:1.45,h:1.66})),
  {x:3.37,y:ROWS[1].y,w:4.4,h:1.66}
];

/** Traces a polygon with a circular corner at each point. */
function trace<T extends THREE.Path>(path:T,corners:Corner[]):T{
  const at=new THREE.Vector2(),from=new THREE.Vector2(),to=new THREE.Vector2();
  corners.forEach(([x,y,r],i)=>{
    const before=corners[(i+corners.length-1)%corners.length],after=corners[(i+1)%corners.length];
    at.set(x,y);from.set(before[0]-x,before[1]-y).setLength(r).add(at);to.set(after[0]-x,after[1]-y).setLength(r).add(at);
    if(i)path.lineTo(from.x,from.y);else path.moveTo(from.x,from.y);
    path.bezierCurveTo(from.x+(x-from.x)*.5523,from.y+(y-from.y)*.5523,to.x+(x-to.x)*.5523,to.y+(y-to.y)*.5523,to.x,to.y);
  });
  path.closePath();return path;
}
const box=(x:number,y:number,w:number,h:number,r:number):Corner[]=>[[x-w/2,y-h/2,r],[x+w/2,y-h/2,r],[x+w/2,y+h/2,r],[x-w/2,y+h/2,r]];

/** A machined plate whose front face sits at `z`, with softened edges that catch the light. */
function plate(outline:Corner[],holes:Corner[][],z:number,depth:number,bevel:number,steps=5):THREE.BufferGeometry{
  const shape=trace(new THREE.Shape(),outline);shape.holes=holes.map(hole=>trace(new THREE.Path(),hole));
  const raw=new THREE.ExtrudeGeometry(shape,{depth:depth-bevel*2,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:steps,curveSegments:12});
  raw.translate(0,0,z-depth+bevel);
  const smooth=toCreasedNormals(raw,.62);if(smooth!==raw)raw.dispose();
  // The flat faces stay truly flat: blending them into the bevel smears light along their long triangles.
  const {position,normal}=smooth.attributes;
  for(let i=0;i<position.count;i++){const at=position.getZ(i);if(Math.abs(at-z)<1e-4)normal.setXYZ(i,0,0,1);else if(Math.abs(at-z+depth)<1e-4)normal.setXYZ(i,0,0,-1);}
  return smooth;
}

/** A moulded keycap: tapered skirt, rolled edge and a finger dish, as one smooth skin. */
function keycap(w:number,h:number,dish:number,inset:number):THREE.BufferGeometry{
  const shift=.07,fillet=.15,radius=.24,corner=9,edge=8;
  const unit=(hw:number,hh:number,r:number):[number,number][]=>{
    const points:[number,number][]=[],centres:[number,number,number][]=[[hw-r,hh-r,0],[r-hw,hh-r,1],[r-hw,r-hh,2],[hw-r,r-hh,3]];
    centres.forEach(([cx,cy,q],i)=>{
      for(let k=0;k<=corner;k++){const a=(q+k/corner)*Math.PI/2;points.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]);}
      const [x,y]=points[points.length-1],[nx,ny,nq]=centres[(i+1)%4],a=nq*Math.PI/2,ex=nx+Math.cos(a)*r,ey=ny+Math.sin(a)*r;
      for(let k=1;k<edge;k++)points.push([x+(ex-x)*k/edge,y+(ey-y)*k/edge]);
    });
    return points;
  };
  const rings:{points:[number,number][];z:number}[]=[],top=CAP_TALL;
  const hw=w/2-inset,hh=h/2-inset;
  for(let i=0;i<=8;i++){const t=i/8,s=inset*t**.88;rings.push({points:unit(w/2-s+fillet*.35*t,h/2-s+fillet*.35*t,radius),z:(top-fillet)*t});}
  for(let i=1;i<=7;i++){const a=i/7*Math.PI/2,s=fillet*(1-Math.cos(a));rings.push({points:unit(hw+fillet*.35-s,hh+fillet*.35-s,Math.max(.1,radius-s*.6)),z:top-fillet+fillet*Math.sin(a)});}
  const rim=rings[rings.length-1].points;
  for(let i=1;i<10;i++){const s=1-i/10;rings.push({points:rim.map(([x,y])=>[x*s,y*s]),z:top});}
  const position:number[]=[],uv:number[]=[],color:number[]=[],index:number[]=[],count=rim.length;
  const put=(x:number,y:number,z:number):void=>{
    // The dish runs front to back, so the front edge dips in the middle as a real cap does.
    const across=Math.min(1,Math.abs(x)/hw),high=THREE.MathUtils.smoothstep(z/top,.45,1);
    const shade=THREE.MathUtils.lerp(.2,1,THREE.MathUtils.smoothstep(z,.1,top*.82));
    position.push(x,y+shift*z/top,z-dish*(1-across*across)*high);uv.push(x/w+.5,y/h+.5);color.push(shade,shade,shade);
  };
  for(const ring of rings)for(const [x,y] of ring.points)put(x,y,ring.z);
  put(0,0,top);
  for(let r=0;r<rings.length-1;r++)for(let i=0;i<count;i++){
    const a=r*count+i,b=r*count+(i+1)%count,c=a+count,d=b+count;index.push(a,b,d,a,d,c);
  }
  const last=(rings.length-1)*count,centre=rings.length*count;for(let i=0;i<count;i++)index.push(last+i,last+(i+1)%count,centre);
  const geometry=new THREE.BufferGeometry();geometry.setIndex(index);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
  geometry.computeVertexNormals();return geometry;
}

function paint(width:number,height:number,draw:(g:CanvasRenderingContext2D)=>void):HTMLCanvasElement{
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;draw(canvas.getContext('2d')!);return canvas;
}
let seed=7;const random=():number=>{seed=(seed*16807)%2147483647;return seed/2147483647;};

/** Long horizontal scratches, plus faint cloudy handling marks. Green drives roughness; all of it drives relief. */
function brushed():HTMLCanvasElement{
  return paint(1024,1024,g=>{
    g.fillStyle='#8a8a8a';g.fillRect(0,0,1024,1024);
    for(let i=0;i<26;i++){
      const x=random()*1024,y=random()*1024,r=90+random()*210,tone=random()>.5?255:0,blot=g.createRadialGradient(x,y,0,x,y,r);
      blot.addColorStop(0,`rgba(${tone},${tone},${tone},.07)`);blot.addColorStop(1,`rgba(${tone},${tone},${tone},0)`);g.fillStyle=blot;g.fillRect(0,0,1024,1024);
    }
    for(let i=0;i<9000;i++){
      const tone=Math.round(60+random()*170),length=120+random()*620,x=random()*1024,y=random()*1024;
      g.fillStyle=`rgba(${tone},${tone},${tone},${.06+random()*.16})`;g.fillRect(x,y,length,.6+random()*.9);if(x+length>1024)g.fillRect(x-1024,y,length,.6+random()*.9);
    }
  });
}

export function guideIcon(index:number):HTMLCanvasElement{
  const icon=document.createElement('canvas');
  icon.width=96;
  icon.height=Math.round(96*SLOTS[index].h/SLOTS[index].w);
  icon.getContext('2d')!.drawImage(legend(CAPS[index],SLOTS[index]),0,0,icon.width,icon.height);
  return icon;
}

function legend(cap:Cap,slot:Slot):HTMLCanvasElement{
  const unit=slot.w>4?220:400,W=Math.round(slot.w*unit),H=Math.round(slot.h*unit);
  return paint(W,H,g=>{
    g.fillStyle=cap.color;g.fillRect(0,0,W,H);g.fillStyle=g.strokeStyle=cap.ink;
    const face='"Helvetica Neue",Helvetica,Arial,sans-serif',side=slot.w>1.5?.34:.215,left=side*unit,right=W-side*unit;
    if(cap.mark==='spine'){
      const height=H*.81;
      const scale=height/224;
      g.translate((W-80*scale)/2,(H-height)/2);
      g.scale(scale,scale);
      g.lineWidth=2.7;
      g.lineJoin='round';
      g.lineCap='round';
      // Side profile with outlined vertebrae and a tapered sacrum.
      const outlines=[
        'M34 1H49L54 5L61 22L58 24L51 12H34Z',
        'M33 15L48 17L54 22L59 36L56 37L49 28L33 25Z',
        'M29 28L44 30L49 35L53 44L50 49L44 43L43 38L28 37Z',
        'M26 40L40 43L42 49L51 52L50 57L45 55L47 64L43 62L37 54L24 50Z',
        'M19 52L35 57L34 64L45 68L45 75L36 72L30 68L16 63Z',
        'M13 67L29 72L29 79L43 83L41 90L32 88L25 83L9 79Z',
        'M7 84L25 88L28 95L40 96L40 104L30 107L23 101L5 100Z',
        'M3 104L21 106L25 113L39 111L39 120L28 124L19 120H3Z',
        'M3 125L19 126L24 132L38 127L38 136L30 145L22 141L17 136L4 138Z',
        'M11 151L23 146L29 150L43 141L45 145L37 154L28 155L20 165Z',
        'M23 172L34 165L43 152L49 150L49 158L43 165L34 170L33 183Z',
        'M39 187L40 177L49 168L54 167L57 172L62 171L62 176H68V181H74V187H79V194H76L79 204V212L74 223H71L72 210L67 198L58 195L54 192L48 198Z'
      ];
      for(const outline of outlines)g.stroke(new Path2D(outline));
      return;
    }
    if(cap.mark==='brain'||cap.mark==='eye'){
      const size=Math.min(W,H)*.76;
      g.translate((W-size)/2,(H-size)/2);
      g.scale(size/24,size/24);
      g.lineWidth=1.55;
      g.lineCap=g.lineJoin='round';
      if(cap.mark==='eye'){
        g.stroke(new Path2D('M1 12Q6 5 12 5T23 12Q18 19 12 19T1 12Z M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12'));
        g.fill(new Path2D('M14 12A2 2 0 1 1 10 12A2 2 0 1 1 14 12'));
      }else{
        g.stroke(new Path2D('M8 18C6 19 4 18 4 16C1 16 1 12 3 11C2 9 3 7 5 7C5 4 8 3 10 4C11 2 14 2 15 4C17 3 19 4 19 6C22 6 23 9 21 11C24 13 22 17 20 17C20 19 18 20 16 19L17 22H15L12 19C10 20 9 19 8 18Z M10 4C8 7 10 9 13 8C16 8 17 12 14 13H10C8 13 7 15 8 18 M5 7Q7 8 6 11T9 13 M21 11H18Q16 11 16 15 M12 19Q11 16 14 16'));
      }
      return;
    }
    if(cap.mark==='resume'){
      g.save();
      g.textAlign='center';g.textBaseline='middle';
      g.font=`800 ${.26*unit}px ${face}`;
      g.fillText(cap.label,W/2,.48*unit);
      // The open document outline, portrait, and two lines from the supplied icon.
      g.translate(W/2-.33*unit,.68*unit);
      g.scale(unit/100,unit/100);
      g.strokeStyle=cap.ink;g.lineWidth=6;g.lineJoin='round';g.lineCap='round';
      g.beginPath();
      g.moveTo(4,17);g.lineTo(4,11);g.quadraticCurveTo(4,3,12,3);
      g.lineTo(54,3);g.quadraticCurveTo(62,3,62,11);g.lineTo(62,47);
      g.moveTo(62,61);g.lineTo(62,65);g.quadraticCurveTo(62,73,54,73);
      g.lineTo(12,73);g.quadraticCurveTo(4,73,4,65);g.lineTo(4,28);
      g.moveTo(40,20);g.arc(33,20,7,0,Math.PI*2);
      g.moveTo(22,38);g.bezierCurveTo(22,23,44,23,44,38);
      g.moveTo(18,50);g.lineTo(48,50);
      g.moveTo(18,61);g.lineTo(41,61);g.stroke();
      g.restore();
      return;
    }
    if(cap.mark==='gmail'){
      const size=1.15*unit;
      g.save();
      g.translate((W-size)/2,(H-size*.8)/2);
      g.scale(size/24,size/24);
      g.lineWidth=4.8;g.lineJoin='round';g.lineCap='round';
      const stroke=(color:string,x:number,y:number,toX:number,toY:number)=>{
        g.strokeStyle=color;g.beginPath();g.moveTo(x,y);g.lineTo(toX,toY);g.stroke();
      };
      stroke('#4285f4',21.5,16.5,21.5,7.4);
      stroke('#34a853',21.5,12.6,21.5,3.5);
      stroke('#ea4335',2.5,2.5,12,9.7);
      stroke('#ea4335',12,9.7,18.1,5.1);
      stroke('#fbbc04',18.1,5.1,21.5,2.5);
      stroke('#ea4335',2.5,16.5,2.5,6.3);
      stroke('#c5221f',2.5,7.3,2.5,3.3);
      g.restore();
      return;
    }
    if(cap.mark==='me'){
      // Someone pointing at themselves with both hands, drawn in a 100-unit square.
      const size=1.28*unit;
      g.save();
      g.translate((W-size)/2,(H-size)/2);
      g.scale(size/100,size/100);
      g.lineJoin=g.lineCap='round';
      g.beginPath();g.arc(50,22,18,0,Math.PI*2);g.fill();
      g.beginPath();g.moveTo(9,74);g.bezierCurveTo(15,55,31,45,50,45);g.bezierCurveTo(69,45,85,55,91,74);g.quadraticCurveTo(92,80,86,80);g.lineTo(14,80);g.quadraticCurveTo(8,80,9,74);g.fill();
      for(const side of [1,-1]){
        g.save();
        g.translate(50,0);g.scale(side,1);g.translate(-24,80);g.rotate(-.5);
        const hand=(grow:number):void=>{
          const line=(width:number,...at:[number,number,number,number]):void=>{g.lineWidth=width+grow*2;g.beginPath();g.moveTo(at[0],at[1]);g.lineTo(at[2],at[3]);g.stroke();};
          g.lineWidth=grow*2||.01;g.beginPath();g.roundRect(-11,-9,16,20,6);g.fill();g.stroke();
          line(5.6,-2,-6.5,19,-6.5);line(5.2,-6,-6,-1,-15);
          line(4.4,2,.2,10,.2);line(4.4,2,5.6,9,5.6);
          g.lineWidth=grow*2||.01;g.beginPath();g.roundRect(-25,-7,10.5,16,2);g.fill();g.stroke();
        };
        // A wider pass in the key's own colour parts the hand from the chest.
        g.fillStyle=g.strokeStyle=cap.color;hand(3.4);g.fillStyle=g.strokeStyle=cap.ink;hand(0);
        g.restore();
      }
      g.restore();
      return;
    }
    if(cap.mark==='instagram'){
      // Purple and blue from the top, over yellow to magenta from the lower left, across the whole cap.
      const warm=g.createRadialGradient(W*.28,H*1.05,0,W*.28,H*1.05,H*1.15);
      warm.addColorStop(0,'#ffd02e');warm.addColorStop(.25,'#ff9a22');warm.addColorStop(.5,'#ff3b3f');warm.addColorStop(.75,'#e1207f');warm.addColorStop(1,'#b420c4');
      g.fillStyle=warm;g.fillRect(0,0,W,H);
      const cool=g.createRadialGradient(0,0,0,0,0,W*.75);
      cool.addColorStop(0,'#5b3df5');cool.addColorStop(1,'#5b3df500');
      g.fillStyle=cool;g.fillRect(0,0,W,H);
      // The white camera outline, lens and flash.
      const size=1.08*unit;
      g.save();
      g.translate((W-size)/2,(H-size)/2);
      g.scale(size/24,size/24);
      g.fillStyle=g.strokeStyle=cap.ink;g.lineWidth=2.2;
      g.beginPath();g.roundRect(2.6,2.6,18.8,18.8,5.6);g.stroke();
      g.beginPath();g.arc(12,12,4.5,0,Math.PI*2);g.stroke();
      g.beginPath();g.arc(17.3,6.7,1.35,0,Math.PI*2);g.fill();
      g.restore();
      return;
    }
    if(cap.mark==='linkedin'){
      const size=.99*unit;
      g.save();
      g.translate((W-size)/2,(H-size)/2);
      g.scale(size/24,size/24);
      // The white LinkedIn mark is printed directly onto the blue plastic.
      g.beginPath();
      g.arc(4.82,4.88,2.18,0,Math.PI*2);
      g.fill();
      g.fillRect(2.98,8.28,3.68,12.66);
      g.beginPath();
      g.moveTo(9.05,8.28);
      g.lineTo(12.61,8.28);
      g.lineTo(12.61,10);
      g.bezierCurveTo(13.3,8.74,14.52,7.98,16.25,7.98);
      g.bezierCurveTo(19.68,7.98,21.02,10.02,21.02,13.26);
      g.lineTo(21.02,20.94);
      g.lineTo(17.34,20.94);
      g.lineTo(17.34,14.1);
      g.bezierCurveTo(17.34,12.4,16.84,11.3,15.16,11.3);
      g.bezierCurveTo(13.54,11.3,12.74,12.42,12.74,14.1);
      g.lineTo(12.74,20.94);
      g.lineTo(9.05,20.94);
      g.closePath();
      g.fill();
      g.restore();
      return;
    }
    if(cap.letter==='↵'){
      const y=H*.47,x=left+.12*unit;g.lineWidth=.085*unit;g.lineJoin='miter';
      g.beginPath();g.moveTo(x+.62*unit,y-.28*unit);g.lineTo(x+.62*unit,y+.1*unit);g.lineTo(x+.1*unit,y+.1*unit);g.stroke();
      g.beginPath();g.moveTo(x-.06*unit,y+.1*unit);g.lineTo(x+.24*unit,y-.11*unit);g.lineTo(x+.24*unit,y+.31*unit);g.fill();
      g.font=`700 ${.31*unit}px ${face}`;g.textAlign='right';g.textBaseline='middle';g.fillText(cap.label,right-.06*unit,y+.03*unit);return;
    }
    const wide=slot.w>1.5,size=(wide?.82:.68)*unit,base=(wide?.98:.86)*unit;
    if(cap.mark==='github'){
      // GitHub Octicons, mark-github-16 (see public/octicons-license.txt).
      const size=Math.min(W,H)*.68;
      g.translate((W-size)/2,(H-size)/2);
      g.scale(size/16,size/16);
      g.fill(new Path2D('M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656'));
      return;
    }
    g.font=`700 ${size}px ${face}`;g.fillText(cap.letter,left-.03*unit,base);
    // Long words on the small keys are set condensed, so they stay as tall as their neighbours.
    const px=(wide?.185:.165)*unit;g.font=`700 ${px}px ${face}`;
    const squeeze=Math.min(1,(right-left)/g.measureText(cap.label).width);g.translate(left,base+(wide?.35:.3)*unit);g.scale(squeeze,1);g.fillText(cap.label,0,0);
  });
}

/** How open each part of a cap is to the room: full on top, almost none down in the socket. */
function occlusion(slot:Slot,inset:number):HTMLCanvasElement{
  const W=128,H=Math.max(16,Math.round(W*slot.h/slot.w));
  return paint(W,H,g=>{
    const image=g.createImageData(W,H);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const edge=Math.min(x+.5,W-x-.5)/W*slot.w,side=Math.min(y+.5,H-y-.5)/H*slot.h,v=255*(.04+.96*THREE.MathUtils.smoothstep(Math.min(edge,side),0,inset*.95));
      image.data.set([v,v,v,255],(y*W+x)*4);
    }
    g.putImageData(image,0,0);
  });
}

/** A dark studio with softboxes: what the metal, the plastic and the glass reflect. */
function studio(renderer:THREE.WebGLRenderer):THREE.WebGLRenderTarget{
  const room=new THREE.Scene(),made:{dispose():void}[]=[];
  const shell=new THREE.Mesh(new THREE.SphereGeometry(40,32,20),new THREE.MeshBasicMaterial({side:THREE.BackSide,color:new THREE.Color(.035,.032,.034)}));room.add(shell);made.push(shell.geometry,shell.material);
  const falloff=new THREE.CanvasTexture(paint(128,128,g=>{
    const image=g.createImageData(128,128);
    for(let i=0;i<16384;i++){const x=Math.abs((i%128)/63.5-1),y=Math.abs(Math.floor(i/128)/63.5-1),v=255*(1-THREE.MathUtils.smoothstep(x,.35,1))*(1-THREE.MathUtils.smoothstep(y,.35,1));image.data.set([v,v,v,255],i*4);}
    g.putImageData(image,0,0);
  }));made.push(falloff);
  const softbox=(x:number,y:number,z:number,w:number,h:number,power:number,tint:string):void=>{
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:falloff,blending:THREE.AdditiveBlending,depthWrite:false,color:new THREE.Color(tint).multiplyScalar(power),side:THREE.DoubleSide}));
    panel.position.set(x,y,z);panel.lookAt(0,0,0);room.add(panel);made.push(panel.geometry,panel.material);
  };
  softbox(-12,18,3,19,16,5,'#fff4e8');     // overhead left: the sheen that fades across the deck
  softbox(-21,3,7,9,20,7,'#ffe9d2');       // warm strip down the left wall
  softbox(22,8,6,5,22,6,'#dfe8ff');        // cool strip on the right edges
  softbox(-6,11,22,16,5,1.7,'#fff6ea');    // low bank behind the viewer, seen in the glass
  softbox(0,-13,17,34,13,1.4,'#ffeadb');   // bounce off a table, on the lower bevels
  softbox(-5,-20,-7,26,13,1.5,'#f6ebe2');   // and from under it, which shapes the front wall
  softbox(-5,-1,-21,12,16,2.4,'#e6ecff');  // rim light from behind, along the side walls
  const pmrem=new THREE.PMREMGenerator(renderer),target=pmrem.fromScene(room,.018,.1,100);
  pmrem.dispose();made.forEach(item=>item.dispose());return target;
}

export class Console3D{
  private renderer:THREE.WebGLRenderer;private scene=new THREE.Scene();private camera=new THREE.PerspectiveCamera(22.9,1.4,10,90);
  private environment:THREE.WebGLRenderTarget;private screenTexture:THREE.CanvasTexture;private keys:Key[]=[];
  private deck=new THREE.Group();private lid=new THREE.Group();
  private owned:{dispose():void}[]=[];private dirty=true;private yaw=0;private pitch=0;private opened=0;
  constructor(canvas:HTMLCanvasElement,screen:HTMLCanvasElement){
    const renderer=this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
    renderer.setClearColor(0,0);renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
    this.environment=studio(renderer);this.scene.environment=this.environment.texture;
    this.screenTexture=this.keep(new THREE.CanvasTexture(screen));this.screenTexture.colorSpace=THREE.SRGBColorSpace;this.screenTexture.anisotropy=8;
    this.build();this.light();
    this.deck.rotation.x=DECK_TILT;this.scene.add(this.deck,this.lid);this.poseLid(0);
  }
  private keep<T extends {dispose():void}>(item:T):T{this.owned.push(item);return item;}
  private add(group:THREE.Object3D,geometry:THREE.BufferGeometry,material:THREE.Material,shadow=true):THREE.Mesh{
    const mesh=new THREE.Mesh(this.keep(geometry),material);mesh.castShadow=shadow;mesh.receiveShadow=true;group.add(mesh);return mesh;
  }
  private build():void{
    const grain=this.keep(new THREE.CanvasTexture(brushed()));grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.repeat.set(.13,.13);grain.anisotropy=8;
    const metal=(color:string,roughness:number,bump:number):THREE.MeshPhysicalMaterial=>this.keep(new THREE.MeshPhysicalMaterial({color,metalness:1,roughness,roughnessMap:grain,bumpMap:grain,bumpScale:bump,anisotropy:.55}));
    const shell=metal('#a19b96',.62,.6),inset=metal('#4e4b4a',.85,.35),bezel=metal('#7b7673',.62,.35);
    const steel=this.keep(new THREE.MeshStandardMaterial({color:'#cfc8c0',metalness:1,roughness:.26}));
    const black=this.keep(new THREE.MeshStandardMaterial({color:'#060505',roughness:.85})),rubber=this.keep(new THREE.MeshStandardMaterial({color:'#0b0a0a',roughness:.6}));
    const copper=this.keep(new THREE.MeshPhysicalMaterial({color:'#ff8a36',metalness:1,roughness:.22,clearcoat:.4,clearcoatRoughness:.2}));

    // Each shell is two slabs, which leaves the fine seam that runs around its wall.
    const slabs=(group:THREE.Group,outline:Corner[],holes:Corner[][],depth:number):void=>{
      const front=depth*.64;this.add(group,plate(outline,holes,0,front,.13,6),shell);this.add(group,plate(outline,[],-front+.015,depth-front,.09,4),shell);
    };
    const notch=.46,lower:Corner[]=[[-LOWER.w/2,LOWER.bottom,1.25],[LOWER.w/2,LOWER.bottom,1.25],[LOWER.w/2,LOWER.top,1.1],[NOTCH,LOWER.top,.16],[NOTCH,LOWER.top-notch,.17],[-NOTCH,LOWER.top-notch,.17],[-NOTCH,LOWER.top,.16],[-LOWER.w/2,LOWER.top,1.1]];
    const upper:Corner[]=[[-UPPER.w/2,UPPER.bottom,1.1],[-NOTCH,UPPER.bottom,.16],[-NOTCH,UPPER.bottom+.38,.17],[NOTCH,UPPER.bottom+.38,.17],[NOTCH,UPPER.bottom,.16],[UPPER.w/2,UPPER.bottom,1.1],[UPPER.w/2,UPPER.top,1.25],[-UPPER.w/2,UPPER.top,1.25]];
    slabs(this.deck,lower,ROWS.map(row=>box(0,row.y,POCKET_W,row.h,.55)),LOWER.depth);
    slabs(this.lid,upper,[box(0,SCREEN.y,SCREEN.w+.85,SCREEN.h+.62,.6)],UPPER.depth);

    // Key plates sit down inside the deck, each key in its own open socket.
    ROWS.forEach((row,r)=>{
      const own=r?SLOTS.slice(5):SLOTS.slice(0,5);
      this.add(this.deck,plate(box(0,row.y,POCKET_W+.1,row.h+.1,.6),[],-.47,.06,.01,1),black,false);
      this.add(this.deck,plate(box(0,row.y,POCKET_W+.1,row.h+.1,.6),own.map(slot=>box(slot.x,slot.y,slot.w+.12,slot.h+.12,.27)),-.2,.3,.035,3),inset);
    });
    SLOTS.forEach((slot,i)=>{
      const map=this.keep(new THREE.CanvasTexture(legend(CAPS[i],slot)));map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=12;
      const inset=slot.w>1.5?.2:.14,aoMap=this.keep(new THREE.CanvasTexture(occlusion(slot,inset)));
      const plastic=this.keep(new THREE.MeshPhysicalMaterial({map,aoMap,vertexColors:true,roughness:.4,clearcoat:.45,clearcoatRoughness:.24,envMapIntensity:.85}));
      const mesh=this.add(this.deck,keycap(slot.w,slot.h,slot.w>4?.045:slot.w>1.5?.085:.055,inset),plastic);mesh.position.set(slot.x,slot.y,CAP_BASE);
      this.keys.push({mesh,slot,lift:0,speed:0,hover:false,down:false,tap:0});
    });

    // Screen: a stepped bezel, the lit panel, then glass that only adds its reflections.
    this.add(this.lid,plate(box(0,SCREEN.y,SCREEN.w+.95,SCREEN.h+.72,.65),[box(0,SCREEN.y,SCREEN.w+.16,SCREEN.h+.16,.42)],-.1,.3,.05,4),bezel);
    this.add(this.lid,plate(box(0,SCREEN.y,SCREEN.w+.2,SCREEN.h+.2,.42),[box(0,SCREEN.y,SCREEN.w-.02,SCREEN.h-.02,.34)],-.19,.2,.03,2),rubber);
    const panel=this.add(this.lid,new THREE.PlaneGeometry(SCREEN.w,SCREEN.h),this.keep(new THREE.MeshBasicMaterial({map:this.screenTexture,toneMapped:false})),false);panel.position.set(0,SCREEN.y,-.33);
    const pane=new THREE.PlaneGeometry(SCREEN.w,SCREEN.h,40,12),at=pane.attributes.position;
    for(let i=0;i<at.count;i++){const x=at.getX(i)/SCREEN.w*2,y=at.getY(i)/SCREEN.h*2;at.setZ(i,.1*(1-x*x)*(1-y*y*.6));}pane.computeVertexNormals();
    const glass=this.keep(new THREE.MeshPhysicalMaterial({color:'#000',roughness:.07,ior:1.52,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
    const window=this.add(this.lid,pane,glass,false);window.position.set(0,SCREEN.y,-.27);window.receiveShadow=false;

    // Socket-head screws, each turned to its own angle.
    const ring=new THREE.Shape().absarc(0,0,.205,0,Math.PI*2,false) as THREE.Shape,socket=new THREE.Path();
    for(let i=0;i<=6;i++){const a=i/6*Math.PI*2;if(i)socket.lineTo(Math.cos(a)*.105,Math.sin(a)*.105);else socket.moveTo(.105,0);}ring.holes=[socket];
    const raw=new THREE.ExtrudeGeometry(ring,{depth:.1,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelOffset:-.03,bevelSegments:3,curveSegments:24}),head=this.keep(toCreasedNormals(raw,.6));if(head!==raw)raw.dispose();
    const well=this.keep(new THREE.CircleGeometry(.275,32)),core=this.keep(new THREE.CircleGeometry(.12,6));
    const screw=(group:THREE.Group,x:number,y:number):void=>{
      const part=new THREE.Group();part.position.set(x,y,0);part.rotation.z=random()*Math.PI;
      const seat=new THREE.Mesh(well,black),bolt=new THREE.Mesh(head,steel),hole=new THREE.Mesh(core,black);seat.position.z=.006;bolt.position.z=-.02;hole.position.z=.03;bolt.castShadow=bolt.receiveShadow=true;
      part.add(seat,bolt,hole);group.add(part);
    };
    for(const side of [-1,1]){
      screw(this.lid,side*(UPPER.w/2-.62),UPPER.top-.62);screw(this.lid,side*(UPPER.w/2-.62),UPPER.bottom+.6);
      screw(this.deck,side*(LOWER.w/2-.5),LOWER.top-.6);screw(this.deck,side*(LOWER.w/2-.4),(ROWS[0].y-ROWS[0].h/2+ROWS[1].y+ROWS[1].h/2)/2);screw(this.deck,side*(LOWER.w/2-.62),LOWER.bottom+.62);
    }

    // The hinge: a ribbed copper barrel in a dark slot cut through both shells.
    const profile:THREE.Vector2[]=[new THREE.Vector2(0,-1.21),new THREE.Vector2(.3,-1.21)],ribs=17,fine=10;
    for(let i=0;i<=ribs*fine;i++)profile.push(new THREE.Vector2(.34+.085*Math.sqrt(Math.abs(Math.sin(i/fine*Math.PI))),-1.19+i/(ribs*fine)*2.38));
    profile.push(new THREE.Vector2(.3,1.21),new THREE.Vector2(0,1.21));
    const barrel=this.add(this.deck,new THREE.LatheGeometry(profile,40),copper);barrel.rotation.z=Math.PI/2;barrel.position.z=PIVOT;
    const pin=this.add(this.deck,new THREE.CylinderGeometry(.33,.33,2.5,32),black,false);pin.rotation.z=Math.PI/2;pin.position.z=PIVOT;
    const back=this.add(this.deck,new THREE.BoxGeometry(NOTCH*2+.5,1.5,.1),black,false);back.position.z=-.75;
  }
  private light():void{
    const key=new THREE.DirectionalLight('#fff3e6',1.9);key.position.set(-7,15,13);key.target.position.set(0,-1,-1);
    key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=3.2;key.shadow.bias=-.0004;key.shadow.normalBias=.025;
    Object.assign(key.shadow.camera,{left:-8.5,right:8.5,top:7,bottom:-7,near:4,far:34});key.shadow.camera.updateProjectionMatrix();
    this.scene.add(key,key.target);
  }
  private poseLid(fold:number):void{
    const tilt=LID_TILT+fold,c=Math.cos(DECK_TILT),s=Math.sin(DECK_TILT);
    // Both shells turn about the barrel's axis, which sits just under the deck's face.
    const py=-PIVOT*s,pz=PIVOT*c;this.lid.rotation.x=tilt;this.lid.position.set(0,py+PIVOT*Math.sin(tilt),pz-PIVOT*Math.cos(tilt));
  }
  private aim(yaw:number,pitch:number):void{
    const a=-.21+yaw,e=.1+pitch,d=32,x=-.05,y=-.41,z=.6;
    this.camera.position.set(x+d*Math.sin(a)*Math.cos(e),y+d*Math.sin(e),z+d*Math.cos(a)*Math.cos(e));this.camera.lookAt(x,y,z);this.camera.updateMatrixWorld();
  }
  resize(width:number,height:number):void{
    if(!width||!height)return;
    // Fine edges need the extra samples on ordinary screens too.
    this.renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio,1.5),2.5));this.renderer.setSize(width,height,false);
    this.camera.aspect=width/height;this.camera.updateProjectionMatrix();this.dirty=true;
  }
  /** Where a key's cap sits in the canvas when the keyboard is at rest, as fractions of its size. */
  bounds(index:number):{left:number;top:number;width:number;height:number}{
    this.aim(0,0);this.deck.updateMatrixWorld(true);
    const {slot}=this.keys[index],point=new THREE.Vector3();let l=1,t=1,r=0,b=0;
    for(const z of [0,CAP_TALL])for(const sx of [-1,1])for(const sy of [-1,1]){
      const s=z?.2:0;point.set(slot.x+sx*(slot.w/2-s),slot.y+sy*(slot.h/2-s),CAP_BASE+Math.max(z,.3)).applyMatrix4(this.deck.matrixWorld).project(this.camera);
      const x=point.x/2+.5,y=.5-point.y/2;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    }
    return {left:l,top:t,width:r-l,height:b-t};
  }
  hover(index:number,on:boolean):void{this.keys[index].hover=on;if(!on)this.keys[index].down=false;}
  press(index:number,down:boolean):void{this.keys[index].down=down;}
  /** A full press and release, for clicks that come from the keyboard. */
  tap(index:number):void{this.keys[index].tap=.12;}
  refreshScreen():void{this.screenTexture.needsUpdate=true;this.dirty=true;}
  update(dt:number,time:number,look:{x:number;y:number},reduced:boolean):void{
    let moving=false;
    for(const key of this.keys){
      key.tap=Math.max(0,key.tap-dt);
      const goal=key.down||key.tap>0?-.34:key.hover?.18:0;
      if(reduced){if(key.lift===goal)continue;key.lift=goal;key.speed=0;}
      else{
        if(Math.abs(goal-key.lift)<.0004&&Math.abs(key.speed)<.004){if(key.lift===goal)continue;key.lift=goal;key.speed=0;}
        // A sprung switch: quick, with one small overshoot.
        else for(let i=0,step=Math.min(dt,.05)/4;i<4;i++){key.speed+=((goal-key.lift)*900-key.speed*38)*step;key.lift+=key.speed*step;}
      }
      key.mesh.position.z=CAP_BASE+key.lift;moving=true;
    }
    if(reduced){this.opened=1;}
    if(this.opened<1||this.dirty&&reduced){
      this.opened=Math.min(1,this.opened+dt/1.15);this.poseLid(1.05*(1-this.opened)**3*(reduced?0:1));moving=true;
    }
    if(!reduced){
      const ease=1-Math.exp(-5*dt),yaw=look.x*.2+Math.sin(time*.55)*.018,pitch=look.y*.1+Math.sin(time*.43+1)*.01;
      this.yaw+=(yaw-this.yaw)*ease;this.pitch+=(pitch-this.pitch)*ease;
    }else if(!moving&&!this.dirty)return;
    if(moving||this.dirty)this.renderer.shadowMap.needsUpdate=true;
    this.aim(this.yaw,this.pitch);this.renderer.render(this.scene,this.camera);this.dirty=false;
  }
  dispose():void{this.owned.forEach(item=>item.dispose());this.environment.dispose();this.renderer.dispose();}
}
