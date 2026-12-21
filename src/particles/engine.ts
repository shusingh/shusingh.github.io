import { MOTION } from './config';
import { CanvasRenderer } from './render-2d';
import { GLRenderer } from './render-gl';
import { mulberry32, smoothstep } from './rng';
import { KIND, permuteForm, type FormData, type FormDef } from './types';

export type FieldMode = 'webgl' | 'canvas' | 'static';

export interface FieldState {
  /** The form the caption names: it changes as the next form starts to settle, not when the old one loosens. */
  index: number;
  paused: boolean;
  /** Animating right now: not paused, on screen, tab visible. */
  running: boolean;
  morphing: boolean;
  mode: FieldMode;
  grains: number;
}

export interface FieldOptions {
  reducedMotion: boolean;
  onState: (s: FieldState) => void;
  /** Called every frame with the share of the current rest that has passed (0..1), or -1 during a morph. */
  onProgress?: (p: number) => void;
  /** Testing aids: force the 2D fallback, or keep full quality even when frames are slow. */
  forceCanvas?: boolean;
  keepQuality?: boolean;
  /** Starts on this form; used by the lab page and tests. */
  startIndex?: number;
  /** Skip the gather-from-a-cloud intro. */
  skipIntro?: boolean;
  /** Overrides how long each form rests (tests and the lab page). */
  holdSeconds?: number;
}

type Renderer = GLRenderer | CanvasRenderer;

const cache = new Map<string, FormData>();
let introPlayed = false;

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function formFor(def: FormDef, n: number): FormData {
  const key = `${def.id}:${n}`;
  let fd = cache.get(key);
  if (!fd) {
    fd = def.build(n, mulberry32(hashString(def.id) ^ n));
    cache.set(key, fd);
  }
  return fd;
}

const idle: (cb: () => void) => void =
  typeof window !== 'undefined' && 'requestIdleCallback' in window
    ? (cb) => window.requestIdleCallback(() => cb(), { timeout: 2000 })
    : (cb) => window.setTimeout(cb, 300);

const ANGLE_BUCKETS = 4096;
/** How long after grains get their new homes the caption names the new form. */
const LABEL_DELAY = 1.1;
/** A home that jumps further than this in one frame has wrapped around (silt, mist); its grain jumps too. */
const TELEPORT2 = 0.25 * 0.25;

/**
 * Whether a WebGL 2 context can be created, tested on a throwaway canvas so a browser without it goes
 * straight to the 2D renderer instead of logging three.js context errors.
 */
