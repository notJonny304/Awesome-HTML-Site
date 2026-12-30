// Procedural pixel-art sprites. Shapes are drawn at native pixel size, then an
// automatic outline + light/shadow pass gives every sprite a hand-pixeled look.
import { CROPS, type CropId } from './data';

export const TW = 48, TH = 24, TD = 8; // iso tile width, height, side depth (art pixels)
export const PW = 40, PH = 56; // plant sprite size; ground point at (20, 50)
const OUT = [10, 22, 18];
const BROWN = '#7a5c34';

type Ctx = CanvasRenderingContext2D;
const mk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; x.imageSmoothingEnabled = false; return [c, x] as const; };
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const R = (x: Ctx, c: string, a: number, b: number, w: number, h: number) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
const disc = (x: Ctx, c: string, cx: number, cy: number, rx: number, ry = rx) => { x.fillStyle = c; for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + .01)))); x.fillRect(cx - w, cy + y, w * 2 + 1, 1); } };

function polish(c: HTMLCanvasElement, outline = OUT) {
  const x = c.getContext('2d')!; const { width: w, height: h } = c; const im = x.getImageData(0, 0, w, h); const d = im.data;
  const a = (i: number, j: number) => (i < 0 || j < 0 || i >= w || j >= h ? 0 : d[(j * w + i) * 4 + 3]);
  const src = new Uint8ClampedArray(d);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4;
    if (src[k + 3]) {
      const tl = !a(i - 1, j) || !a(i, j - 1); const br = !a(i + 1, j) || !a(i, j + 1);
      const f = tl ? 1.22 : br ? 0.72 : 1;
      if (f !== 1) for (let q = 0; q < 3; q++) d[k + q] = Math.min(255, src[k + q] * f);
    } else if (a(i - 1, j) || a(i + 1, j) || a(i, j - 1) || a(i, j + 1)) { d[k] = outline[0]; d[k + 1] = outline[1]; d[k + 2] = outline[2]; d[k + 3] = 255; }
  }
  x.putImageData(im, 0, 0);
  return c;
}

function stem(x: Ctx, c: string, top: number, cx = 20) { R(x, c, cx - 1, top, 2, 50 - top); }
function leaf(x: Ctx, a: string, b: string, cx: number, cy: number, dir: 1 | -1) { disc(x, a, cx, cy, 5, 2); R(x, b, cx - (dir > 0 ? 4 : -1), cy, 4, 1); }

function drawCrop(x: Ctx, id: CropId, p: { a: string; b: string; c: string; fruit: string }) {
  switch (id) {
    case 'sprout': stem(x, p.b, 22); leaf(x, p.a, p.b, 13, 36, 1); leaf(x, p.a, p.b, 27, 31, -1); disc(x, p.fruit, 20, 17, 8); disc(x, p.a, 20, 17, 5); R(x, '#ffffff', 17, 13, 2, 2); return { fx: 20, fy: 18 };
    case 'cactus': R(x, p.b, 14, 18, 12, 32); disc(x, p.b, 20, 18, 6, 4); R(x, p.a, 15, 18, 6, 31); R(x, p.b, 7, 28, 4, 10); R(x, p.b, 7, 36, 8, 3); R(x, p.b, 29, 24, 4, 10); R(x, p.b, 25, 32, 8, 3);
      for (const [i, j] of [[16, 24], [23, 30], [17, 40], [24, 44], [9, 31], [31, 27]]) R(x, '#f3f7d0', i, j, 1, 1); disc(x, p.fruit, 20, 13, 4, 3); R(x, '#fff', 19, 12, 1, 1); return { fx: 20, fy: 30 };
    case 'berry': stem(x, p.c, 40); disc(x, p.b, 20, 32, 15, 12); disc(x, p.a, 18, 29, 11, 8);
      for (const [i, j] of [[10, 30], [16, 24], [25, 26], [29, 34], [13, 38], [22, 36], [20, 30]]) { disc(x, p.fruit, i, j, 2); R(x, '#fff', i - 1, j - 1, 1, 1); } return { fx: 20, fy: 33 };
    case 'shroom': R(x, '#efe2c4', 15, 30, 10, 20); R(x, '#d6c49c', 22, 30, 3, 20); disc(x, p.b, 20, 27, 17, 10); R(x, 'rgba(0,0,0,0)', 0, 0, 0, 0); x.clearRect(0, 28, 40, 10); R(x, '#efe2c4', 15, 30, 10, 20); disc(x, p.a, 18, 22, 12, 6);
      for (const [i, j, r] of [[11, 22, 2], [20, 18, 3], [28, 23, 2], [16, 26, 1]]) disc(x, p.fruit, i, j, r); return { fx: 20, fy: 38 };
    case 'tomato': stem(x, p.c, 10); for (const [i, j, d] of [[12, 40, 1], [28, 34, -1], [13, 24, 1], [27, 18, -1]] as const) leaf(x, p.a, p.b, i, j, d);
      for (const [i, j] of [[14, 30], [27, 26], [19, 16]]) { disc(x, p.fruit, i, j, 4); R(x, '#fff6c2', i - 2, j - 2, 2, 1); R(x, p.c, i, j - 5, 1, 2); } return { fx: 19, fy: 17 };
    case 'trap': stem(x, p.c, 28); leaf(x, '#58c95a', '#2f8a33', 12, 44, 1); leaf(x, '#58c95a', '#2f8a33', 28, 42, -1);
      disc(x, p.b, 20, 18, 15, 7); disc(x, p.a, 20, 15, 13, 4); R(x, '#3a0d12', 7, 20, 26, 4); disc(x, p.b, 20, 27, 12, 4);
      for (let i = 8; i < 33; i += 3) { R(x, p.fruit, i, 20, 1, 2); R(x, p.fruit, i + 1, 23, 1, 1); } return { fx: 20, fy: 14 };
    case 'tulip': stem(x, '#2f8a33', 22); leaf(x, '#58c95a', '#2f8a33', 13, 40, 1); leaf(x, '#58c95a', '#2f8a33', 27, 36, -1);
      disc(x, p.b, 20, 18, 9, 8); R(x, p.a, 12, 8, 5, 12); R(x, p.a, 23, 8, 5, 12); R(x, p.a, 17, 6, 6, 12); R(x, p.fruit, 18, 4, 4, 3); R(x, '#fff', 14, 10, 1, 3); return { fx: 20, fy: 19 };
  }
}

