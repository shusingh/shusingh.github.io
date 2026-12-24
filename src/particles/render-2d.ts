import { mode, type Mode } from '../lib/mode';
import { dayColour } from './day';
import { clamp, smoothstep } from './rng';
import { glyphs, glyphIndex } from './symbols';

type Values = ArrayLike<number>;

/** Thin the dense drawing into one symbol per cell, preferring the bright strokes to the haze.
 * Keep the original order so waves, reeds and reflections can still move independently. */
export function thin(pos: Values, colors: Values, alphas: Values, spacing: number) {
  const cells = new Map<number, number>();
  for (let i = 0; i < alphas.length; i++) {
    if (alphas[i] < 0.025) continue;
    const key = Math.floor(pos[i * 3] / spacing) + 4096 * Math.floor(pos[i * 3 + 1] / (1.3 * spacing));
    const previous = cells.get(key);
    if (previous === undefined || alphas[i] > alphas[previous]) cells.set(key, i);
  }
  const indices = [...cells.values()].sort((a, b) => a - b);
  const select = (values: Values) =>
    Float32Array.from(indices.flatMap((i) => [values[3 * i], values[3 * i + 1], values[3 * i + 2]]));
  return { pos: select(pos), colors: select(colors), alphas: Float32Array.from(indices, (i) => alphas[i]), indices };
}

const tile = 24;
/** Small scenes have flat colours. Cache a single row of symbols per colour, including the decode highlight. */
export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D;
  private sheet = document.createElement('canvas');
  private rows: Uint8Array;
  /** Each colour, as written for the night, and its row in the sheet. */
  private palette = new Map<string, number>([['#fff5d9', 0]]);
  private inked: Mode | null = null;
  private scale = 1;
  private size = 1;
  private edge = 1;
  constructor(
    private canvas: HTMLCanvasElement,
    colors: Values,
    private shore = false
  ) {
    this.ctx = canvas.getContext('2d')!;
    this.rows = new Uint8Array(colors.length / 3);
    for (let i = 0; i < this.rows.length; i++) {
      const k = i * 3;
      const color = '#' + [colors[k], colors[k + 1], colors[k + 2]].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
      if (!this.palette.has(color)) this.palette.set(color, this.palette.size);
      this.rows[i] = this.palette.get(color)!;
    }
  }
  /** Draws the sheet of symbols in the colours of the current theme. */
  private ink(now: Mode) {
    this.inked = now;
    this.sheet.width = tile * glyphs.length;
    this.sheet.height = tile * this.palette.size;
    const ctx = this.sheet.getContext('2d')!;
    ctx.font = '600 20px "M PLUS 1 Code", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [color, row] of this.palette) {
      ctx.fillStyle = now === 'light' ? dayColour(color) : color;
      for (let g = 0; g < glyphs.length; g++) ctx.fillText(glyphs[g], (g + 0.5) * tile, (row + 0.525) * tile);
    }
  }
  resize(w: number, h: number, dpr: number, extent: number) {
    this.canvas.width = Math.max(1, Math.round(w * dpr));
    this.canvas.height = Math.max(1, Math.round(h * dpr));
    this.scale = Math.min(this.canvas.width, this.canvas.height) / (2 * extent);
    this.size = this.shore ? (9 * this.scale) / 158.5 : Math.max(6 * dpr, this.scale * 0.078);
    this.edge = this.shore ? 0 : 0.2 * Math.min(this.canvas.width, this.canvas.height);
  }
  render(pos: Values, alpha: Values, time: number) {
    const now = mode();
    if (now !== this.inked) this.ink(now);
    const { width: w, height: h } = this.canvas;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, w, h);
    const sweep = ((time * 0.138 + 0.1) % 1) * 6 - 3;
    for (let i = 0; i < alpha.length; i++) {
      let a = alpha[i];
      if (a < 0.035) continue;
      const k = i * 3,
        seed = (i * 0.61803399) % 1;
      let x = pos[k],
        y = pos[k + 1];
      // A small fringe loosens at the windward edge. Keep the middle of small illustrations legible.
      const loose = smoothstep(0.75, 1.45, x + 0.6 * y) * smoothstep(0.72, 1, seed);
      if (loose > 0) {
        const life = (time * 0.15 + seed * 37) % 1;
        x += 0.43 * loose * life * life;
        y += 0.19 * loose * life * life;
        a *= 1 - loose * smoothstep(0.48, 1, life);
      }
      const sx = w * 0.5 + x * this.scale,
        sy = h * 0.5 - y * this.scale;
      const edge = Math.min(sx, sy, w - sx, h - sy);
      if (edge < 0) continue;
      if (edge < this.edge) a *= smoothstep(0, this.edge, edge);
      const hit = Math.max(0, 1 - Math.abs(x - y * 0.46 - sweep) * 3.4);
      const tick = Math.floor(time * (hit > 0.1 ? 7 : 0.2) + seed * 60);
      const v = Math.sin(tick * 12.9898 + seed * 78.233) * 43758.5453;
      const glyph = glyphIndex(v - Math.floor(v));
      const size = this.size * (0.94 + hit * 0.14);
      ctx.globalAlpha = clamp(a * (this.shore ? 1.04 : 1.18), 0, 1);
      ctx.drawImage(
        this.sheet,
        glyph * tile,
        (hit > 0.58 ? 0 : this.rows[i]) * tile,
        tile,
        tile,
        sx - size / 2,
        sy - size / 2,
        size,
        size
      );
    }
    ctx.globalAlpha = 1;
  }
}
