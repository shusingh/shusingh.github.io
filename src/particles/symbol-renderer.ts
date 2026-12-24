import { mode, onMode } from '../lib/mode';
import { glyphs, glyphIndex } from './symbols';
import { smoothstep as sm, clamp } from './rng';
import { SYMBOLS, type FormDef } from './types';
const { sin, cos, PI, floor, min, max, sqrt } = Math;
const fract = (x: number) => x - floor(x);

// Cache each tint and brightness once so every frame only copies small sprites.
const cols = 12,
  rows = 16,
  tile = 25;
const inks = document.createElement('canvas');
inks.width = glyphs.length * tile;
inks.height = cols * rows * tile;
/** Night: paper warming to vermilion, brighter toward the viewer. */
function nightInk(t: number, b: number) {
  const bright = 0.3 + b * 0.91;
  return [1, 0.955 - 0.645 * t, 0.835 - 0.719 * t].map((x) => min(255, Math.round(255 * x * bright)));
}
/** Day: teal through ochre to vermilion, darker toward the viewer and thinning into the pale ground behind. */
const DAY_GROUND = [222, 233, 226];
const DAY_INKS = [
  [8, 78, 78],
  [178, 92, 44],
  [212, 50, 10],
];
function dayInk(t: number, b: number) {
  const i = min(1, floor(t * 2)),
    f = t * 2 - i,
    depth = 0.5 + 0.5 * b ** 0.8;
  return DAY_GROUND.map((g, k) => Math.round(g + (DAY_INKS[i][k] + (DAY_INKS[i + 1][k] - DAY_INKS[i][k]) * f - g) * depth));
}
function loadInk() {
  const ink = mode() === 'light' ? dayInk : nightInk;
  const c = inks.getContext('2d')!;
  c.clearRect(0, 0, inks.width, inks.height);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '600 20px "M PLUS 1 Code", monospace';
  for (let a = 0; a < cols; a++)
    for (let b = 0; b < rows; b++) {
      c.fillStyle = `rgb(${ink(a / (cols - 1), b / (rows - 1)).join(',')})`;
      for (let k = 0; k < glyphs.length; k++) c.fillText(glyphs[k], (k + 0.5) * tile, (a * rows + b + 0.525) * tile);
    }
}
loadInk();
// Registered before any engine's own listener, so the ink has changed by the time the hero redraws.
onMode(loadInk);
const faceLoaded = document.fonts.load('600 20px "M PLUS 1 Code"', '01+{').then(loadInk, () => {});
export class CanvasRenderer {
  cam = { halfH: 1, halfW: 1, distance: 4 };
  ctx: CanvasRenderingContext2D;
  w = 0;
  h = 0;
  dpr = 1;
  f = 1;
  yaw = 0;
  pitch = 0;
  ca!: Float32Array;
  cb!: Float32Array;
  sa!: Float32Array;
  sb!: Float32Array;
  order!: Float32Array;
  seed!: Float32Array;
  rand!: Float32Array;
  points!: Float32Array;
  next!: Int32Array;
  depthMap = new Int16Array(384 * 384);
  stack = new Int32Array(0);
  bins = new Int32Array(64);
  el: HTMLElement;
  constructor(private canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas unavailable');
    this.ctx = context;
    this.el = canvas.parentElement!;
    faceLoaded.then(() => {
      if (canvas.isConnected) this.el.dispatchEvent(new Event('symbol-options'));
    });
  }
  allocate(n: number, seed: Float32Array) {
    this.stack = new Int32Array(n);
    this.seed = seed;
    this.rand = Float32Array.from(seed, (t) => fract(37.719 * t + sin(61 * t)));
    this.points = new Float32Array(n * 6);
    this.next = new Int32Array(n);
  }
  setLook(ca: Float32Array, cb: Float32Array, sa: Float32Array, sb: Float32Array, order: Float32Array) {
    Object.assign(this, { ca, cb, sa, sb, order });
  }
  resize(w: number, h: number, dpr: number, extent: number) {
    this.dpr = dpr;
    this.w = this.canvas.width = Math.round(w * dpr);
    this.h = this.canvas.height = Math.round(h * dpr);
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'low';
    this.setExtent(extent);
  }
  setExtent(extent: number) {
    const H = extent * max(1, this.h / this.w);
    this.cam.halfH = H;
    this.cam.halfW = (H * this.w) / this.h;
    this.cam.distance = H / Math.tan(PI / 12);
    this.f = this.h / (2 * H);
  }
  sway(yaw: number, pitch: number) {
    this.yaw = yaw;
    this.pitch = pitch;
  }
  render(pos: Float32Array, alpha: Float32Array, n: number, t: number, mix: number, def: FormDef) {
    const { id } = def,
      set = { ...SYMBOLS, ...def.symbols };
    const W = this.w,
      H = this.h,
      D = this.cam.distance,
      f = this.f,
      ctx = this.ctx;
    ctx.clearRect(0, 0, W, H);
    const Y = cos(this.yaw),
      yS = sin(this.yaw),
      P = cos(this.pitch),
      pS = sin(this.pitch);
    const erosion = this.el.dataset.erosion !== 'false',
      decode = this.el.dataset.decode !== 'false';
    const short = min(W, H),
      band = fract((t + 2.42) * 0.16) * 3.4 - 1.7;
    const diameter = f * set.size * sqrt(2680 / n);
    const data = this.points,
      next = this.next,
      bins = this.bins;
    bins.fill(-1);
    for (let i = 0; i < n; i++) {
      const opacity = alpha[i];
      if (opacity < 0.03) continue;
      const k = 3 * i,
        sd = this.seed[i],
        rn = this.rand[i],
        phase = sd * 6.283;
      const a = pos[k],
        b = pos[k + 1],
        c = pos[k + 2];
      let x = a * Y - c * yS,
        z = c * Y + a * yS,
        y = b * P + z * pS;
      z = z * P - b * pS;
      let loose = 0,
        fade = 1;
      if (erosion) {
        const field = 0.62 * x + 0.34 * y + 0.1 * z + 0.1 * sin(y * 8 + t * 0.5) + 0.07 * sin(x * 13 - t * 0.35);
        loose = sm(set.wear, set.wear + 0.405, field + 0.28 * (rn - 0.5)) * sm(0.25, 0.74, fract(51.47 * sd));
        if (loose > 0.001) {
          const life = fract(sd * 7 + t * (0.09 + 0.08 * rn)),
            d = loose * life * life;
          x += d * (0.75 * (0.25 + 0.9 * rn) + 0.14 * sin(t * 0.8 + y * 9 + phase));
          y += d * (0.3 * (0.25 + 0.9 * rn) + 0.13 * cos(t * 0.7 + x * 8 + sd * 9));
          z += d * 0.15;
          fade = 1 - sm(0.36, 1, life) * sm(0.01, 0.45, loose);
        }
      }
      const per = D / (D - z),
        sx = W / 2 + x * f * per,
        sy = H / 2 - y * f * per;
      const edge = sm(0, min(short * 0.115, 76 * this.dpr), min(sx, sy, W - sx, H - sy));
      if (edge < 0.02) continue;
      const diff = 0.8 * x - 0.6 * y - band;
      const hit = decode ? sm(-0.42, 0, diff) * (1 - sm(0, 0.05, diff)) : 0;
      const tick = floor((decode ? t : 0) * (hit > 0.08 ? 7 : 0.12 + 0.2 * rn) + sd * 60);
      const v = fract(sin(tick * 12.9898 + sd * 78.233) * 43758.5453);
      const g = glyphIndex(v);
      const m = clamp((mix - this.order[i] * 0.55) / 0.45, 0, 1);
      const r = this.ca[k] + (this.cb[k] - this.ca[k]) * m,
        gc = this.ca[k + 1] + (this.cb[k + 1] - this.ca[k + 1]) * m;
      const tint = clamp((0.955 - gc / max(0.01, r)) / 0.645, 0, 1) * (1 - hit * (id === 'silk' ? 0.77 : 0.4));
      const bright = clamp((r * (1 + 0.25 * z) * (1.0 + 0.13 * rn) + hit * 0.32 - 0.3) / 0.91, 0, 1);
      const row = Math.round(tint * (cols - 1)) * rows + Math.round(bright * (rows - 1));
      const extra = clamp(this.sa[i] + m * (this.sb[i] - this.sa[i]) - 1.08, -0.23, 0.42);
      const s = diameter * (0.6 + 0.4 * per) * (1 + extra * 0.27 + hit * 0.17) * (short / this.dpr < 240 ? 1.2 : 1);
      const o = i * 6;
      data[o] = sx;
      data[o + 1] = sy;
      data[o + 2] = s;
      data[o + 3] = min(1, opacity * 1.38 + 0.08 * hit) * fade * edge;
      data[o + 4] = g;
      data[o + 5] = row;
      const depth = clamp(floor(31 + z * 58 + (tint > 0.9 ? 3 : 0)), 0, 63);
      next[i] = bins[depth];
      bins[depth] = i;
    }
    // Visit the nearest layer first. Fade symbols behind it and shrink close neighbours
    // rather than letting overlapping letters obscure a fold in the ribbon or the shell.
    const depthMap = this.depthMap;
    depthMap.fill(0);
    const cell = max(1, diameter * 0.73, max(W, H) / 375);
    for (let depth = 63; depth >= 0; depth--) {
      for (let i = bins[depth]; i >= 0; i = next[i]) {
        const o = i * 6,
          u = data[o] / cell + 2,
          v = data[o + 1] / cell + 2;
        const key = floor(u) + 384 * floor(v);
        let darken = 0,
          crush = 0;
        for (let b = -1; b <= 1; b++)
          for (let a = -1; a <= 1; a++) {
            for (let j = depthMap[key + a + b * 384] - 1; j >= 0; j = this.stack[j]) {
              const dx = data[o] - data[j * 6],
                dy = data[o + 1] - data[j * 6 + 1];
              const dz = pos[j * 3 + 2] - pos[i * 3 + 2];
              const q = (1.34 * dx * dx + 0.77 * dy * dy) / (diameter * diameter);
              if (q > 0.54) continue;
              darken = max(darken, sm(0.02, 0.115, dz) * (1 - sm(0.05, 0.54, q)));
              crush = max(crush, 1 - sm(0.015, 0.13, q));
            }
          }
        const accent = data[o + 5] >= 9 * rows && id === 'penrose';
        if (!accent) {
          data[o + 3] *= (1 - 0.94 * darken) * (1 - 0.36 * crush);
          data[o + 2] *= 1 - 0.13 * crush;
        }
        if (data[o + 3] > 0.32) {
          this.stack[i] = depthMap[key] - 1;
          depthMap[key] = i + 1;
        }
      }
    }
    for (let depth = 0; depth < 64; depth++) {
      for (let i = bins[depth]; i >= 0; i = next[i]) {
        const o = i * 6,
          s = data[o + 2];
        ctx.globalAlpha = data[o + 3];
        ctx.drawImage(
          inks,
          data[o + 4] * tile,
          data[o + 5] * tile,
          tile,
          tile,
          data[o] - s * 0.5,
          data[o + 1] - s * 0.5,
          s,
          s
        );
      }
    }
    ctx.globalAlpha = 1;
  }
}