function face(x: Ctx, fx: number, fy: number, mood: number) {
  const k = '#0a1612';
  R(x, k, fx - 3, fy, 1, 2); R(x, k, fx + 3, fy, 1, 2);
  if (mood === 0) { R(x, k, fx - 1, fy + 3, 3, 1); R(x, k, fx - 2, fy + 2, 1, 1); R(x, k, fx + 2, fy + 2, 1, 1); R(x, '#ff8fb0', fx - 5, fy + 2, 2, 1); R(x, '#ff8fb0', fx + 4, fy + 2, 2, 1); }
  else if (mood === 1) R(x, k, fx - 1, fy + 3, 3, 1);
  else { R(x, k, fx - 1, fy + 3, 3, 1); R(x, k, fx - 2, fy + 4, 1, 1); R(x, k, fx + 2, fy + 4, 1, 1); R(x, '#7fd4ff', fx + 5, fy - 1, 1, 2); R(x, k, fx - 4, fy - 2, 2, 1); R(x, k, fx + 3, fy - 2, 2, 1); }
}

function brainrot(x: Ctx, fx: number, fy: number, chef: boolean) {
  const k = '#0a1612';
  disc(x, '#ffffff', fx - 5, fy, 4); disc(x, '#ffffff', fx + 5, fy - 1, 3); R(x, k, fx - 4, fy + 1, 2, 2); R(x, k, fx + 6, fy - 2, 2, 2);
  disc(x, '#3a0d12', fx, fy + 7, 6, 3); for (let i = fx - 5; i <= fx + 5; i += 2) R(x, '#ffffff', i, fy + 5, 1, 2);
  if (chef) { disc(x, '#ffffff', fx, fy - 12, 7, 4); R(x, '#ffffff', fx - 5, fy - 10, 11, 5); R(x, '#d9d9d9', fx - 5, fy - 6, 11, 1); }
  else { R(x, '#ffffff', 9, 50, 9, 4); R(x, '#ff4d6d', 9, 53, 9, 1); R(x, '#ffffff', 22, 50, 9, 4); R(x, '#3ad1ff', 22, 53, 9, 1); R(x, '#ffffff', 8, 52, 1, 2); R(x, '#ffffff', 31, 52, 1, 2); }
}

