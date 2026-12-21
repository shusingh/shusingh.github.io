import { smoothstep, type Rng } from '../rng';
import { allocForm, FormWriter, shuffleForm, type FormData, type FormDef } from '../types';
import { ginkgo as ginkgoGrains } from './revised';

/*
 * A ginkgo leaf turning slowly in the air: a fan of gold grains with brighter forking veins, a short stem
 * and loose flecks drifting around it. The grains are placed parametrically in revised.ts.
 */

// Where blade meets stem, in form units. The leaf's grains come from src/particles/forms/revised.ts.
const BASE_Y = -0.25;
const ROLE = { fleck: 3 } as const;

function build(n: number, rng: Rng): FormData {
  const fd = allocForm(n);
  ginkgoGrains(n, rng, new FormWriter(fd));
  return shuffleForm(fd, rng);
}

interface Pose {
  m: number[];
  tx: number;
  ty: number;
  tz: number;
  s: number;
}

function rotation(yaw: number, pitch: number, roll: number): number[] {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  // R = Rz(roll) * Ry(yaw) * Rx(pitch)
  return [cr * cy, cr * sy * sp - sr * cp, cr * sy * cp + sr * sp, sr * cy, sr * sy * sp + cr * cp, sr * sy * cp - cr * sp, -sy, cy * sp, cy * cp];
}

const main: Pose = { m: [], tx: 0, ty: 0, tz: 0, s: 1 };
const PIVOT_Y = 0.12; // the leaf turns about a point in its blade, not its stem

function animate(fd: FormData, t: number, target: Float32Array, alpha: Float32Array) {
  main.m = rotation(0.48 * Math.sin(0.31 * t) + 0.06, 0.2 * Math.sin(0.26 * t + 1) - 0.12, -0.18 + 0.09 * Math.sin(0.2 * t + 2));
  main.tx = -0.04 + 0.025 * Math.sin(0.29 * t);
  main.ty = 0.04 + 0.03 * Math.sin(0.41 * t + 0.4);
  main.tz = 0;
  main.s = 1;
  const { param, base, alpha: rest, n } = fd;
  for (let i = 0; i < n; i++) {
    const role = param[i * 4];
    const i3 = i * 3;
    if (role === ROLE.fleck) {
      const span = 2.6;
      let x = param[i * 4 + 1] + 0.035 * t;
      x = ((((x + 1.3) % span) + span) % span) - 1.3;
      let y = param[i * 4 + 2] + 0.022 * t;
      y = ((((y + 1) % 2) + 2) % 2) - 1;
      target[i3] = x;
      target[i3 + 1] = y + 0.02 * Math.sin(0.8 * t + param[i * 4 + 3]);
      target[i3 + 2] = base[i3 + 2];
      alpha[i] = rest[i] * smoothstep(1.3, 1.0, Math.abs(x)) * smoothstep(1, 0.8, Math.abs(y));
      continue;
    }
    const pose = main;
    const lx = base[i3];
    const ly = base[i3 + 1] - PIVOT_Y;
    const r = Math.hypot(lx, base[i3 + 1] - BASE_Y);
    // A slow ripple runs across the blade as if air were moving under it.
    const lz = base[i3 + 2] + 0.022 * Math.sin(2.4 * r - 1.9 * t) * r;
    const m = pose.m;
    const x = m[0] * lx + m[1] * ly + m[2] * lz;
    const y = m[3] * lx + m[4] * ly + m[5] * lz;
    const z = m[6] * lx + m[7] * ly + m[8] * lz;
    target[i3] = pose.tx + x * pose.s;
    target[i3 + 1] = pose.ty + y * pose.s;
    target[i3 + 2] = pose.tz + z * pose.s;
    // Faces turned away from the light read a little darker.
    alpha[i] = rest[i] * (0.8 + 0.2 * Math.abs(m[8]));
  }
}

export const ginkgo: FormDef = {
  id: 'ginkgo',
  name: 'Ginkgo',
  note: 'turning slowly as it falls',
  description: 'A ginkgo leaf made of golden grains, turning slowly in the air as it falls.',
  current: [0.085, 0.022],
  eddy: 0.045,
  driftShare: 0.045,
  centre: [0.0, 0.0],
  extent: 1.21,
  build,
  animate,
};