function webgl2Available(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

/** A change of form in progress. */
type Morph = { t: number; from: number; to: number; switched: boolean; spread?: number; intro?: boolean };

export class GrainField {
  private renderer: Renderer | null = null;
  private mode: FieldMode = 'webgl';
  private n = 0;
  private dpr = 1;
  private width = 1;
  private height = 1;
  /** Quality governor: share of grains and pixel density kept after a slow start. */
  private quality = 1;
  private dprCap = 2;

  // Simulation state, one entry per grain.
  private pos = new Float32Array(0);
  private vel = new Float32Array(0);
  private tgt = new Float32Array(0);
  private tgtPrev = new Float32Array(0);
  private attach = new Float32Array(0);
  private driftT = new Float32Array(0);
  private seed = new Float32Array(0);
  private mob = new Float32Array(0);
  private formAlpha = new Float32Array(0);
  private outAlpha = new Float32Array(0);
  private colorA = new Float32Array(0);
  private colorB = new Float32Array(0);
  private sizeA = new Float32Array(0);
  private sizeB = new Float32Array(0);
  private order = new Float32Array(0);
  private driftPool = new Uint32Array(0);

  private cur!: FormData;
  private index = 0;
  private labelIndex = 0;
  private time = 0;
  private holdLeft = 0;
  private holdTotal = 1;
  private morph: Morph | null = null;
  /** The morph that last sent a 'morph' event, so each morph chimes once. */
  private soundingMorph: Morph | null = null;
  private extentNow = 1;
  private mixValue = 0;
  private fadeIn = 1;
  private driftBudget = 0;
  private rng = mulberry32(7);

  private paused = false;
  private inView = true;
  private pageVisible = true;
  private raf = 0;
  private last = 0;
  private frameTimes: number[] = [];
  private governorStep = 0;
  private resizeTimer = 0;
  private dprQuery: MediaQueryList | null = null;

  private pointer = { x: 0, y: 0, vx: 0, vy: 0, energy: 0, inside: false, lastT: 0 };

  private io: IntersectionObserver | null = null;
  private ro: ResizeObserver | null = null;
  private disposed = false;
  private introRunning = false;
  readonly stats = { stepMs: 0, drawMs: 0 };
  private canvas: HTMLCanvasElement;

  /** The field makes its own canvas inside `mount` (so it can swap the element if it falls back from WebGL to 2D). */
  constructor(
    private mount: HTMLElement,
    private forms: FormDef[],
    private opts: FieldOptions
  ) {
    this.canvas = this.makeCanvas();
    this.index = Math.min(forms.length - 1, Math.max(0, opts.startIndex ?? 0));
    this.labelIndex = this.index;
    this.measure();
    this.createRenderer(opts.forceCanvas ? 'canvas' : 'webgl');
    this.setup(this.grainsFor(this.width, this.height), true);
    this.bind();
    this.kick();
    this.prebuild();
  }

  // ---------- public API ----------

  next() {
    this.goTo((this.targetIndex() + 1) % this.forms.length);
  }

  prev() {
    this.goTo((this.targetIndex() - 1 + this.forms.length) % this.forms.length);
  }

  goTo(i: number) {
    if (this.disposed || i === this.targetIndex()) return;
    if (this.opts.reducedMotion) {
      this.swapNow(i);
      return;
    }
    if (this.morph && !this.morph.switched) {
      this.morph.to = i;
    } else {
      // Interrupting a settle: keep each grain's colour and size where they are now, then morph on from there.
      if (this.morph) this.bakeBlend();
      this.morph = { t: 0, from: this.index, to: i, switched: false };
    }
    this.emit();
    this.kick();
  }

  setPaused(p: boolean) {
    this.paused = p;
    this.emit();
    this.kick();
  }

  dispose() {
    this.disposed = true;
    if (this.introRunning && this.time > 1.2) introPlayed = true;
    cancelAnimationFrame(this.raf);
    window.clearTimeout(this.resizeTimer);
    this.io?.disconnect();
    this.ro?.disconnect();
    this.dprQuery?.removeEventListener('change', this.onDprChange);
    this.mount.removeEventListener('pointermove', this.onPointerMove);
    this.mount.removeEventListener('pointerdown', this.onPointerDown);
    this.mount.removeEventListener('pointerleave', this.onPointerLeave);
    this.mount.removeEventListener('pointercancel', this.onPointerLeave);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.renderer?.dispose();
    this.renderer = null;
    this.canvas.remove();
  }

  // ---------- setup ----------

  private targetIndex() {
    return this.morph ? this.morph.to : this.index;
  }

  private makeCanvas(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
    this.mount.appendChild(c);
    return c;
  }

  private measure() {
    const r = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, Math.round(r.width));
    this.height = Math.max(1, Math.round(r.height));
  }

  private grainsFor(w: number, h: number): number {
    // Small canvases get a little more density, so a phone-sized form still reads as solid.
    const small = w * h < 260000 ? 1.25 : 1;
    const canvas2d = this.mode === 'canvas';
    const raw = w * h * MOTION.density * small * (canvas2d ? 0.22 : this.quality);
    const capped = Math.min(canvas2d ? 9000 : MOTION.maxGrains, Math.max(canvas2d ? 4000 : MOTION.minGrains, raw));
    return Math.round(capped / 1000) * 1000;
  }

  private grainPx(): number {
    // Grains shrink a little on small canvases so the forms keep their fine texture, and never grow past their set size.
    const short = Math.min(this.width, this.height);
    return MOTION.grainPx * Math.min(1, Math.max(0.78, short / 640));
  }

  private currentDpr() {
    return Math.min(window.devicePixelRatio || 1, this.dprCap);
  }

  private createRenderer(kind: 'webgl' | 'canvas') {
    // A canvas that has held (or tried to hold) a WebGL context cannot give a 2D one,
    // so the 2D fallback always gets a fresh element.
    const replaceCanvas = () => {
      this.ro?.unobserve(this.canvas);
      this.canvas.remove();
      this.canvas = this.makeCanvas();
      this.ro?.observe(this.canvas);
    };
    if (kind === 'webgl' && webgl2Available()) {
      try {
        this.renderer = new GLRenderer(this.canvas);
        this.mode = this.opts.reducedMotion ? 'static' : 'webgl';
        this.dprCap = 2;
        this.dpr = this.currentDpr();
        return;
      } catch {
        this.renderer = null;
        replaceCanvas();
      }
    } else if (this.renderer) {
      this.renderer.dispose();
      replaceCanvas();
    }
    this.renderer = new CanvasRenderer(this.canvas);
    this.mode = this.opts.reducedMotion ? 'static' : 'canvas';
    this.dprCap = 1.5;
    this.dpr = this.currentDpr();
  }

  /** Allocates state for n grains and places them: settled, or as a cloud for the intro. */
  private setup(n: number, first: boolean) {
    this.n = n;
    this.pos = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.tgt = new Float32Array(n * 3);
    this.tgtPrev = new Float32Array(n * 3);
    this.attach = new Float32Array(n).fill(1);
    this.driftT = new Float32Array(n);
    this.seed = new Float32Array(n);
    this.mob = new Float32Array(n);
    this.formAlpha = new Float32Array(n);
    this.outAlpha = new Float32Array(n);
    const rng = mulberry32(1234 + n);
    for (let i = 0; i < n; i++) {
      this.seed[i] = rng();
      // Some grains are carried further by a stir than others, so the spray stays soft.
      this.mob[i] = 0.4 + Math.pow(rng(), 1.6) * 1.1;
    }
    const def = this.forms[this.index];
    this.cur = formFor(def, n);
    this.labelIndex = this.index;
    this.extentNow = def.extent;
    this.colorA = Float32Array.from(this.cur.color);
    this.colorB = Float32Array.from(this.cur.color);
    this.sizeA = Float32Array.from(this.cur.size);
    this.sizeB = Float32Array.from(this.cur.size);
    this.order = Float32Array.from(this.cur.order);
    this.buildDriftPool();
    this.morph = null;
    this.mixValue = 0;

    const r = this.renderer!;
    if (r instanceof GLRenderer) r.allocate(n, this.seed, this.pos, this.outAlpha);
    r.setLook(this.colorA, this.colorB, this.sizeA, this.sizeB, this.order);
    this.applySize();

    def.animate(this.cur, this.time, this.tgt, this.formAlpha);
    this.tgtPrev.set(this.tgt);
    const intro = first && !introPlayed && !this.opts.reducedMotion && !this.opts.skipIntro;
    if (intro) {
      // Marked as played only once it has been seen for a moment (see dispose), so a remount in development still shows it.
      this.introRunning = true;
      const [cx, cy] = def.centre;
      for (let i = 0; i < n; i++) {
        const a = rng() * Math.PI * 2;
        // A soft-edged cloud, dense in the middle and thinning outward, turning slowly as one body.
        const rad = 0.42 * Math.sqrt(-Math.log(1 - rng() * 0.97));
        const x = Math.cos(a) * rad * 1.3;
        const y = Math.sin(a) * rad * 0.85;
        this.pos[i * 3] = cx + x;
        this.pos[i * 3 + 1] = cy + y;
        this.pos[i * 3 + 2] = (rng() - 0.5) * 0.3;
        this.vel[i * 3] = -y * 0.5;
        this.vel[i * 3 + 1] = x * 0.5;
        this.attach[i] = 0;
      }
      this.morph = { t: MOTION.switchAt + 0.05, from: this.index, to: this.index, switched: true, spread: 1.05, intro: true };
      this.fadeIn = 0.2;
    } else {
      this.pos.set(this.tgt);
      // A still form (reduced motion) is drawn once, so it starts at full strength.
      this.fadeIn = first && !this.opts.reducedMotion ? 0.35 : 1;
    }
    this.startHold(first ? MOTION.firstHoldSeconds : MOTION.holdSeconds);
    this.composeAlpha();
    this.draw();
    this.emit();
  }

  private startHold(seconds: number) {
    this.holdTotal = this.opts.holdSeconds ?? seconds;
    this.holdLeft = this.holdTotal;
  }

  private applySize() {
    this.renderer!.resize(this.width, this.height, this.dpr, this.extentNow, this.grainPx());
  }

  /** Builds the next form while the browser is idle, so a morph never stalls to build its destination. */
  private prebuild() {
    if (this.disposed || this.mode === 'static') return;
    const n = this.n;
    const next = this.forms[(this.targetIndex() + 1) % this.forms.length];
    idle(() => {
      if (!this.disposed && this.n === n) formFor(next, n);
    });
  }

  private buildDriftPool() {
    const fd = this.cur;
    const pool = new Uint32Array(4096);
    const rng = this.rng;
    let filled = 0;
    let guard = 0;
    while (filled < pool.length && guard < 400000) {
      guard++;
      const i = Math.floor(rng() * fd.n);
      if (fd.kind[i] === KIND.ambient || fd.kind[i] === KIND.detail) continue;
      if (rng() > Math.pow(fd.edge[i], 1.4) + 0.02) continue;
      pool[filled++] = i;
    }
    this.driftPool = pool.subarray(0, filled);
  }

  private bind() {
    // Input comes from the artwork itself, not the controls beneath it.
    this.mount.addEventListener('pointermove', this.onPointerMove);
    this.mount.addEventListener('pointerdown', this.onPointerDown);
    this.mount.addEventListener('pointerleave', this.onPointerLeave);
    this.mount.addEventListener('pointercancel', this.onPointerLeave);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) this.inView = e.isIntersecting;
        this.emit();
        this.kick();
      },
      { threshold: 0.01 }
    );
    this.io.observe(this.mount);
    this.ro = new ResizeObserver(() => {
      window.clearTimeout(this.resizeTimer);
      this.resizeTimer = window.setTimeout(() => this.onResize(), 140);
    });
    this.ro.observe(this.canvas);
    this.watchDpr();
  }

  /** Zooming, or moving the window to a screen of different density, changes the pixel ratio. */
  private watchDpr() {
    this.dprQuery?.removeEventListener('change', this.onDprChange);
    this.dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    this.dprQuery.addEventListener('change', this.onDprChange);
  }

  private onDprChange = () => {
    this.watchDpr();
    this.onResize(true);
  };

  private onResize(force = false) {
    if (this.disposed) return;
    const w0 = this.width;
    const h0 = this.height;
    const dpr0 = this.dpr;
    this.measure();
    this.dpr = this.currentDpr();
    if (!force && w0 === this.width && h0 === this.height && dpr0 === this.dpr) return;
    const n = this.grainsFor(this.width, this.height);
    if (Math.abs(n - this.n) / this.n > 0.25) {
      this.setup(n, false);
      this.prebuild();
    } else {
      this.applySize();
      this.draw();
    }
  }

  private onVisibility = () => {
    this.pageVisible = document.visibilityState === 'visible';
    this.emit();
    this.kick();
  };

  // ---------- input ----------

  private toForm(clientX: number, clientY: number): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    const nx = ((clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
    const ny = 1 - ((clientY - r.top) / Math.max(1, r.height)) * 2;
    const cam = this.renderer!.cam;
    return [nx * cam.halfW, ny * cam.halfH];
  }

  private onPointerMove = (e: PointerEvent) => {
    if (this.paused || this.opts.reducedMotion) return;
    const [x, y] = this.toForm(e.clientX, e.clientY);
    const p = this.pointer;
    const now = e.timeStamp / 1000;
    if (p.inside && now > p.lastT) {
      const dt = Math.min(0.1, now - p.lastT);
      const vx = (x - p.x) / Math.max(dt, 1 / 240);
      const vy = (y - p.y) / Math.max(dt, 1 / 240);
      p.vx = p.vx * 0.55 + vx * 0.45;
      p.vy = p.vy * 0.55 + vy * 0.45;
      const speed = Math.hypot(p.vx, p.vy);
      p.energy = Math.max(p.energy, Math.min(1, speed / MOTION.pointer.fullSpeed));
    }
    p.x = x;
    p.y = y;
    p.lastT = now;
    p.inside = true;
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.paused || this.opts.reducedMotion) return;
    const [x, y] = this.toForm(e.clientX, e.clientY);
    const p = this.pointer;
    p.x = x;
    p.y = y;
    p.lastT = e.timeStamp / 1000;
    // A tap is a drop in the water: a short radial burst with no direction of travel.
    if (e.pointerType !== 'mouse') {
      p.inside = false;
      p.vx = 0;
      p.vy = 0;
      p.energy = 1;
    } else {
      p.inside = true;
    }
  };

  private onPointerLeave = () => {
    this.pointer.inside = false;
  };

  // ---------- loop ----------

  private shouldRun() {
    return !this.disposed && !this.paused && this.inView && this.pageVisible && this.mode !== 'static';
  }

  private kick() {
    if (this.shouldRun() && !this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    }
  }

  private frame = (now: number) => {
    this.raf = 0;
    if (!this.shouldRun()) {
      this.emit();
      return;
    }
    const ms = now - this.last;
    this.last = now;
    const dt = Math.min(1 / 30, Math.max(1 / 240, ms / 1000));
    const t0 = performance.now();
    this.step(dt);
    const t1 = performance.now();
    this.draw();
    const t2 = performance.now();
    // Rolling averages of the simulation and upload-plus-draw costs, for the governor and the checks in tools/.
    this.stats.stepMs = this.stats.stepMs * 0.95 + (t1 - t0) * 0.05;
    this.stats.drawMs = this.stats.drawMs * 0.95 + (t2 - t1) * 0.05;
    this.opts.onProgress?.(this.morph ? -1 : 1 - Math.max(0, this.holdLeft) / this.holdTotal);
    this.govern(ms, t2 - t0);
    this.raf = requestAnimationFrame(this.frame);
  };

  /**
   * Sheds grains, then falls back to 2D, if frames are slow. A steady 30 fps is a throttled display
   * (low-power modes cap animation frames), not a slow device, so it only counts if the work itself is heavy.
   */
  private govern(interval: number, work: number) {
    if (this.opts.keepQuality || this.governorStep >= 2) return;
    this.frameTimes.push(interval, work);
    if (this.frameTimes.length < 300) return;
    const intervals = this.frameTimes.filter((_, k) => k % 2 === 0).slice(30).sort((a, b) => a - b);
    const works = this.frameTimes.filter((_, k) => k % 2 === 1).slice(30).sort((a, b) => a - b);
    this.frameTimes = [];
    const median = intervals[intervals.length >> 1];
    const spread = intervals[Math.floor(intervals.length * 0.9)] - intervals[Math.floor(intervals.length * 0.1)];
    const throttled = median > 30.5 && median < 36 && spread < 6;
    const heavyWork = works[works.length >> 1] > 12;
    const slow = (median > MOTION.slowFrameMs && !throttled) || heavyWork;
    if (!slow) {
      this.governorStep = 2;
      return;
    }
    this.governorStep++;
    if (this.mode === 'webgl' && this.governorStep === 1) {
      this.quality = 0.6;
      this.dprCap = 1.25;
      this.dpr = this.currentDpr();
      this.setup(this.grainsFor(this.width, this.height), false);
      this.prebuild();
    } else if (this.mode === 'webgl') {
      this.createRenderer('canvas');
      this.setup(this.grainsFor(this.width, this.height), false);
      this.prebuild();
    }
  }

  private step(dt: number) {
    const t = (this.time += dt);
    const M = MOTION;
    if (this.fadeIn < 1) this.fadeIn = Math.min(1, this.fadeIn + dt / 0.8);

    // Timeline: rest, then morph to the next form.
    if (this.morph) {
      const m = this.morph;
      m.t += dt;
      if (!m.switched && m.t >= M.switchAt) this.switchTargets(m.to);
      if (m.switched) {
        this.mixValue = Math.min(1, (m.t - M.switchAt) / 2.2);
        if (this.labelIndex !== this.index && m.t >= M.switchAt + LABEL_DELAY) {
          this.labelIndex = this.index;
          this.emit();
        }
      }
      if (m.t >= M.morphSeconds) this.endMorph();
    } else {
      this.holdLeft -= dt;
      if (this.holdLeft <= 0) {
        this.morph = { t: 0, from: this.index, to: (this.index + 1) % this.forms.length, switched: false };
        this.emit();
      }
    }

    const form = this.forms[this.index];
    const cur = this.cur;
    this.tgtPrev.set(this.tgt);
    form.animate(cur, t, this.tgt, this.formAlpha);

    // Framing: each form has its own distance; the camera eases between them during a morph.
    if (this.morph) {
      const a = this.forms[this.morph.from].extent;
      const b = this.forms[this.morph.to].extent;
      this.extentNow = a + (b - a) * smoothstep(0.4, M.morphSeconds - 0.6, this.morph.t);
    } else {
      this.extentNow = form.extent;
    }
    this.renderer!.setExtent(this.extentNow);

    // Drift: a steady trickle of edge grains let go and ride the current for a while.
    if (!this.morph && this.driftPool.length) {
      this.driftBudget += (dt * (form.driftShare ?? M.driftShare) * this.n) / ((M.driftSeconds[0] + M.driftSeconds[1]) / 2);
      while (this.driftBudget >= 1) {
        this.driftBudget -= 1;
        const i = this.driftPool[Math.floor(this.rng() * this.driftPool.length)];
        if (this.driftT[i] <= 0 && this.attach[i] > 0.92) {
          this.driftT[i] = M.driftSeconds[0] + this.rng() * (M.driftSeconds[1] - M.driftSeconds[0]);
        }
      }
    }

    const n = this.n;
    const pos = this.pos;
    const vel = this.vel;
    const tgt = this.tgt;
    const tgp = this.tgtPrev;
    const att = this.attach;
    const drift = this.driftT;
    const seed = this.seed;
    const mob = this.mob;
    const edge = cur.edge;
    const ord = cur.order;
    const invDt = 1 / dt;
    const damp = Math.exp(-M.damping * dt);
    const flowDamp = 1 - Math.exp(-M.flowDrag * dt);
    const K = M.spring;
    const reach = M.springReach;
    const leash = M.leash;
    const [ux, uy] = form.current;
    const [cx, cy] = form.centre;

    const morph = this.morph;
    const mt = morph ? morph.t : 0;
    // Between forms the water churns a little, so the cloud is soft rather than one swept band.
    const churn = morph ? smoothstep(0.2, 0.9, mt) * (1 - smoothstep(2.0, M.morphSeconds - 0.8, mt)) : 0;
    const eddy = (form.eddy ?? M.eddy) + 0.1 * churn;
    const vort = morph ? M.vortex * churn : 0;
    const confine = morph ? M.confine * (1 - smoothstep(2.4, M.morphSeconds, mt)) : 0;
    const cloudR = M.cloudRadius;

    const P = M.pointer;
    const ptr = this.pointer;
    ptr.energy *= Math.exp(-dt / 0.3);
    const pActive = ptr.inside || ptr.energy > 0.02;
    const pR = P.radius;
    const pR2 = pR * pR * 1.5;
    const pE = ptr.energy;
    const pHover = ptr.inside ? P.hover : 0;
    const pvx = ptr.vx;
    const pvy = ptr.vy;
    ptr.vx *= Math.exp(-dt / 0.25);
    ptr.vy *= Math.exp(-dt / 0.25);

    const release = M.releaseRate * dt;
    const recall = M.recallRate * dt;
    const sw = M.switchAt;
    const spread = morph?.spread ?? M.gatherSpread;
    const ramp = M.gatherRamp;

    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      const s = seed[i];

      // How firmly this grain is held by its home right now.
      let hold = 1;
      if (drift[i] > 0) {
        drift[i] -= dt;
        hold = 0;
      }
      if (morph) {
        if (!morph.switched) {
          const startAt = (1 - edge[i]) * 0.4 + s * 0.2;
          hold = Math.min(hold, 1 - smoothstep(startAt, startAt + 0.55, mt));
        } else {
          const g = sw + 0.15 + ord[i] * spread + s * 0.25;
          hold = Math.min(hold, smoothstep(g, g + ramp, mt));
        }
      }
      let a = att[i];
      if (hold < a) a = Math.max(hold, a - release * (1 + s));
      else a = Math.min(hold, a + recall * (0.7 + s * 0.6) * (morph ? 2.4 : 1));
      att[i] = a;

      let px = pos[i3];
      let py = pos[i3 + 1];
      let pz = pos[i3 + 2];
      let vx = vel[i3];
      let vy = vel[i3 + 1];
      let vz = vel[i3 + 2];
      const tx = tgt[i3];
      const ty = tgt[i3 + 1];
      const tz = tgt[i3 + 2];
      let tvx = (tx - tgp[i3]) * invDt;
      let tvy = (ty - tgp[i3 + 1]) * invDt;
      let tvz = (tz - tgp[i3 + 2]) * invDt;
      const jx = tx - tgp[i3];
      const jy = ty - tgp[i3 + 1];
      if (jx * jx + jy * jy > TELEPORT2) {
        // A wrapped home (silt or mist leaving one side and entering the other): the grain jumps with it.
        px = tx;
        py = ty;
        pz = tz;
        vx = 0;
        vy = 0;
        vz = 0;
        tvx = 0;
        tvy = 0;
        tvz = 0;
      }

      // Spring toward home that saturates with distance, so far grains glide back evenly.
      let ax = 0;
      let ay = 0;
      let az = 0;
      if (a > 0.001) {
        const dx = tx - px;
        const dy = ty - py;
        const dz = tz - pz;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const sat = d > reach ? reach / d : 1;
        // A held grain pushed well away is reeled in harder, so a stir never leaves a long-lasting wound.
        const extra = !morph && hold === 1 && d > leash ? 1.6 : 0;
        const k = K * (a * a + extra) * sat;
        ax += dx * k;
        ay += dy * k;
        az += dz * k;
      }

      // Velocity the grain relaxes toward: its home's motion when held, the water's current when free.
      if (a < 0.999) {
        let fx = ux + eddy * (Math.sin(2.3 * py + 0.55 * t + s * 2.1) + 0.6 * Math.sin(3.9 * py - 2.1 * px + 0.37 * t));
        let fy = uy + eddy * (Math.cos(2.0 * px - 0.45 * t + s * 1.7) + 0.6 * Math.cos(3.3 * px + 2.6 * py - 0.29 * t));
        if (morph) {
          const rx = px - cx;
          const ry = py - cy;
          const r = Math.sqrt(rx * rx + ry * ry) + 1e-4;
          fx += -ry * vort * (0.6 + s * 0.8);
          fy += rx * vort * (0.6 + s * 0.8);
          if (r > cloudR) {
            const pull = (r - cloudR) * confine;
            fx -= (rx / r) * pull;
            fy -= (ry / r) * pull;
          }
        }
        const free = 1 - a;
        vx += (fx - vx) * flowDamp * free;
        vy += (fy - vy) * flowDamp * free;
        vz += (0 - vz) * flowDamp * free;
      }
      // Damping is measured against the home's own motion, so a swimming form never lags itself.
      if (a > 0.001) {
        vx = tvx + (vx - tvx) * damp;
        vy = tvy + (vy - tvy) * damp;
        vz = tvz + (vz - tvz) * damp;
      }

      // The pointer: a soft local spray that follows the hand, never a clean hole.
      if (pActive) {
        const dx = px - ptr.x;
        const dy = py - ptr.y;
        if (dx * dx + dy * dy < pR2) {
          const rr = pR * (0.72 + s * 0.6);
          const d2 = dx * dx + dy * dy;
          if (d2 < rr * rr) {
            const d = Math.sqrt(d2) + 1e-4;
            const q = 1 - d / rr;
            const q2 = q * q;
            const mb = mob[i];
            const pushS = (pHover + pE) * mb * q2;
            const side = s > 0.5 ? 1 : -1;
            ax += (dx / d) * pushS * P.push * 4 + (-dy / d) * pushS * P.swirl * 4 * side;
            ay += (dy / d) * pushS * P.push * 4 + (dx / d) * pushS * P.swirl * 4 * side;
            az += pushS * P.lift * 4 * (s - 0.35);
            vx += pvx * q2 * P.drag * mb * dt * 4;
            vy += pvy * q2 * P.drag * mb * dt * 4;
            const loosen = 1 - q2 * P.loosen * Math.min(1, pE * 1.5 + pHover);
            if (loosen < att[i]) att[i] = Math.max(0.15, loosen);
          }
        }
      }

      vx += ax * dt;
      vy += ay * dt;
      vz += az * dt;
      px += vx * dt;
      py += vy * dt;
      pz += vz * dt;
      pos[i3] = px;
      pos[i3 + 1] = py;
      pos[i3 + 2] = pz;
      vel[i3] = vx;
      vel[i3 + 1] = vy;
      vel[i3 + 2] = vz;
    }
    this.composeAlpha();

    // Camera sway, slow enough to read as depth rather than motion.
    this.renderer!.sway(0.075 * Math.sin(0.1 * t) + 0.03 * Math.sin(0.23 * t), 0.045 * Math.sin(0.083 * t + 1));
  }

  /** Grains far from home fade, so the trailing cloud stays sparse and soft. */
  private composeAlpha() {
    const n = this.n;
    const pos = this.pos;
    const tgt = this.tgt;
    const att = this.attach;
    const fa = this.formAlpha;
    const out = this.outAlpha;
    const fade = this.fadeIn * this.fadeIn * (3 - 2 * this.fadeIn);
    const floor = this.morph ? 0.4 : 0;
    for (let i = 0; i < n; i++) {
      const a = att[i];
      if (a > 0.995) {
        out[i] = fa[i] * fade;
        continue;
      }
      const dx = pos[i * 3] - tgt[i * 3];
      const dy = pos[i * 3 + 1] - tgt[i * 3 + 1];
      const d = Math.sqrt(dx * dx + dy * dy);
      const far = smoothstep(0.03, 0.6, d) * (1 - a);
      out[i] = Math.max(fa[i], floor) * (1 - 0.66 * far) * fade;
    }
  }

  private draw() {
    this.renderer?.render(this.pos, this.outAlpha, this.n, this.time, this.mixValue);
  }

  // ---------- morph ----------

  /** Keeps the colour and size each grain shows mid-morph, so an interrupted settle does not snap back. */
  private bakeBlend() {
    const n = this.n;
    const m = this.mixValue;
    for (let i = 0; i < n; i++) {
      const o = this.order[i];
      const w = smoothstep(o * 0.55, o * 0.55 + 0.45, m);
      for (let c = 0; c < 3; c++) this.colorA[i * 3 + c] += (this.colorB[i * 3 + c] - this.colorA[i * 3 + c]) * w;
      this.sizeA[i] += (this.sizeB[i] - this.sizeA[i]) * w;
    }
    this.colorB.set(this.colorA);
    this.sizeB.set(this.sizeA);
    this.mixValue = 0;
    this.labelIndex = this.index;
    this.renderer!.setLook(this.colorA, this.colorB, this.sizeA, this.sizeB, this.order);
  }

  /**
   * Hands every grain a home in the next form, matching by angle around the centre so flows don't cross.
   * Homes are compared where they will be drawn (after the form's animation), not where they are stored.
   */
  private switchTargets(to: number) {
    const def = this.forms[to];
    const fd = formFor(def, this.n);
    const n = this.n;
    const [cx, cy] = def.centre;
    const where = new Float32Array(n * 3);
    def.animate(fd, this.time, where, new Float32Array(n));
    const keyOf = (x: number, y: number) => {
      const a = Math.atan2(y - cy, x - cx);
      return Math.min(ANGLE_BUCKETS - 1, Math.floor(((a + Math.PI) / (2 * Math.PI)) * ANGLE_BUCKETS));
    };
    const sortBy = (getKey: (i: number) => number) => {
      const keys = new Uint16Array(n);
      const counts = new Uint32Array(ANGLE_BUCKETS + 1);
      for (let i = 0; i < n; i++) {
        keys[i] = getKey(i);
        counts[keys[i] + 1]++;
      }
      for (let b = 0; b < ANGLE_BUCKETS; b++) counts[b + 1] += counts[b];
      const out = new Uint32Array(n);
      for (let i = 0; i < n; i++) out[counts[keys[i]]++] = i;
      return out;
    };
    const grains = sortBy((i) => keyOf(this.pos[i * 3], this.pos[i * 3 + 1]));
    const homes = sortBy((i) => keyOf(where[i * 3], where[i * 3 + 1]));
    const map = new Uint32Array(n);
    for (let r = 0; r < n; r++) map[grains[r]] = homes[r];
    this.cur = permuteForm(fd, map);
    this.index = to;
    this.morph!.switched = true;
    this.colorB.set(this.cur.color);
    this.sizeB.set(this.cur.size);
    this.order.set(this.cur.order);
    this.renderer!.setLook(this.colorA, this.colorB, this.sizeA, this.sizeB, this.order);
    this.driftT.fill(0);
    this.buildDriftPool();
    def.animate(this.cur, this.time, this.tgt, this.formAlpha);
    this.tgtPrev.set(this.tgt);
    this.prebuild();
  }

  private endMorph() {
    const intro = this.morph?.intro;
    if (this.introRunning) {
      introPlayed = true;
      this.introRunning = false;
    }
    this.morph = null;
    this.colorA.set(this.colorB);
    this.sizeA.set(this.sizeB);
    this.mixValue = 0;
    this.labelIndex = this.index;
    this.renderer!.setLook(this.colorA, this.colorB, this.sizeA, this.sizeB, this.order);
    // The first form gets the longer rest, whether or not the visitor saw it gather.
    this.startHold(intro ? MOTION.firstHoldSeconds : MOTION.holdSeconds);
    this.emit();
  }

  /** Reduced motion: change form in place, with no travel. */
  private swapNow(to: number) {
    // The sound layer (src/audio/pond.ts) listens on the stage for a morph to chime.
    this.mount.dispatchEvent(new Event('morph'));
    this.index = to;
    this.labelIndex = to;
    const def = this.forms[to];
    this.cur = formFor(def, this.n);
    this.extentNow = def.extent;
    this.renderer!.setExtent(def.extent);
    this.colorA.set(this.cur.color);
    this.colorB.set(this.cur.color);
    this.sizeA.set(this.cur.size);
    this.sizeB.set(this.cur.size);
    this.order.set(this.cur.order);
    this.renderer!.setLook(this.colorA, this.colorB, this.sizeA, this.sizeB, this.order);
    def.animate(this.cur, this.time, this.tgt, this.formAlpha);
    this.pos.set(this.tgt);
    this.attach.fill(1);
    this.composeAlpha();
    this.draw();
    this.emit();
  }

  private emit() {
    if (this.morph && this.soundingMorph !== this.morph && this.shouldRun()) {
      this.mount.dispatchEvent(new Event('morph'));
      this.soundingMorph = this.morph;
    }
    this.opts.onState({
      index: this.labelIndex,
      paused: this.paused,
      running: this.shouldRun(),
      morphing: !!this.morph,
      mode: this.mode,
      grains: this.n,
    });
  }
}
