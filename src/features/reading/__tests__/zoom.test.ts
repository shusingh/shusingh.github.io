import { describe, expect, it } from 'vitest';

import { canPan, clampPan, clampScale, fitScale, ZOOM_LIMITS, zoomAbout } from '../zoom';

const stage = { width: 1000, height: 600 };

describe('fitScale', () => {
  it('fits the limiting dimension', () => {
    expect(fitScale({ width: 2000, height: 600 }, stage)).toBe(0.5);
    expect(fitScale({ width: 500, height: 1200 }, stage)).toBe(0.5);
    expect(fitScale({ width: 500, height: 300 }, stage)).toBe(2);
  });

  it('is 1 for an unmeasured figure', () => {
    expect(fitScale({ width: 0, height: 0 }, stage)).toBe(1);
  });
});

describe('clampScale', () => {
  it('keeps the scale within its limits', () => {
    expect(clampScale(100)).toBe(ZOOM_LIMITS.max);
    expect(clampScale(0)).toBe(ZOOM_LIMITS.min);
    expect(clampScale(1.5)).toBe(1.5);
  });
});

describe('clampPan', () => {
  const content = { width: 1000, height: 600 };

  it('centres a figure that fits', () => {
    expect(clampPan({ scale: 1, x: 300, y: -200 }, content, stage)).toEqual({ scale: 1, x: 0, y: 0 });
    expect(canPan(1, content, stage)).toBe(false);
  });

  it('pans only as far as the figure overhangs', () => {
    expect(clampPan({ scale: 2, x: 5000, y: -5000 }, content, stage)).toEqual({ scale: 2, x: 500, y: -300 });
    expect(canPan(2, content, stage)).toBe(true);
  });
});

describe('zoomAbout', () => {
  it('keeps the point under the pointer still', () => {
    const view = zoomAbout({ scale: 1, x: 0, y: 0 }, 2, { x: 100, y: 50 });
    expect(view).toEqual({ scale: 2, x: -100, y: -50 });
  });

  it('zooms about the centre by default', () => {
    expect(zoomAbout({ scale: 2, x: 40, y: 0 }, 0.5, { x: 0, y: 0 })).toEqual({ scale: 1, x: 20, y: 0 });
  });
});
