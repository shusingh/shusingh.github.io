import { describe, expect, it } from 'vitest';

import { FORMS } from '../forms';
import { mulberry32 } from '../rng';
import { sample } from '../sample';
import { glyphs, symbolAt } from '../symbols';
import { permuteForm } from '../types';

describe('symbol forms', () => {
  it('cycles through the approved drawings in order', () => {
    expect(FORMS.map((form) => form.name)).toEqual(['Trefoil knot', 'Nautilus', 'Penrose triangle']);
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
  it('uses the full mixed alphabet and no missing symbols', () => {
    const used = Array.from({ length: 500 }, (_, i) => symbolAt(i, 3));
    expect(new Set(used)).toEqual(new Set(glyphs));
  });
});
