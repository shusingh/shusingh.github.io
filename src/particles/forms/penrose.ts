import { gauss, mix, smoothstep, type Rng } from '../rng';
import { allocForm, FormWriter, KIND, shuffleForm, type FormData, type FormDef } from '../types';

const { sin, cos, PI, sqrt, abs, floor } = Math;
const TAU = PI * 2;
const H = 9.4,
  UNIT = 0.139;
const INK = [0.675, 0.409, 1];
const ACCENT = [1, 0.258, 0.088];
const PULSE = 3,
  INNER_EDGE = 4,
  TURN = TAU / 3;

// Work on an isometric grid. In projection a single L-shaped face turns a
// corner, becoming the inner wall of the next beam without changing shade.
// The other two faces are exact 120-degree copies about the centroid.
const centre = (2 * H - 1) / 3;
function point(x: number, y: number, face: number) {
  const a = -TURN * face,
    dx = (x * UNIT) / sqrt(3),
    dy = (centre - y) * UNIT;
  return [cos(a) * dx - sin(a) * dy, sin(a) * dx + cos(a) * dy] as const;
}

// The projected ridges end at different points on each beam. Only the
// inner rim is a closed triangular path. Set the light just inside it so
// even the 2D renderer keeps the orange and cream symbols distinct.
const inset = 0.0068;
const rim = [0, 1, 2, 0].map((face) => point(0, 3 + (2 * inset) / UNIT, face));
const lapTime = 10.6;
const trail = 0.252;

function build(n: number, rng: Rng): FormData {
  const fd = allocForm(n),
    out = new FormWriter(fd);
  const sparse = n < 16000;
  // Distribute the grains along the entire rim, including the three exact
  // vertices. A moving light changes their opacity, so no grain has to
  // accelerate round a sharp turn or jump back to the start of the path.
  const perSide = floor(Math.min(0.16 * n, Math.max(1550, 0.059 * n)) / 3);
  for (let side = 0; side < 3; side++) {
    const a = rim[side],
      b = rim[side + 1];
    for (let i = 0; i < perSide; i++) {
      const along = i / perSide;
      const glow = i % 4 === 3;
      const fuzz = glow ? 0.0051 : 0.00065;
      out.push(
        mix(a[0], b[0], along) + fuzz * gauss(rng),
        mix(a[1], b[1], along) + fuzz * gauss(rng),
        0.001 * gauss(rng),
        ACCENT,
        KIND.detail,
        glow ? 2.22 : 1.74,
        0,
        (side + along) / 3,
        glow ? 0.56 : 1,
        PULSE,
        (side + along) / 3,
        glow ? 1 : 0
      );
    }
  }
  while (!out.full) {
    const face = floor(rng() * 3);
    // Close the three short bevels explicitly. The long fibres otherwise
    // stop short of a sharp corner at low particle counts.
    const bevel = rng() < (sparse ? 0.028 : 0.016);
    const inside = !bevel && rng() < (H - 3) / (2 * H - 4.5);
    const edge = bevel || rng() < (sparse ? 0.27 : 0.145);
    const threads = sparse ? 13 : 26;
    const lane = rng() < 0.51 ? floor(rng() * threads) / threads : rng();
    const v = bevel ? rng() : edge ? (rng() < 0.5 ? 0 : 1) : 0.022 + 0.956 * lane;
    const u = bevel ? 1 : rng();
    // Each pair of endpoints is one fibre running lengthwise along a beam.
    // Both patches meet on x=1. No outline is drawn at this invisible join.
    const x = inside ? mix(1, 3 - H + 2 * v, u) : mix(1, H - v, u);
    const y = inside ? mix(2 * v, H - 2, u) : mix(2 * v, H - 1 + v, u);
    const [px, py] = point(x, y, face);
    // At y=3 the short bevel ends and the inner edge begins. These
    // fibres were built anticlockwise, so count back from this vertex.
    const onRim = inside && edge && v === 1 && y >= 3;
    const rimPhase = (face - (y - 3) / (H - 5)) / 3;
    const seam = edge && ((inside && v === 0) || (!inside && v === 1));
    const shadow = inside ? 1 - 0.6 * smoothstep(0.57, 1, u) : 1 - 0.25 * smoothstep(0.76, 1, u);
    const lustre = 0.87 + 0.13 * cos(PI * v);
    const shade = edge ? (seam ? 0.74 : 0.99) : INK[face] * shadow * lustre;
    const fuzz = edge ? 0.0011 : 0.0022;
    out.push(
      px + fuzz * gauss(rng),
      py + fuzz * gauss(rng),
      gauss(rng) * 0.007,
      [shade, shade * 0.947, shade * 0.821],
      edge ? KIND.detail : KIND.body,
      edge ? 1.17 : 1.05 + 0.38 * rng(),
      abs(2 * v - 1),
      (face + u) / 3,
      edge ? 0.91 : 0.71 + 0.25 * INK[face],
      onRim ? INNER_EDGE : face,
      onRim ? rimPhase : inside ? -u : u,
      v,
      edge ? 1 : 0
    );
  }
  return shuffleForm(fd, rng);
}

