import { smoothstep, type Rng } from '../rng';
import { allocForm, FormWriter, shuffleForm, type FormData, type FormDef } from '../types';
import { girth, koi as koiGrains } from './revised';

/*
 * A koi seen from above, holding its place against a slow current.
 * Grains carry a spine coordinate s (0 at the snout, 1 at the tail tip) and a lateral offset v,
 * so the body can bend as a travelling wave instead of shearing.
 */

const LEN = 1.72; // snout to tail tip
const HEADING = -0.27; // radians; negative raises the head toward the upper left
const PART = { body: 0, tail: 1, pecL: 2, pecR: 3, pelL: 4, pelR: 5, dorsal: 6, eye: 7, barbel: 8, silt: 9 } as const;

// Body half-width along the spine: the revised profile from src/particles/forms/revised.ts.
const halfWidth = girth;

// Travelling wave: amplitude grows toward the tail.
const amp = (s: number) => 0.009 + 0.148 * s ** 2.3;
const ampSlope = (s: number) => 0.148 * 2.3 * s ** 1.3;
const OMEGA = 2 * Math.PI * 0.46;
const KAPPA = 2 * Math.PI * 0.82;

/** Fins: root on the body edge, a paddle shape, swept by an angle that breathes over time. */
interface Fin {
  part: number;
  side: 1 | -1;
  sRoot: number;
  length: number;
  width: number;
  angle: number; // from the backward body axis
  sweep: number;
  phase: number;
}
const FINS: Fin[] = [
  { part: PART.pecL, side: 1, sRoot: 0.235, length: 0.3, width: 0.085, angle: 0.84, sweep: 0.13, phase: 0 },
  { part: PART.pecR, side: -1, sRoot: 0.235, length: 0.3, width: 0.085, angle: 0.84, sweep: 0.13, phase: Math.PI * 0.85 },
  { part: PART.pelL, side: 1, sRoot: 0.5, length: 0.15, width: 0.048, angle: 0.85, sweep: 0.14, phase: 1.3 },
  { part: PART.pelR, side: -1, sRoot: 0.5, length: 0.15, width: 0.048, angle: 0.85, sweep: 0.14, phase: 1.3 + Math.PI * 0.85 },
];

// The grains (body with broken vermilion patches, forked tail, paired fins, eyes, silt) come from revised.ts.
function build(n: number, rng: Rng): FormData {
  const fd = allocForm(n);
  koiGrains(n, rng, new FormWriter(fd));
  return shuffleForm(fd, rng);
}

// Per-frame spine table.
const K = 128;
const SX = new Float32Array(K);
const SY = new Float32Array(K);
const SC = new Float32Array(K);
const SS = new Float32Array(K);

function animate(fd: FormData, t: number, target: Float32Array, alpha: Float32Array) {
  for (let k = 0; k < K; k++) {
    const s = k / (K - 1);
    const ph = OMEGA * t - KAPPA * s;
    const d = amp(s) * Math.sin(ph);
    const slope = ampSlope(s) * Math.sin(ph) - amp(s) * KAPPA * Math.cos(ph);
    const ang = Math.atan2(slope, LEN);
    SX[k] = -LEN / 2 + s * LEN;
    SY[k] = d;
    SC[k] = Math.cos(ang);
    SS[k] = Math.sin(ang);
  }
  // The whole fish yaws a little and drifts in a slow figure of eight.
  const heading = HEADING + 0.055 * Math.sin(0.37 * t) + 0.02 * Math.sin(0.91 * t + 1);
  const ch = Math.cos(heading);
  const sh = Math.sin(heading);
  const ox = 0.035 * Math.sin(0.23 * t);
  const oy = 0.025 * Math.sin(0.46 * t + 0.8);

  // Fin frames.
  const finRoot: number[][] = [];
  for (const fin of FINS) {
    const kf = Math.round(fin.sRoot * (K - 1));
    const hw = halfWidth(fin.sRoot) * 0.62;
    const rx = SX[kf] - fin.side * hw * SS[kf];
    const ry = SY[kf] + fin.side * hw * SC[kf];
    const bodyAng = Math.atan2(SS[kf], SC[kf]);
    const sweep = fin.sweep * Math.sin(OMEGA * 0.62 * t + fin.phase);
    const a = bodyAng + fin.side * (fin.angle + sweep);
    finRoot[fin.part] = [rx, ry, Math.cos(a), Math.sin(a), Math.sin(OMEGA * 1.3 * t + fin.phase)];
  }

  const { param, base, alpha: rest, n } = fd;
  for (let i = 0; i < n; i++) {
    const part = param[i * 4];
    const p1 = param[i * 4 + 1];
    const p2 = param[i * 4 + 2];
    let lx: number;
    let ly: number;
    if (part === PART.silt) {
      // Free silt: travels with the current and wraps; fades at the ends of its run.
      const span = 2.9;
      let x = p1 + 0.03 * t;
      x = ((((x + 1.45) % span) + span) % span) - 1.45;
      const y = p2 + 0.03 * Math.sin(0.4 * t + param[i * 4 + 3]);
      target[i * 3] = x;
      target[i * 3 + 1] = y;
      target[i * 3 + 2] = base[i * 3 + 2];
      const endFade = smoothstep(1.45, 1.1, Math.abs(x));
      alpha[i] = rest[i] * endFade * (0.65 + 0.35 * Math.sin(0.7 * t + param[i * 4 + 3] * 3));
      continue;
    }
    if (part >= PART.pecL && part <= PART.pelR) {
      const fr = finRoot[part];
      const flutter = 0.012 * fr[4] * (p1 / 0.3);
      const fa = p1;
      const fb = p2 + flutter;
      lx = fr[0] + fa * fr[2] - fb * fr[3];
      ly = fr[1] + fa * fr[3] + fb * fr[2];
    } else {
      const fk = Math.min(K - 1.001, Math.max(0, p1 * (K - 1)));
      const k0 = fk | 0;
      const f = fk - k0;
      const x = SX[k0] + (SX[k0 + 1] - SX[k0]) * f;
      const y = SY[k0] + (SY[k0 + 1] - SY[k0]) * f;
      const c = SC[k0] + (SC[k0 + 1] - SC[k0]) * f;
      const sn = SS[k0] + (SS[k0 + 1] - SS[k0]) * f;
      let v = p2;
      if (part === PART.tail) {
        // The fin's outer edges lag the centre, so the tail ripples rather than swings stiffly.
        v += 0.018 * Math.abs(p2 / 0.34) * Math.sin(OMEGA * t - KAPPA * p1 - 1.3);
      }
      lx = x - v * sn;
      ly = y + v * c;
    }
    target[i * 3] = ch * lx - sh * ly + ox;
    target[i * 3 + 1] = sh * lx + ch * ly + oy;
    target[i * 3 + 2] = base[i * 3 + 2];
    alpha[i] = rest[i];
  }
}

export const koi: FormDef = {
  id: 'koi',
  name: 'Koi',
  note: 'holding its place against the current',
  description: 'A koi seen from above, made of drifting grains of light, holding its place against a slow current.',
  current: [0.11, -0.025],
  eddy: 0.06,
  driftShare: 0.055,
  centre: [0.02, 0.02],
  extent: 0.9,
  build,
  animate,
};
