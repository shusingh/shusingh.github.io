import type { Rng } from './rng';

export type PartDraw = (ctx: CanvasRenderingContext2D) => void;

/**
 * Rasterises drawn parts into a mask so grains can be sampled inside a silhouette.
 * Each part is drawn in its own pass and read from the alpha channel, so anti-aliased edges
 * can never be mistaken for another part; later parts cover earlier ones.
 * A chamfer distance transform gives each pixel its depth inside its part, used for
 * edge shedding and for the rounded, lit look of the volume.
 */
export class PartMask {
  readonly size: number;
  readonly part: Uint8Array; // 0 = empty, else part id
  readonly dist: Float32Array; // pixels to the nearest edge of the pixel's own part
  private pools = new Map<number, Int32Array>();
  maxDist = new Map<number, number>();

  constructor(size: number, parts: Array<[number, PartDraw]>) {
    this.size = size;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('2D canvas unavailable');
    const n = size * size;
    this.part = new Uint8Array(n);
    for (const [id, draw] of parts) {
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#fff';
      draw(ctx);
      const data = ctx.getImageData(0, 0, size, size).data;
      for (let i = 0; i < n; i++) if (data[i * 4 + 3] > 140) this.part[i] = id;
    }
    this.dist = chamfer(this.part, size);
    const lists = new Map<number, number[]>();
    for (let i = 0; i < n; i++) {
      const id = this.part[i];
      if (!id) continue;
      let l = lists.get(id);
      if (!l) lists.set(id, (l = []));
      l.push(i);
      const d = this.dist[i];
      if (d > (this.maxDist.get(id) ?? 0)) this.maxDist.set(id, d);
    }
    for (const [id, l] of lists) this.pools.set(id, Int32Array.from(l));
  }

  area(id: number): number {
    return this.pools.get(id)?.length ?? 0;
  }

  /** A random point inside part `id`, in mask pixels with sub-pixel jitter, plus its edge depth. */
  pick(id: number, rng: Rng): { x: number; y: number; d: number } | null {
    const pool = this.pools.get(id);
    if (!pool || pool.length === 0) return null;
    const idx = pool[Math.floor(rng() * pool.length)];
    const x = (idx % this.size) + rng();
    const y = Math.floor(idx / this.size) + rng();
    return { x, y, d: this.dist[idx] };
  }
}

/** Two-pass chamfer distance to the nearest pixel that is empty or belongs to another part. */
function chamfer(part: Uint8Array, size: number): Float32Array {
  const INF = 1e6;
  const d = new Float32Array(size * size);
  for (let i = 0; i < d.length; i++) d[i] = part[i] ? INF : 0;
  const a = 1;
  const b = Math.SQRT2;
  const same = (i: number, j: number) => part[i] === part[j];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      if (!d[i]) continue;
      let v = d[i];
      if (x > 0) v = Math.min(v, same(i, i - 1) ? d[i - 1] + a : a);
      if (y > 0) {
        v = Math.min(v, same(i, i - size) ? d[i - size] + a : a);
        if (x > 0) v = Math.min(v, same(i, i - size - 1) ? d[i - size - 1] + b : b);
        if (x < size - 1) v = Math.min(v, same(i, i - size + 1) ? d[i - size + 1] + b : b);
      }
      d[i] = v;
    }
  }
  for (let y = size - 1; y >= 0; y--) {
    for (let x = size - 1; x >= 0; x--) {
      const i = y * size + x;
      if (!d[i]) continue;
      let v = d[i];
      if (x < size - 1) v = Math.min(v, same(i, i + 1) ? d[i + 1] + a : a);
      if (y < size - 1) {
        v = Math.min(v, same(i, i + size) ? d[i + size] + a : a);
        if (x < size - 1) v = Math.min(v, same(i, i + size + 1) ? d[i + size + 1] + b : b);
        if (x > 0) v = Math.min(v, same(i, i + size - 1) ? d[i + size - 1] + b : b);
      }
      d[i] = v;
    }
  }
  return d;
}

/** Draws a tube of varying radius along a polyline of [x, y, r] points (union of discs). */
export function taperedStroke(ctx: CanvasRenderingContext2D, pts: number[][], step = 1.5) {
  for (let k = 0; k < pts.length - 1; k++) {
    const [x0, y0, r0] = pts[k];
    const [x1, y1, r1] = pts[k + 1];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(1, Math.ceil(len / step));
    for (let j = 0; j <= n; j++) {
      const t = j / n;
      ctx.beginPath();
      ctx.arc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, Math.max(0.6, r0 + (r1 - r0) * t), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Samples a Catmull-Rom spline through control points [x, y, r], returning a dense polyline. */
export function spline(points: number[][], samples = 24): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    for (let j = 0; j < samples; j++) {
      const t = j / samples;
      const t2 = t * t;
      const t3 = t2 * t;
      const v = p1.map((_, c) =>
        0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)
      );
      out.push(v);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}