const cache = new Map<string, HTMLCanvasElement>();
/** stage: 0 seed, 1 sprout, 2 young, 3 ripe. rotLvl 0..3, 4 = brainrot */
export function plantSprite(id: CropId, stage: number, rotLvl: number, golden: boolean) {
  const key = `${id}-${stage}-${rotLvl}-${golden}`;
  const hit = cache.get(key); if (hit) return hit;
  const crop = CROPS.find(c => c.id === id)!;
  const t = Math.min(1, rotLvl / 3.2);
  const p = { a: mix(crop.pal.a, BROWN, t), b: mix(crop.pal.b, BROWN, t * .9), c: mix(crop.pal.c, '#3d2a14', t * .8), fruit: rotLvl >= 4 ? mix(crop.pal.fruit, '#8c7a3a', .7) : mix(crop.pal.fruit, BROWN, t * .7) };
  const [c, x] = mk(PW, PH);
  if (stage === 0) { disc(x, '#5a3d22', 20, 49, 6, 2); R(x, '#8a6038', 18, 47, 3, 2); R(x, crop.pal.a, 20, 44, 1, 3); }
  else if (stage === 1) { stem(x, p.b, 40); leaf(x, p.a, p.b, 16, 41, 1); leaf(x, p.a, p.b, 24, 39, -1); face(x, 20, 44, 0); }
  else {
    const [rc, rx] = mk(PW, PH); const f = drawCrop(rx, id, p);
    if (stage === 3) { if (rotLvl >= 4) brainrot(rx, f.fx, f.fy, CROPS.indexOf(crop) % 2 === 0); else face(rx, f.fx, f.fy, rotLvl === 0 ? 0 : rotLvl === 1 ? 1 : 2); }
    if (stage === 2) { x.drawImage(rc, 0, 0, PW, PH, 6, 17, PW * .7, PH * .7); face(x, 20, 40, 0); }
    else x.drawImage(rc, 0, 0);
  }
  polish(c, golden ? [140, 90, 0] : OUT);
  if (golden && stage === 3) { const g = c.getContext('2d')!; for (const [i, j] of [[4, 10], [34, 6], [36, 30], [3, 34], [20, 2]]) { R(g, '#fff3b0', i, j, 1, 3); R(g, '#fff3b0', i - 1, j + 1, 3, 1); } }
  cache.set(key, c); return c;
}

export function tileSprite(kind: 'grass' | 'soil' | 'wet' | 'locked', variant: number) {
  const key = `tile-${kind}-${variant}`; const hit = cache.get(key); if (hit) return hit;
  const [c, x] = mk(TW, TH + TD);
  const top = kind === 'grass' ? ['#3c8f4a', '#4aa557', '#347d41'] : kind === 'soil' ? ['#6b4426', '#7a4f2d', '#5c3920'] : kind === 'wet' ? ['#4a2f1b', '#563824', '#3e2716'] : ['#1d2b2a', '#223331', '#182423'];
  const L = kind === 'locked' ? '#121a19' : '#5a3a20', Rr = kind === 'locked' ? '#0d1413' : '#46301b';
  let seed = variant * 9301 + 49297; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let r = 0; r < TH; r++) {
    const hw = r < TH / 2 ? (r + 1) * 2 : (TH - r) * 2;
    for (let i = TW / 2 - hw; i < TW / 2 + hw; i++) { const n = rnd(); x.fillStyle = n < .12 ? top[2] : n > .9 ? top[1] : top[0]; x.fillRect(i, r, 1, 1); }
  }
  for (let r = 0; r < TD; r++) for (let i = 0; i < TW; i++) {
    const yTop = i < TW / 2 ? TH / 2 + Math.floor(i / 2) : TH / 2 + Math.floor((TW - 1 - i) / 2);
    x.fillStyle = (i < TW / 2 ? L : Rr); if (rnd() < .1) x.fillStyle = kind === 'locked' ? '#0a100f' : '#3b2715'; x.fillRect(i, yTop + r, 1, 1);
  }
  if (kind === 'grass') for (let k = 0; k < 7; k++) { const i = 10 + Math.floor(rnd() * 28), j = 5 + Math.floor(rnd() * 14); R(x, '#6fd07a', i, j, 1, 2); if (rnd() < .3) R(x, rnd() < .5 ? '#ffe66b' : '#ff9de2', i + 2, j, 1, 1); }
  if (kind === 'soil' || kind === 'wet') for (let k = 0; k < 4; k++) { const j = 7 + k * 3; R(x, kind === 'wet' ? '#2f1d10' : '#4d311a', 14 + k * 2, j, 12, 1); }
  if (kind === 'wet') for (let k = 0; k < 4; k++) R(x, '#7fd4ff', 12 + Math.floor(rnd() * 24), 6 + Math.floor(rnd() * 12), 1, 1);
  cache.set(key, c); return c;
}

export function gnomeSprite(frame: number) {
  const key = `gnome-${frame}`; const hit = cache.get(key); if (hit) return hit;
  const [c, x] = mk(16, 22);
  R(x, '#e23b3b', 5, 1, 6, 2); R(x, '#e23b3b', 4, 3, 8, 3); R(x, '#e23b3b', 7, 0, 2, 1); R(x, '#ffd1a8', 5, 6, 6, 3); R(x, '#0a1612', 6, 7, 1, 1); R(x, '#0a1612', 9, 7, 1, 1);
  R(x, '#f2f2f2', 4, 9, 8, 4); R(x, '#3b6fd6', 4, 12, 8, 5); R(x, '#5a3a20', frame ? 4 : 5, 17, 3, 3); R(x, '#5a3a20', frame ? 9 : 8, 17, 3, 3);
  cache.set(key, polish(c)); return c;
}
