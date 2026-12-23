import { describe, expect, it } from 'vitest';

import { FORMS } from '../forms';
import { attractor } from '../forms/attractor';
import { mulberry32 } from '../rng';
import { sample } from '../sample';
import { glyphs, symbolAt } from '../symbols';
import { permuteForm } from '../types';

describe('symbol forms', () => {
  it('cycles through the approved drawings in order', () => {
    expect(FORMS.map((form) => form.name)).toEqual([
      'Trefoil knot',
      'Nautilus',
      'Strange attractor',
      'Penrose triangle',
    ]);
  });
  for (const form of FORMS)
    it('keeps ' + form.name + ' complete on narrow and wide screens', () => {
      for (const n of [690, 2680]) {
        const fd = sample(form, n, mulberry32(33));
        expect(fd.n).toBe(n);
        const reverse = permuteForm(
          fd,
          Uint32Array.from({ length: n }, (_, i) => n - 1 - i)
        );
        const pos = new Float32Array(n * 3),
          alpha = new Float32Array(n);
        for (const t of [0.55, 7, 22]) {
          form.animate(reverse, t, pos, alpha);
          expect(pos.every(Number.isFinite)).toBe(true);
          expect(alpha.every(Number.isFinite)).toBe(true);
          expect(alpha.some((a) => a > 0.5)).toBe(true);
        }
        if (form.id === 'nautilus') {
          for (let i = 0; i < n; i++) {
            const [x, y, z] = reverse.param.subarray(i * 4, i * 4 + 3);
            expect(Math.hypot(x, y, z)).toBeCloseTo(1, 4);
          }
        }
      }
    });
  it('keeps the attractor inside the frame, streaming without a jump', () => {
    const n = 690;
    const fd = sample(attractor, n, mulberry32(33));
    const pos = new Float32Array(n * 3);
    const later = new Float32Array(n * 3);
    const alpha = new Float32Array(n);
    let reach = 0;
    let step = 0;
    // Long enough for every symbol to pass the point where the path is closed.
    for (let t = 0; t < 700; t += 3.7) {
      attractor.animate(fd, t, pos, alpha);
      attractor.animate(fd, t + 1 / 60, later, alpha);
      expect(alpha.every((a) => a >= 0 && a <= 1)).toBe(true);
      for (let i = 0; i < n * 3; i += 3) {
        reach = Math.max(reach, Math.abs(pos[i]), Math.abs(pos[i + 1]));
        step = Math.max(step, Math.hypot(later[i] - pos[i], later[i + 1] - pos[i + 1]));
      }
    }
    expect(reach).toBeLessThan(attractor.extent);
    expect(step).toBeLessThan(0.03);
  });
  it('uses the full mixed alphabet and no missing symbols', () => {
    const used = Array.from({ length: 500 }, (_, i) => symbolAt(i, 3));
    expect(new Set(used)).toEqual(new Set(glyphs));
  });
});