// Circular distance keeps the head and its taper continuous at all three
// turns, including the seam between the last and first sides.
function illumination(distance: number, glow: boolean) {
  const lag = distance - floor(distance + 0.012);
  if (lag >= trail) return 0;
  const head = smoothstep(-0.012, 0, lag);
  const body = smoothstep(trail, 0.056, lag);
  return head * body * (glow ? smoothstep(0.118, 0, lag) : 0.76 + 0.24 * smoothstep(0.045, 0, lag));
}
function animate(fd: FormData, t: number, target: Float32Array, alpha: Float32Array) {
  const roll = 0.041 * sin(0.43 * t),
    yaw = 0.095 * sin(0.38 * t + 0.68),
    pitch = 0.066 * sin(0.32 * t - 0.4);
  const c = cos(roll),
    s = sin(roll),
    cy = cos(yaw),
    sy = sin(yaw),
    cp = cos(pitch),
    sp = sin(pitch);
  const lift = -0.117 + 0.019 * sin(0.64 * t);
  const laps = 0.267 + t / lapTime;
  for (let i = 0; i < fd.n; i++) {
    const j = 3 * i,
      k = 4 * i,
      face = fd.param[k],
      u = fd.param[k + 1],
      v = fd.param[k + 2];
    const x = fd.base[j],
      y = fd.base[j + 1],
      z = fd.base[j + 2];
    let light: number;
    if (face === PULSE) {
      light = illumination(laps - u, v === 1);
    } else if (face === INNER_EDGE) {
      // Let the passing orange replace the cream highlight at this point.
      light = 0.91 * (1 - smoothstep(0.04, 0.51, illumination(laps - u, false)));
    } else {
      const gleam = 0.5 + 0.5 * cos(3.4 * u + v * 0.73 - t * 0.84 + face * TURN);
      light = fd.param[k + 3] ? 0.91 : 0.76 + 0.24 * gleam;
    }
    const X = x * cy + z * sy,
      Z = z * cy - x * sy,
      Y = y * cp - Z * sp;
    target[j] = c * X - s * Y;
    target[j + 1] = s * X + c * Y + lift;
    target[j + 2] = Z * cp + y * sp;
    alpha[i] = fd.alpha[i] * light;
  }
}
export const penrose: FormDef = {
  id: 'penrose',
  name: 'Penrose triangle',
  note: 'three beams in an impossible loop',
  description:
    'Orange light travels clockwise along the inner edge of an impossible triangle made of cream symbols.',
  current: [0.031, 0.038],
  eddy: 0.028,
  driftShare: 0.014,
  centre: [0, -0.117],
  extent: 0.922,
  symbols: { wear: 0.202 },
  build,
  animate,
};
