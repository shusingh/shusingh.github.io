import { gauss, smoothstep as smooth, type Rng } from '../rng';
import { allocForm, FormWriter, KIND, shuffleForm, type FormData, type FormDef } from '../types';
const { sin, cos, pow, abs, hypot, floor } = Math,
  T = 2 * Math.PI;
// Preserve the original trefoil's seeded placement and apparent dimensions.
function build(n: number, r: Rng): FormData {
  const fd = allocForm(n),
    w = new FormWriter(fd),
    g = () => gauss(r);
  while (!w.full) {
    const u = r() * T,
      v = r() < 0.74 ? floor(r() * 47) / 23 - 1 : r() * 2 - 1;
    const a = sin(u),
      b = cos(u),
      c = sin(2 * u),
      d = cos(2 * u);
    let x = 0.253 * (a + 2 * c),
      y = 0.242 * (-b + 2 * d) - 0.058,
      z = 0.265 * sin(3 * u);
    const dx = b + 4 * d,
      dy = a - 4 * c,
      len = hypot(dx, dy);
    const turn = 3 * u + 0.4 + v * 0.67;
    const side = 0.144 * v,
      radial = side * (0.74 + 0.28 * cos(turn)),
      fold = 0.136 * (1 - v * v) * sin(turn);
    const soft = r() < 0.085 ? 0.002 : 0.00165;
    x += (dy / len) * radial + g() * soft;
    y -= (dx / len) * radial + g() * soft;
    z += fold + g() * soft;
    const line = abs(v) > 0.951 || abs(v + 0.65) < 0.003 || abs(v - 0.44) < 0.002;
    const k = 0.5 + 0.5 * cos(u * 3 + v * 1.75 - 0.9),
      q = smooth(0.19, 0.92, k);
    const color = line ? [1, 0.88, 0.68] : [1, 0.215 + 0.635 * q, 0.103 + 0.675 * q];
    w.push(
      x,
      y,
      z,
      color,
      line ? KIND.detail : KIND.body,
      0.95 + r() * 0.46,
      abs(v),
      u / T,
      line ? 0.99 : 0.78 + r() * 0.2,
      u,
      v,
      k
    );
  }
  return shuffleForm(fd, r);
}
function animate(fd: FormData, t: number, p: Float32Array, a: Float32Array) {
  const yaw = 0.35 * sin(t * 0.32 + 0.44),
    pitch = 0.28 * cos(t * 0.28),
    roll = 0.28 + 0.17 * sin(t * 0.25);
  const cy = cos(yaw),
    sy = sin(yaw),
    cp = cos(pitch),
    sp = sin(pitch),
    cr = cos(roll),
    sr = sin(roll);
  for (let i = 0; i < fd.n; i++) {
    const j = i * 3,
      k = i * 4,
      u = fd.param[k],
      v = fd.param[k + 1],
      f = sin(3 * u + t * 0.8);
    const x = fd.base[j],
      y = fd.base[j + 1],
      z = fd.base[j + 2] + 0.056 * f * (0.5 + v);
    const X = cy * x + sy * z,
      Z = cy * z - sy * x,
      Y = cp * y - sp * Z;
    p[j] = cr * X - sr * Y;
    p[j + 1] = sr * X + cr * Y + 0.028 * sin(0.55 * t);
    p[j + 2] = cp * Z + sp * y;
    a[i] = Math.min(
      1,
      fd.alpha[i] * (0.53 + 0.42 * smooth(-0.3, 0.17, z) + 0.2 * pow(0.5 + 0.5 * sin(3 * u - t * 1.25 + v), 5))
    );
  }
}
export const trefoil: FormDef = {
  id: 'silk',
  name: 'Trefoil knot',
  note: 'turning in a continuous loop',
  description: 'A continuous coral and ivory ribbon turns slowly through a trefoil knot.',
  current: [0.05, 0.035],
  eddy: 0.038,
  driftShare: 0.032,
  centre: [0, 0],
  extent: 1.11,
  symbols: { spacing: 0.022, depth: 0.44, size: 0.038 },
  build,
  animate,
};
