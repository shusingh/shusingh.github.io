import { gauss, type Rng } from '../rng';
import { allocForm, FormWriter, KIND, shuffleForm, type FormData, type FormDef } from '../types';

// A folded square viewed from slightly above. Faces share vertices so that the
// paper stays joined along each crease as the wings lift.
const paper = [
  [-0.803, 0.245, 0.01], // 0 beak
  [-0.586, 0.426, 0.015],
  [-0.607, 0.321, 0.051],
  [-0.479, 0.374, -0.008],
  [-0.298, -0.121, 0.026],
  [-0.184, -0.08, 0.108],
  [-0.197, -0.186, 0.028], // 4 throat
  [-0.006, 0.119, 0.025],
  [0.233, 0.018, 0.037],
  [0.092, -0.158, 0.064], // 7 back
  [0.773, 0.367, -0.04],
  [0.29, 0.032, 0.073], // 10 tail
  [-0.116, 0.658, -0.42],
  [0.186, 0.265, -0.18],
  [-0.058, 0.146, -0.115], // 12 far wing
  [0.437, -0.563, 0.435],
  [0.019, -0.357, 0.272],
  [0.14, -0.246, 0.346], // 15 near wing
  [-0.435, 0.188, 0.048], // 18 neck crease
];
// Vertex indices and diffuse brightness. The two sides of a fold catch
// different amounts of light. Only the cap at the head carries vermilion.
const faces = [
  [0, 1, 2, 0.85],
  [1, 3, 2, 1],
  [2, 3, 18, 0.59],
  [2, 18, 4, 0.92],
  [18, 5, 4, 0.48],
  [3, 5, 18, 0.74],
  [4, 5, 6, 0.78],
  [4, 7, 5, 0.52],
  [5, 7, 8, 0.89],
  [5, 8, 9, 0.65],
  [6, 5, 9, 0.53],
  [7, 10, 8, 0.87],
  [8, 10, 11, 0.51],
  [11, 10, 9, 0.72],
  [8, 11, 9, 0.54],
  [4, 12, 14, 0.79],
  [14, 12, 13, 0.38],
  [14, 13, 7, 0.55],
  [7, 13, 8, 0.74],
  [4, 14, 7, 0.68],
  [6, 9, 16, 0.82],
  [16, 9, 17, 0.46],
  [16, 17, 15, 0.96],
  [9, 8, 17, 0.58],
  [17, 8, 15, 0.71],
];
const distance = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const weights = faces.map(([i, j, k]) => {
  const a = distance(paper[i], paper[j]),
    b = distance(paper[j], paper[k]),
    c = distance(paper[k], paper[i]);
  const s = (a + b + c) / 2;
  return Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c))) + 0.006;
});
const total = weights.reduce((a, b) => a + b, 0);
function build(n: number, rng: Rng) {
  const fd = allocForm(n),
    out = new FormWriter(fd);
  while (!out.full) {
    let pick = rng() * total,
      face = 0;
    while (face < faces.length - 1 && pick > weights[face]) pick -= weights[face++];
    const [, , , value] = faces[face];
    const edge = rng() < (n < 14000 ? 0.27 : 0.15);
    let u = rng(),
      v = rng();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    if (edge) {
      const side = Math.floor(3 * rng());
      if (side === 0) u = 0;
      else if (side === 1) v = 0;
      else v = 1 - u;
    }
    const shade = edge ? 1 : value * (0.82 + 0.18 * rng());
    const rgb = face === 1 ? [0.98, 0.344, 0.16] : [shade, 0.956 * shade, 0.854 * shade];
    const fuzz = edge ? 0.00094 : 0.002;
    out.push(
      fuzz * gauss(rng),
      fuzz * gauss(rng),
      fuzz * gauss(rng),
      rgb,
      edge ? KIND.detail : KIND.body,
      edge ? 1.16 : 0.91 + rng() * 0.44,
      edge ? 0 : 1 - Math.min(u, v, 1 - u - v) * 3,
      face / faces.length,
      edge ? 0.89 : 0.5 + 0.42 * value,
      face,
      u,
      v
    );
  }
  return shuffleForm(fd, rng);
}
const pose = paper.map((point) => point.slice());
function animate(fd: FormData, t: number, target: Float32Array, alpha: Float32Array) {
  const roll = 0.062 * Math.sin(0.51 * t),
    yaw = 0.168 * Math.sin(0.285 * t + 0.42);
  const c = Math.cos(roll),
    s = Math.sin(roll),
    cy = Math.cos(yaw),
    sy = Math.sin(yaw);
  const flap = 0.219 * Math.sin(0.88 * t + 0.16) + 0.05 * Math.sin(1.76 * t);
  for (let i = 0; i < paper.length; i++) {
    const x = paper[i][0];
    let y = paper[i][1],
      z = paper[i][2];
    if (i >= 12 && i <= 17) {
      const hinge = i <= 14 ? flap : -flap;
      const axis = i <= 14 ? 0.048 : -0.14;
      const up = (y - axis) * Math.cos(hinge) - (z - 0.05) * Math.sin(hinge);
      z = (y - axis) * Math.sin(hinge) + (z - 0.05) * Math.cos(hinge) + 0.05;
      y = up + axis;
    }
    const X = x * cy + z * sy;
    pose[i][0] = X * c - y * s;
    pose[i][1] = X * s + y * c + 0.037 * Math.sin(0.88 * t - 0.84) - 0.04;
    pose[i][2] = (z * cy - x * sy) * 0.66;
  }
  for (let i = 0; i < fd.n; i++) {
    const k = i * 4,
      j = i * 3,
      face = fd.param[k],
      f = faces[face];
    const A = pose[f[0]],
      B = pose[f[1]],
      C = pose[f[2]],
      u = fd.param[k + 1],
      v = fd.param[k + 2];
    for (let axis = 0; axis < 3; axis++)
      target[j + axis] = A[axis] * (1 - u - v) + B[axis] * u + C[axis] * v + fd.base[j + axis];
    alpha[i] = fd.alpha[i] * (0.94 + 0.055 * Math.cos(0.74 * t + face * 0.9));
  }
}
export const crane: FormDef = {
  id: 'crane',
  name: 'Origami crane',
  note: 'gliding on folded wings',
  description: 'A cream paper crane with a vermilion crown raises and lowers its sharply folded wings.',
  current: [0.052, 0.015],
  eddy: 0.029,
  driftShare: 0.015,
  centre: [0, 0],
  extent: 0.92,
  build,
  animate,
};
