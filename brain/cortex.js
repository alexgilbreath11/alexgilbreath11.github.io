import * as THREE from 'https://unpkg.com/three@0.184.0/build/three.module.js';

/**
 * The folded cortex, as an even triangle mesh.
 *
 * The folds are grown, not drawn: every point is pushed toward its near neighbours and away
 * from its farther ones until ridges of one steady width fill the surface. The named fissures
 * are held down while that happens, so the gyri beside them line up along them as real ones do.
 */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const bell = (v, w) => Math.exp(-(v / w) * (v / w));

/** Subdivided icosahedron: unit directions plus triangle indices. */
function icosphere(levels) {
  const t = (1 + Math.sqrt(5)) / 2;
  let points = [-1,t,0, 1,t,0, -1,-t,0, 1,-t,0, 0,-1,t, 0,1,t, 0,-1,-t, 0,1,-t, t,0,-1, t,0,1, -t,0,-1, -t,0,1];
  const unit = i => { const l = Math.hypot(points[i], points[i + 1], points[i + 2]); points[i] /= l; points[i + 1] /= l; points[i + 2] /= l; };
  for (let i = 0; i < 36; i += 3) unit(i);
  let faces = [0,11,5, 0,5,1, 0,1,7, 0,7,10, 0,10,11, 1,5,9, 5,11,4, 11,10,2, 10,7,6, 7,1,8, 3,9,4, 3,4,2, 3,2,6, 3,6,8, 3,8,9, 4,9,5, 2,4,11, 6,2,10, 8,6,7, 9,8,1];
  const parents = [];
  for (let level = 0; level < levels; level++) {
    const made = new Map(), next = new Array(faces.length * 4), edges = [];
    const middle = (a, b) => {
      const key = a < b ? a * 1048576 + b : b * 1048576 + a;
      let index = made.get(key);
      if (index === undefined) {
        index = points.length / 3; made.set(key, index); edges.push(a, b);
        points.push(points[a * 3] + points[b * 3], points[a * 3 + 1] + points[b * 3 + 1], points[a * 3 + 2] + points[b * 3 + 2]);
        unit(index * 3);
      }
      return index;
    };
    for (let f = 0, o = 0; f < faces.length; f += 3) {
      const a = faces[f], b = faces[f + 1], c = faces[f + 2], ab = middle(a, b), bc = middle(b, c), ca = middle(c, a);
      next[o++] = a; next[o++] = ab; next[o++] = ca; next[o++] = b; next[o++] = bc; next[o++] = ab;
      next[o++] = c; next[o++] = ca; next[o++] = bc; next[o++] = ab; next[o++] = bc; next[o++] = ca;
    }
    faces = next; parents.push(edges);
  }
  return { points: Float32Array.from(points), faces: Uint32Array.from(faces), lastEdges: parents[levels - 1] };
}

/** The unfolded brain: overall proportions, temporal lobes, flat underside. */
function bulk(dx, dy, dz, out, o) {
  const f = Math.max(dz, 0), b = Math.max(-dz, 0);
  let sx = .74, sy = .68;
  sx *= (1 - .24 * f * f) * (1 - .30 * b * b); sy *= (1 - .10 * f * f) * (1 - .22 * b * b);
  if (dy < 0) sy *= .70;
  let x = dx * sx, y = dy * sy, z = dz;
  // Temporal lobe: hangs low at the side and stops in a rounded pole, short of the frontal lobe.
  const t = bell(Math.abs(x) - .56, .36) * bell(y + .28, .32) * smooth(.56, .26, z) * smooth(-.84, -.24, z);
  x += Math.sign(x) * .13 * t; y -= .17 * t;
  // The frontal lobe's floor is nearly flat and sits higher than the temporal lobe.
  y += .16 * smooth(.30, .62, z) * smooth(-.02, -.42, y);
  // Room for the cerebellum under the occipital lobe.
  y += .13 * smooth(-.34, -.84, z) * smooth(.02, -.40, y);
  z -= .05 * b * b; y -= .04 * b * b;
  out[o] = x; out[o + 1] = y; out[o + 2] = z;
}

/** 0-1 masks for the named fissures at a point of the unfolded brain. */
function fissures(x, y, z) {
  const side = Math.abs(x);
  const sylvian = bell(y - (-.10 - .26 * z + .018 * Math.sin(z * 13)), .020) * smooth(.26, .44, side) * smooth(-.50, -.32, z) * smooth(.66, .50, z);
  const central = bell(z - .20 + .38 * side - .10 * Math.sin(y * 9), .020) * smooth(-.02, .12, y) * smooth(.04, .10, side);
  const between = bell(x, .024) * Math.max(smooth(-.30, .05, y), smooth(.45, .7, z), smooth(-.5, -.7, z));
  return { sylvian, central, between };
}

