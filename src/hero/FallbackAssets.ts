import { CanvasTexture, SRGBColorSpace, Texture, TextureLoader } from 'three';
import { EXPRESSIONS, type Expression } from './ExpressionController';
export interface PortraitAssets { expressions: Record<Expression, Texture>; depth: Texture; fallback: boolean; missing: string[] }
function canvas(): HTMLCanvasElement { const c = document.createElement('canvas'); c.width = 768; c.height = 1024; return c; }
function studioTexture(expression: Expression, depth = false): Texture {
  const c = canvas(), g = c.getContext('2d')!;
  const body = new Path2D();
  body.moveTo(50,1024);body.bezierCurveTo(65,770,145,716,292,694);body.lineTo(310,610);body.lineTo(458,610);body.lineTo(476,694);body.bezierCurveTo(623,716,703,770,718,1024);body.closePath();
  const light = g.createRadialGradient(335,470,20,395,570,520);
  light.addColorStop(0,depth?'#f1f1f1':'#62515a');light.addColorStop(.5,depth?'#aaa':'#302934');light.addColorStop(1,depth?'#333':'#0b0a10');
  g.fillStyle=light;g.fill(body);g.beginPath();g.ellipse(384,465,133,192,0,0,Math.PI*2);g.fill();
  if(!depth){
    g.strokeStyle='#bba99b55';g.lineWidth=2;g.beginPath();g.ellipse(384,465,133,192,0,Math.PI*.95,Math.PI*1.8);g.stroke();
    const shift=expression.includes('left')?-24:expression.includes('right')?24:0;
    const up=expression.includes('up')?-12:expression.includes('down')?10:0, shocked=expression==='shocked';
    g.fillStyle='#c1aaa5';
    for(const x of [337,431]){g.beginPath();g.ellipse(x+shift,452+up,shocked?16:13,shocked?17:5,0,0,Math.PI*2);g.fill();g.fillStyle='#131016';g.beginPath();g.ellipse(x+shift+Math.sign(shift)*5,452+up+Math.sign(up)*2,4,shocked?9:4,0,0,Math.PI*2);g.fill();g.fillStyle='#c1aaa5';}
    g.strokeStyle='#ad929357';g.lineWidth=3;g.beginPath();g.moveTo(386+shift,465);g.lineTo(374+shift,512);g.lineTo(394+shift,514);g.stroke();
    g.fillStyle='#100c12';g.beginPath();g.ellipse(384+shift,559,shocked?22:25,shocked?29:3,0,0,Math.PI*2);g.fill();
    g.strokeStyle='#97818b44';g.beginPath();g.moveTo(205,781);g.quadraticCurveTo(384,850,564,781);g.stroke();
  }
  const texture=new CanvasTexture(c);if(!depth)texture.colorSpace=SRGBColorSpace;return texture;
}
/** A missing direction borrows its nearest supplied neighbour, so a partial photo set never flashes a test silhouette. */
const FALLBACK:Record<Expression,Expression[]>={
  'idle':[],'shocked':['idle'],
  'look-left':['idle'],'look-right':['idle'],'look-up':['idle'],'look-down':['idle'],
  'look-up-left':['look-up','look-left','idle'],'look-up-right':['look-up','look-right','idle'],
  'look-down-left':['look-down','look-left','idle'],'look-down-right':['look-down','look-right','idle'],
};
export async function loadPortraitAssets(): Promise<PortraitAssets> {
  const loader=new TextureLoader(), missing:string[]=[];
  const results=await Promise.all(EXPRESSIONS.map(async name=>{
    const url=`${import.meta.env.BASE_URL}images/alex-${name}.png`;
    try {const t=await loader.loadAsync(url);t.colorSpace=SRGBColorSpace;return [name,t] as const;}
    catch {missing.push(`alex-${name}.png`);return [name,null] as const;}
  }));
  const photos=Object.fromEntries(results) as Record<Expression,Texture|null>;
  const anyPhoto=Object.values(photos).some(Boolean);
  const expressions=Object.fromEntries(EXPRESSIONS.map(name=>{
    const photo=photos[name]??(anyPhoto?FALLBACK[name].map(n=>photos[n]).find(Boolean):null);
    return [name,photo??studioTexture(name)];
  })) as Record<Expression,Texture>;
  let depth:Texture;
  try{depth=await loader.loadAsync(`${import.meta.env.BASE_URL}images/alex-depth.png`);}catch{missing.push('alex-depth.png');depth=studioTexture('idle',true);}
  return {expressions,depth,fallback:missing.length>0,missing};
}
