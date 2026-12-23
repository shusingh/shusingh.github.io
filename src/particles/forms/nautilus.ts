import { mix, smoothstep, type Rng } from '../rng';
import { allocForm, FormWriter, KIND, shuffleForm, type FormData, type FormDef } from '../types';

const { sin, cos, exp, log, hypot } = Math;
const TAU = 2 * Math.PI;

// A tube wound along a logarithmic spiral. Each turn is WHORL times wider than the last, so the whorls just touch.
const WHORL = 2.75;
const GROWTH = log(WHORL) / TAU;
const TURNS = TAU * 3.1;
const RADIUS = 0.63;
const TUBE = 0.465;
const RIBS = 26;
const RIB_DEPTH = 0.012;
const FLATTEN = 0.92;

const IVORY = [1, 0.93, 0.8];
const CORAL = [1, 0.42, 0.22];
const RUST = [0.78, 0.24, 0.14];
const GOLD = [0.93, 0.71, 0.36];
const blend = (a: number[], b: number[], t: number) => a.map((x, i) => mix(x, b[i], t));

function build(n: number, rng: Rng): FormData {
  const fd = allocForm(n);
  const w = new FormWriter(fd);
  const area = exp(2 * GROWTH * TURNS) - 1;
  while (!w.full) {
    // Spread evenly over the surface: the wide outer whorl takes most of the grains.
    const t = log(1 + rng() * area) / (2 * GROWTH);
    const a = rng() * TAU;
    if (rng() * (1 + TUBE) > 1 + TUBE * cos(a)) continue;
    // Symbols cluster on the ribs, leaving the grooves between them thin.
    const rib = (0.5 + 0.5 * cos(t * RIBS)) ** 3;
    if (rng() > 0.62 + 0.38 * rib) continue;

    const centre = RADIUS * exp(GROWTH * (t - TURNS));
    const tube = TUBE * centre * (1 + RIB_DEPTH * sin(t * RIBS));
    const d = centre + tube * cos(a);
    const k = t - TURNS - 0.5;
    const ck = cos(k);
    const sk = sin(k);
    const x = d * ck - 0.1;
    const y = d * sk + 0.1;
    const z = tube * sin(a) * FLATTEN;

    // Flame stripes that fade toward the inner whorls and the mouth.
    const outer = 0.5 + 0.5 * cos(a);
    const flame = sin(t * 7 + 1.6 * sin(a) ** 2 + 0.5 * sin(t * 2.3));
    const stripe = smoothstep(0.1, 0.45, flame) * smoothstep(0.12, 0.5, outer) * (1 - smoothstep(0.86, 1, t / TURNS));
    const ground = blend(IVORY, GOLD, 0.22 * rng() + 0.35 * (1 - outer));
    const color = blend(ground, rng() < 0.25 ? RUST : CORAL, rng() < 0.93 ? stripe : 0);
    const shade = (0.17 + 0.83 * smoothstep(0.08, 0.47, outer)) * (0.87 + 0.13 * rib);
    for (let j = 0; j < 3; j++) color[j] *= shade;
    // The side the wind wears away: highest on the upper right, with a ragged boundary.
    const wear = smoothstep(
      0.12,
      0.62,
      0.62 * x + 0.34 * y + 0.1 * z + 0.1 * sin(y * 8) + 0.07 * sin(x * 13) + 0.3 * (rng() - 0.5)
    );

    // The outward direction, tilted by the widening of the spiral and by the slope of the ribs.
    const slope = -(GROWTH * d + TUBE * centre * RIB_DEPTH * RIBS * cos(t * RIBS)) / d;
    const nx = cos(a) * ck - slope * sk;
    const ny = cos(a) * sk + slope * ck;
    const nz = sin(a) / FLATTEN;
    const len = hypot(nx, ny, nz);
    // Store the normal in the form parameters so it follows each symbol through a morph.
    w.push(x, y, z, color, KIND.body, 1 + 0.25 * rib, wear, t / TURNS, 0.95, nx / len, ny / len, nz / len);
  }
  return shuffleForm(fd, rng);
}

/** Column-major rotation: a slow turn left and right, with a slight nod and roll. */
function pose(t: number, m: Float32Array) {
  const pitch = 0.24 * sin(t * 0.24 + 0.6);
  const yaw = 0.5 * sin(t * 0.21);
  const roll = 0.06 * sin(t * 0.2);
  const cp = cos(pitch);
  const sp = sin(pitch);
  const cy = cos(yaw);
  const sy = sin(yaw);
  const cr = cos(roll);
  const sr = sin(roll);
  m[0] = cr * cy - sr * sp * sy;
  m[1] = sr * cy + cr * sp * sy;
  m[2] = -cp * sy;
  m[3] = -sr * cp;
  m[4] = cr * cp;
  m[5] = sp;
  m[6] = cr * sy + sr * sp * cy;
  m[7] = sr * sy - cr * sp * cy;
  m[8] = cp * cy;
}

const M = new Float32Array(9);
function animate(fd: FormData, t: number, target: Float32Array, alpha: Float32Array) {
  pose(t, M);
  const normal = fd.param;
  for (let i = 0; i < fd.n; i++) {
    const j = i * 3;
    const nx = normal[i * 4];
    const ny = normal[i * 4 + 1];
    const nz = normal[i * 4 + 2];
    let x = fd.base[j];
    let y = fd.base[j + 1];
    let z = fd.base[j + 2];
    // The surface breathes by a fraction of a grain's width.
    const swell = 0.007 * sin(5 * x + 7 * y + 4 * z - t * 1.3);
    x += nx * swell;
    y += ny * swell;
    z += nz * swell;
    target[j] = M[0] * x + M[3] * y + M[6] * z;
    target[j + 1] = M[1] * x + M[4] * y + M[7] * z;
    target[j + 2] = M[2] * x + M[5] * y + M[8] * z;
    // The far side is dimmed, which stands in for occlusion in the 2D renderer.
    const facing = M[2] * nx + M[5] * ny + M[8] * nz;
    const lx = M[0] * nx + M[3] * ny + M[6] * nz;
    const ly = M[1] * nx + M[4] * ny + M[7] * nz;
    const light = Math.max(0, -0.5 * lx + 0.65 * ly + 0.57 * facing);
    alpha[i] = fd.alpha[i] * (0.12 + 0.88 * smoothstep(-0.2, 0.18, facing)) * (0.46 + 0.53 * light);
  }
}

export const nautilus: FormDef = {
  id: 'nautilus',
  name: 'Nautilus',
  note: 'carved by the wind',
  description: 'An ivory and coral nautilus shell turns slowly while the wind carries symbols from its edge.',
  current: [0.3, 0.12],
  eddy: 0.09,
  centre: [0, 0],
  extent: 0.92,
  symbols: { spacing: 0.021, depth: 0.28, size: 0.032, wear: 0.155 },
  build,
  animate,
};
