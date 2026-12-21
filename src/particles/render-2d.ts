import { MOTION } from './config';
import type { Camera } from './render-gl';

/**
 * Lightweight fallback for when WebGL is missing or the device struggles: the same grains,
 * projected by hand and written straight into an ImageData buffer.
 */
export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D;
  private img: ImageData | null = null;
  private w = 1;
  private h = 1;
  private dot = 1;
  private edgePx = 90;
  cam: Camera = { distance: 4, halfW: 1, halfH: 1 };
  private colorA = new Float32Array(0);
  private colorB = new Float32Array(0);
  private order = new Float32Array(0);

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    this.ctx = ctx;
  }

  setLook(colorA: Float32Array, colorB: Float32Array, _sizeA: Float32Array, _sizeB: Float32Array, order: Float32Array) {
    this.colorA = colorA;
    this.colorB = colorB;
    this.order = order;
  }

  resize(w: number, h: number, dpr: number, extent: number, grainPx: number) {
    this.w = Math.max(1, Math.round(w * dpr));
    this.h = Math.max(1, Math.round(h * dpr));
    this.canvas.width = this.w;
    this.canvas.height = this.h;
    this.img = this.ctx.createImageData(this.w, this.h);
    this.dot = Math.max(1, Math.round(grainPx * dpr * 0.9));
    this.edgePx = Math.min(MOTION.edgeFadePx, Math.min(w, h) * 0.2) * dpr;
    this.aspect = w / Math.max(1, h);
    this.setExtent(extent);
  }

  private aspect = 1;

  setExtent(extent: number) {
    const halfH = this.aspect >= 1 ? extent : extent / this.aspect;
    this.cam = { distance: halfH / Math.tan((30 * Math.PI) / 360), halfH, halfW: halfH * this.aspect };
  }

  render(pos: Float32Array, alpha: Float32Array, n: number, _time: number, mix: number) {
    const img = this.img;
    if (!img) return;
    const data = img.data;
    data.fill(0);
    const { distance, halfH } = this.cam;
    const f = this.h / 2 / halfH;
    const cx = this.w / 2;
    const cy = this.h / 2;
    const dot = this.dot;
    const W = this.w;
    const H = this.h;
    for (let i = 0; i < n; i++) {
      const z = pos[i * 3 + 2];
      const persp = distance / (distance - z);
      const sx = (cx + pos[i * 3] * f * persp) | 0;
      const sy = (cy - pos[i * 3 + 1] * f * persp) | 0;
      if (sx < 0 || sy < 0 || sx >= W - dot || sy >= H - dot) continue;
      const o = this.order[i];
      const m = Math.min(1, Math.max(0, (mix - o * 0.55) / 0.45));
      const r = (this.colorA[i * 3] + (this.colorB[i * 3] - this.colorA[i * 3]) * m) * 255;
      const g = (this.colorA[i * 3 + 1] + (this.colorB[i * 3 + 1] - this.colorA[i * 3 + 1]) * m) * 255;
      const b = (this.colorA[i * 3 + 2] + (this.colorB[i * 3 + 2] - this.colorA[i * 3 + 2]) * m) * 255;
      // Thin out toward the canvas edges, as the WebGL renderer does.
      const e = Math.min(sx, sy, W - sx, H - sy);
      const fade = e >= this.edgePx ? 1 : (e / this.edgePx) * (e / this.edgePx) * (3 - 2 * (e / this.edgePx));
      const a = alpha[i] * 200 * fade;
      for (let dy = 0; dy < dot; dy++) {
        let p = ((sy + dy) * W + sx) * 4;
        for (let dx = 0; dx < dot; dx++, p += 4) {
          if (r > data[p]) data[p] = r;
          if (g > data[p + 1]) data[p + 1] = g;
          if (b > data[p + 2]) data[p + 2] = b;
          data[p + 3] = data[p + 3] + a;
        }
      }
    }
    this.ctx.putImageData(img, 0, 0);
  }

  sway() {}

  dispose() {
    this.img = null;
  }
}
