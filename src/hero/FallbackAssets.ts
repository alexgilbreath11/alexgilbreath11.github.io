import { LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace, Texture, TextureLoader } from 'three';
import { EXPRESSIONS, type Expression } from './ExpressionController';
export interface PortraitAssets {
  /** Photos loaded so far. The straight-ahead one is always there; the rest arrive just after it. */
  expressions: Partial<Record<Expression, Texture>> & { idle: Texture };
  onPhoto: ((texture: Texture) => void) | null;
  fallback: boolean; missing: string[];
}
/** Where the face sits in each photo, [x, y, size], from its eyes and nose. A change of gaze carries the head along this path instead of showing two faces at once. */
export const FACES: Record<Expression, readonly [number, number, number]> = {
  'idle': [.5131, .5873, 1], 'look-left': [.5019, .5922, 1], 'look-up-left': [.5124, .5990, 1], 'look-up': [.5218, .6147, 1], 'look-up-right': [.5280, .6154, 1],
  'look-right': [.5406, .6010, 1], 'look-down-right': [.5465, .5916, 1], 'look-down': [.5357, .5787, 1], 'look-down-left': [.5128, .5678, 1], 'shocked': [.5210, .6046, 1.096], 'crossed': [.5151, .5788, 1],
};
/** A direction that has not loaded borrows its nearest neighbour. */
const NEIGHBOURS: Partial<Record<Expression, Expression[]>> = {
  'look-up-left': ['look-up', 'look-left'], 'look-up-right': ['look-up', 'look-right'],
  'look-down-left': ['look-down', 'look-left'], 'look-down-right': ['look-down', 'look-right'],
};
export function available(assets: PortraitAssets, wanted: Expression): Expression {
  return [wanted, ...(NEIGHBOURS[wanted] ?? [])].find(name => assets.expressions[name]) ?? 'idle';
}
/** Resolves once the straight-ahead photo is ready, so the page never waits for all of them. */
export async function loadPortraitAssets(): Promise<PortraitAssets> {
  const loader = new TextureLoader(), missing: string[] = [];
  // Phones get the half-size set: less to download and a quarter of the video memory.
  const folder = `${import.meta.env.BASE_URL}images/portrait/${Math.min(innerWidth, innerHeight) < 600 ? 'small/' : ''}`;
  const load = async (name: Expression): Promise<Texture | null> => {
    try {
      const texture = await loader.loadAsync(`${folder}alex-${name}.webp`);
      texture.colorSpace = SRGBColorSpace; texture.minFilter = LinearMipmapLinearFilter; texture.magFilter = LinearFilter; texture.anisotropy = 4;
      return texture;
    } catch { missing.push(`alex-${name}.webp`); return null; }
  };
  const idle = await load('idle');
  const assets: PortraitAssets = { expressions: { idle: idle ?? new Texture(document.createElement('canvas')) }, onPhoto: null, fallback: !idle, missing };
  void (async () => {
    // The shocked face first: one scroll is all it takes to need it.
    for (const name of ['shocked', ...EXPRESSIONS.filter(n => n !== 'idle' && n !== 'shocked')] as Expression[]) {
      const texture = await load(name);
      if (texture) { assets.expressions[name] = texture; assets.onPhoto?.(texture); }
    }
  })();
  return assets;
}
