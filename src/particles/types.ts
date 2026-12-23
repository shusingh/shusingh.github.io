import type { Rng } from './rng';

/** Roles a grain can play inside a form. */
export const KIND = {
  body: 0,
  soft: 1, // fins, plumes, thin parts: finer and more translucent
  ambient: 2, // ripples, silt, mist: animated on their own paths, never shed as drift
  detail: 3, // eyes, bill, small accents
} as const;

/**
 * One form as a cloud of n target grains. Every array is indexed by grain.
 * `param` holds four numbers per grain whose meaning belongs to the form's animate().
 */
export interface FormData {
  n: number;
  base: Float32Array; // 3n rest position, form space (about -1..1)
  color: Float32Array; // 3n rgb 0..1
  param: Float32Array; // 4n
  kind: Uint8Array; // n
  size: Float32Array; // n point size multiplier
  edge: Float32Array; // n 0 interior .. 1 silhouette edge (where drift is shed)
  order: Float32Array; // n 0..1 the order grains gather in
  alpha: Float32Array; // n resting opacity
}

export interface SymbolSetting {
  /** Room between symbols. */
  spacing: number;
  /** How much depth counts when spacing them: near 0 keeps overlapping layers from crowding each other. */
  depth: number;
  /** Size of a symbol. */
  size: number;
  /** Where erosion begins, measured from the centre toward the upper right (larger keeps more of the form). */
  wear: number;
}

export const SYMBOLS: SymbolSetting = { spacing: 0.017, depth: 0.16, size: 0.033, wear: 0.135 };

export interface FormDef {
  id: string;
  /** Short name shown in the controls. */
  name: string;
  /** One line under the name. */
  note: string;
  /** Longer text for assistive technology. */
  description: string;
  /** Direction grains drift when they leave the form (form space, units per second). */
  current: [number, number];
  /** Composition centre used for the cloud swirl between forms. */
  centre: [number, number];
  /** Strength of eddies over the current, and share of grains drifting at rest (defaults in MOTION). */
  eddy?: number;
  driftShare?: number;
  /** Half the span of form space shown across the canvas's shorter side (smaller is closer). */
  extent: number;
  /** How the form is set in symbols, where it differs from SYMBOLS. */
  symbols?: Partial<SymbolSetting>;
  build(n: number, rng: Rng): FormData;
  /** Writes animated targets (3n) and opacity (n) for time t in seconds. */
  animate(fd: FormData, t: number, target: Float32Array, alpha: Float32Array): void;
}

export function allocForm(n: number): FormData {
  return {
    n,
    base: new Float32Array(n * 3),
    color: new Float32Array(n * 3),
    param: new Float32Array(n * 4),
    kind: new Uint8Array(n),
    size: new Float32Array(n),
    edge: new Float32Array(n),
    order: new Float32Array(n),
    alpha: new Float32Array(n),
  };
}

/** Appends grains one at a time; build() functions use it so counts always add up to n. */
export class FormWriter {
  i = 0;
  constructor(public fd: FormData) {}
  get full() {
    return this.i >= this.fd.n;
  }
  push(
    x: number,
    y: number,
    z: number,
    rgb: [number, number, number] | Float32Array | number[],
    kind: number,
    size: number,
    edge: number,
    order: number,
    alpha: number,
    p0 = 0,
    p1 = 0,
    p2 = 0,
    p3 = 0
  ) {
    if (this.i >= this.fd.n) return;
    const i = this.i++;
    const f = this.fd;
    f.base[i * 3] = x;
    f.base[i * 3 + 1] = y;
    f.base[i * 3 + 2] = z;
    f.color[i * 3] = rgb[0];
    f.color[i * 3 + 1] = rgb[1];
    f.color[i * 3 + 2] = rgb[2];
    f.kind[i] = kind;
    f.size[i] = size;
    f.edge[i] = edge;
    f.order[i] = order;
    f.alpha[i] = alpha;
    f.param[i * 4] = p0;
    f.param[i * 4 + 1] = p1;
    f.param[i * 4 + 2] = p2;
    f.param[i * 4 + 3] = p3;
  }
}

/** Shuffles grains so that any prefix is a fair sample of the whole form (lets quality drop by truncation). */
export function shuffleForm(fd: FormData, rng: Rng): FormData {
  const perm = new Uint32Array(fd.n);
  for (let i = 0; i < fd.n; i++) perm[i] = i;
  for (let i = fd.n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = perm[i];
    perm[i] = perm[j];
    perm[j] = t;
  }
  return permuteForm(fd, perm);
}

/** Returns a copy whose grain i is the source's grain map[i]. */
export function permuteForm(fd: FormData, map: Uint32Array): FormData {
  const out = allocForm(map.length);
  for (let i = 0; i < map.length; i++) {
    const s = map[i];
    out.base[i * 3] = fd.base[s * 3];
    out.base[i * 3 + 1] = fd.base[s * 3 + 1];
    out.base[i * 3 + 2] = fd.base[s * 3 + 2];
    out.color[i * 3] = fd.color[s * 3];
    out.color[i * 3 + 1] = fd.color[s * 3 + 1];
    out.color[i * 3 + 2] = fd.color[s * 3 + 2];
    out.param[i * 4] = fd.param[s * 4];
    out.param[i * 4 + 1] = fd.param[s * 4 + 1];
    out.param[i * 4 + 2] = fd.param[s * 4 + 2];
    out.param[i * 4 + 3] = fd.param[s * 4 + 3];
    out.kind[i] = fd.kind[s];
    out.size[i] = fd.size[s];
    out.edge[i] = fd.edge[s];
    out.order[i] = fd.order[s];
    out.alpha[i] = fd.alpha[s];
  }
  return out;
}