export function buildCortex({ levels = 7, wave = .72, seed = 11 } = {}) {
  // Grow the pattern one level coarser than the mesh that is drawn.
  const { points: dirs, faces, lastEdges } = icosphere(levels);
  const total = dirs.length / 3, coarse = total - lastEdges.length / 2;
  const base = new Float32Array(total * 3);
  for (let i = 0; i < total * 3; i += 3) bulk(dirs[i], dirs[i + 1], dirs[i + 2], base, i);

  // Coarse neighbours are exactly the pairs whose midpoints made the fine level.
  const degree = new Uint8Array(coarse), near = new Int32Array(coarse * 6).fill(-1), weight = new Float32Array(coarse * 6);
  const spacing = 1.09 / Math.sqrt(coarse / 10), unit = spacing * spacing;
  for (let e = 0; e < lastEdges.length; e += 2) {
    const a = lastEdges[e], b = lastEdges[e + 1];
    const d = (base[a * 3] - base[b * 3]) ** 2 + (base[a * 3 + 1] - base[b * 3 + 1]) ** 2 + (base[a * 3 + 2] - base[b * 3 + 2]) ** 2;
    // Vary local fold spacing across the cortex.
    const spread = 1 + .29*Math.sin(10*base[a*3]+6*base[a*3+1])*Math.cos(9*base[a*3+2]);
    const w = Math.min(.16, .075 * spread * unit / Math.max(d, 1e-9));
    near[a * 6 + degree[a]] = b; weight[a * 6 + degree[a]++] = w; near[b * 6 + degree[b]] = a; weight[b * 6 + degree[b]++] = w;
  }
  const blur = (from, to) => {
    for (let i = 0, k = 0; i < coarse; i++, k += 6) {
      const own = from[i]; let sum = own;
      for (let j = 0; j < degree[i]; j++) sum += weight[k + j] * (from[near[k + j]] - own);
      to[i] = sum;
    }
  };
  let state = seed;
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  let u = new Float32Array(coarse), a = new Float32Array(coarse), b = new Float32Array(coarse);
  const held = new Float32Array(coarse);
  for (let i = 0; i < coarse; i++) {
    u[i] = random() * 2 - 1;
    const f = fissures(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]);
    held[i] = Math.max(f.sylvian, f.central, f.between);
  }
  const inner = Math.round(4 * wave), outer = Math.round(14 * wave);
  for (let round = 0; round < 34; round++) {
    a.set(u);
    for (let i = 0; i < inner; i++) { blur(a, b); [a, b] = [b, a]; }
    const close = Float32Array.from(a);
    for (let i = inner; i < outer; i++) { blur(a, b); [a, b] = [b, a]; }
    for (let i = 0; i < coarse; i++) {
      const push = Math.tanh(8 * (close[i] - a[i]) + .12 * (1 - Math.abs(close[i])));
      u[i] = push * (1 - held[i]) - held[i];
    }
  }
  // Softening the finished pattern turns flat-topped ridges into slopes, so the cut-off below can
  // leave wide crests with narrow valleys between them.
  for (let i = 0; i < 6; i++) { blur(u, b); [u, b] = [b, u]; }

  const fold = new Float32Array(total); fold.set(u.subarray(0, coarse));
  for (let i = coarse, e = 0; i < total; i++, e += 2) fold[i] = (u[lastEdges[e]] + u[lastEdges[e + 1]]) / 2;

  const position = new Float32Array(total * 3), sulc = new Float32Array(total);
  for (let i = 0, o = 0; i < total; i++, o += 3) {
    const x = base[o], y = base[o + 1], z = base[o + 2], length = Math.hypot(x, y, z);
    const f = fissures(x, y, z), v = fold[i];
    // Broad round crests, narrow valleys; the basal surface is calmer.
    const crest = Math.pow(clamp((v + .78) / 1.5, 0, 1), .42), valley = smooth(-.12, -.72, v);
    const calm = 1 - .55 * smooth(-.22, -.40, y) * smooth(.42, .2, Math.abs(x));
    const relief = Math.sin(26*x+13*z)*Math.cos(23*y-11*x)*Math.sin(18*z-8*y);
    const crease = Math.sin(42*x+18*y+2*Math.sin(22*z))*Math.cos(37*z-14*y);
    const height = ((.060+.011*relief)*crest - .029*valley + .003*crease) * calm - .060 * f.sylvian - .016 * f.central - .11 * f.between;
    const k = (length + height) / length;
    position[o] = x * k; position[o + 1] = y * k; position[o + 2] = z * k;
    sulc[i] = clamp(1 - crest + .25 * valley, 0, 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('aSulc', new THREE.BufferAttribute(sulc, 1));
  geometry.setIndex(new THREE.BufferAttribute(faces, 1));
  geometry.computeVertexNormals();
  return { geometry, surface: sampler(dirs, position, sulc, lastEdges, coarse) };
}

/** Surface point in any direction, for the things that lie on the cortex (vessels, neurons). */
function sampler(dirs, position, sulc) {
  const rows = 160, columns = 320, cells = new Map();
  const cell = (x, y, z) => Math.min(rows - 1, Math.floor(Math.acos(clamp(y, -1, 1)) / Math.PI * rows)) * columns + Math.floor((Math.atan2(z, x) / (2 * Math.PI) + .5) * columns) % columns;
  for (let i = 0; i < sulc.length; i++) {
    const key = cell(dirs[i * 3], dirs[i * 3 + 1], dirs[i * 3 + 2]), list = cells.get(key);
    if (list) list.push(i); else cells.set(key, [i]);
  }
  return d => {
    const key = cell(d.x, d.y, d.z), row = Math.floor(key / columns), column = key % columns;
    // Cells narrow toward the poles, so look across more of them there.
    const reach = Math.min(columns / 2, Math.ceil(1.5 / Math.max(.01, Math.sin((row + .5) / rows * Math.PI))));
    const p = new THREE.Vector3(); let sum = 0, groove = 0;
    for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1); r++) for (let c = -reach; c <= reach; c++) {
      for (const i of cells.get(r * columns + (column + c + columns) % columns) || []) {
        const gap = (dirs[i * 3] - d.x) ** 2 + (dirs[i * 3 + 1] - d.y) ** 2 + (dirs[i * 3 + 2] - d.z) ** 2;
        const w = 1 / (gap * gap + 1e-12);
        sum += w; groove += w * sulc[i]; p.x += w * position[i * 3]; p.y += w * position[i * 3 + 1]; p.z += w * position[i * 3 + 2];
      }
    }
    return { p: p.divideScalar(sum || 1), sulc: groove / (sum || 1) };
  };
}
