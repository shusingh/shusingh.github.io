import { mix, smoothstep, type Rng } from '../rng';
import { allocForm, FormWriter, KIND, shuffleForm, type FormData, type FormDef } from '../types';

const { sin, cos, hypot, floor, round } = Math;

// Lorenz's equations with his own constants. One long stretch of the path is measured out in equal steps, so symbols
// placed along it keep their spacing as they stream.
const SIGMA = 10;
const RHO = 28;
const BETA = 8 / 3;
const DT = 0.002;
const SCALE = 1 / 25;
/** Chosen for a stretch that divides its time evenly between the wings, leaves both eyes open and nearly closes. */
const START = [2, 3, 15];
const STEP = 0.01;
/** Length of path to draw, in form units: the path is closed at the best near return within this range. */
const SHORTEST = 50;
const LONGEST = 72;
/** How far the symbols travel along the path each second. */
const SPEED = 0.11;
/** Vermilion runs carried along the path, and the share of it they cover. */
const RUNS = 9;
const RUN_SHARE = 0.27;

const CREAM = [1, 0.93, 0.8];
const VERMILION = [1, 0.33, 0.14];

let path: Float32Array | null = null;

function trace(): Float32Array {
  const points: number[] = [];
  let [x, y, z] = START;
  let px = 0;
  let py = 0;
  let pz = 0;
  let travelled = 0;
  const speed = (a: number, b: number, c: number) => [SIGMA * (b - a), a * (RHO - c) - b, a * b - BETA * c];
  for (let i = -5000; points.length < (LONGEST / STEP) * 3; i++) {
    const [ax, ay, az] = speed(x, y, z);
    const [bx, by, bz] = speed(x + (ax * DT) / 2, y + (ay * DT) / 2, z + (az * DT) / 2);
    x += bx * DT;
    y += by * DT;
    z += bz * DT;
    const X = x * SCALE;
    const Y = (z - 25) * SCALE;
    const Z = -y * SCALE * 0.8;
    // The first steps only bring the path onto the attractor.
    if (i > 0) {
      const d = hypot(X - px, Y - py, Z - pz);
      for (travelled += d; travelled >= STEP; travelled -= STEP) {
        const back = (travelled - STEP) / d;
        points.push(mix(X, px, back), mix(Y, py, back), mix(Z, pz, back));
      }
    }
    px = X;
    py = Y;
    pz = Z;
  }
  // The path never repeats, but it comes close. Close the loop there and spread the small gap over the last stretch.
  let end = 0;
  let best = Infinity;
  for (let i = round(SHORTEST / STEP); i < points.length / 3; i++) {
    const d = hypot(points[i * 3] - points[0], points[i * 3 + 1] - points[1], points[i * 3 + 2] - points[2]);
    if (d < best) {
      best = d;
      end = i;
    }
  }
  const out = new Float32Array(end * 3);
  const blend = round(3 / STEP);
  for (let i = 0; i < end; i++) {
    const w = smoothstep(end - blend, end, i);
    for (let c = 0; c < 3; c++) out[i * 3 + c] = points[i * 3 + c] + w * (points[c] - points[end * 3 + c]);
  }
  return out;
}

function build(n: number, rng: Rng): FormData {
  path ??= trace();
  const fd = allocForm(n);
  const w = new FormWriter(fd);
  while (!w.full) {
    const at = rng();
    const run = at * RUNS - floor(at * RUNS);
    const hot = run < RUN_SHARE;
    // Each run is brightest at its head.
    const heat = hot ? smoothstep(0, RUN_SHARE, run) : 0;
    const shade = hot ? 0.72 + 0.28 * heat : 0.7 + 0.24 * rng();
    const color = (hot ? VERMILION : CREAM).map((c) => c * shade);
    w.push(0, 0, 0, color, KIND.body, 1 + 0.3 * heat, 0.4 + 0.6 * rng(), at, 0.95, at, heat);
  }
  return shuffleForm(fd, rng);
}

/** Writes a column-major rotation: roll, then yaw, then pitch, in radians. */
function pose(yaw: number, pitch: number, roll: number, m: Float32Array) {
  const cy = cos(yaw);
  const sy = sin(yaw);
  const cp = cos(pitch);
  const sp = sin(pitch);
  const cr = cos(roll);
  const sr = sin(roll);
  m[0] = cy * cr;
  m[1] = cp * sr + sp * sy * cr;
  m[2] = sp * sr - cp * sy * cr;
  m[3] = -cy * sr;
  m[4] = cp * cr - sp * sy * sr;
  m[5] = sp * cr + cp * sy * sr;
  m[6] = sy;
  m[7] = -sp * cy;
  m[8] = cp * cy;
}

/** Rotates (x, y, z) by m into `out` at offset j. */
function place(m: Float32Array, x: number, y: number, z: number, out: Float32Array, j: number) {
  out[j] = m[0] * x + m[3] * y + m[6] * z;
  out[j + 1] = m[1] * x + m[4] * y + m[7] * z;
  out[j + 2] = m[2] * x + m[5] * y + m[8] * z;
}

const M = new Float32Array(9);
function animate(fd: FormData, t: number, target: Float32Array, alpha: Float32Array) {
  const line = (path ??= trace());
  const count = line.length / 3;
  // Turned so both wings stay open to the viewer.
  pose(-0.42 + 0.34 * sin(t * 0.19 - 0.4), 0.12 * sin(t * 0.21 + 1), 0.05 * sin(t * 0.17), M);
  const shift = (t * SPEED) / STEP;
  for (let i = 0; i < fd.n; i++) {
    const at = (fd.param[i * 4] * count + shift) % count;
    const a = floor(at);
    const b = (a + 1) % count;
    const f = at - a;
    const j = i * 3;
    place(
      M,
      mix(line[a * 3], line[b * 3], f),
      mix(line[a * 3 + 1], line[b * 3 + 1], f),
      mix(line[a * 3 + 2], line[b * 3 + 2], f),
      target,
      j
    );
    alpha[i] = fd.alpha[i] * (0.42 + 0.58 * smoothstep(-0.55, 0.35, target[j + 2] + 0.4 * fd.param[i * 4 + 1]));
  }
}

export const attractor: FormDef = {
  id: 'attractor',
  name: 'Strange attractor',
  note: 'circling without repeating',
  description: 'Cream and vermilion symbols stream around the two wings of a Lorenz attractor.',
  current: [0.06, 0.03],
  eddy: 0.04,
  centre: [0, 0],
  extent: 1.1,
  symbols: { spacing: 0.022, depth: 0.6, size: 0.031, wear: 0.4 },
  build,
  animate,
};
