import { permuteForm, KIND, type FormDef } from './types';
import type { Rng } from './rng';
// Thin a high-resolution sample of each real form. Keep the lattice attached to
// the material, including where surfaces overlap, as it moves.
export function sample(def: FormDef, n: number, rng: Rng) {
  const m = n * 12,
    src = def.build(m, rng),
    pos = new Float32Array(m * 3);
  def.animate(src, 0.5, pos, new Float32Array(m));
  for (let i = 0; i < m; i++) {
    const per = 3.75 / (3.75 - pos[i * 3 + 2]);
    pos[3 * i] *= per * 1.13;
    pos[3 * i + 1] *= per * 0.9;
    pos[3 * i + 2] *= def.id === 'nautilus' ? 0.28 : def.id === 'silk' ? 0.44 : 0.16;
  }
  const map = new Uint32Array(n),
    chosen = new Uint8Array(m);
  // Ignore the back of the shell, leaving enough around the rim for its turn.
  if (def.id === 'nautilus') {
    for (let i = 0; i < m; i++) if (src.param[i * 4 + 2] < -0.36) chosen[i] = 1;
  }
  const scale = Math.sqrt(2680 / n);
  const gap = (def.id === 'nautilus' ? 0.021 : def.id === 'silk' ? 0.022 : 0.017) * scale;
  const cell = gap * 1.12,
    hash = (a: number, b: number, c: number) => a * 1048576 + b * 1024 + c;
  const buckets = new Map<number, number[]>();
  let j = 0;
  function tryPoint(i: number, dist: number) {
    const x = pos[i * 3],
      y = pos[i * 3 + 1],
      z = pos[i * 3 + 2] * 0.75;
    const a = Math.floor(x / cell),
      b = Math.floor(y / cell),
      c = Math.floor(z / cell);
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (let dz = -1; dz <= 1; dz++) {
          const list = buckets.get(hash(a + dx, b + dy, c + dz));
          if (!list) continue;
          for (const k of list) {
            const X = pos[k * 3] - x,
              Y = pos[k * 3 + 1] - y,
              Z = pos[k * 3 + 2] * 0.75 - z;
            if (X * X + Y * Y + Z * Z < dist * dist) return;
          }
        }
    const key = hash(a, b, c);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(i);
    chosen[i] = 1;
    map[j++] = i;
  }
  // Preserve the triangle's moving orange highlight without allowing it to mask the inner edge.
  if (def.id === 'penrose') {
    for (let i = 0; i < m && j < n; i++)
      if (src.param[i * 4] === 3 && src.param[i * 4 + 2] === 0) tryPoint(i, 0.76 * gap);
    buckets.clear();
  }
  for (let i = 0; i < m && j < n; i++)
    if (src.kind[i] === KIND.detail && !chosen[i] && !(def.id === 'penrose' && src.param[i * 4] === 3))
      tryPoint(i, 1.04 * gap);
  for (const factor of [1, 0.88, 0.76, 0.65, 0.5, 0.35, 0]) {
    for (let i = 0; i < m && j < n; i++)
      if (!chosen[i] && !(def.id === 'penrose' && src.param[i * 4] === 3)) tryPoint(i, factor * gap);
    if (j === n) break;
  }
  if (j !== n) throw new Error('Not enough candidates for ' + def.id);
  return permuteForm(src, map);
}
