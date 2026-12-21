import { describe, expect, it } from 'vitest';

import { positionScrollY, readingProgress, sectionAt } from '../progress';

const body = { top: 1000, height: 5000 };
const viewport = 800;
const line = 84;

describe('readingProgress', () => {
  it('is 0 before the body reaches the reading line', () => {
    expect(readingProgress(0, viewport, line, body)).toBe(0);
    expect(readingProgress(body.top - line, viewport, line, body)).toBe(0);
  });

  it('grows through the body and is 1 only once its end is in view', () => {
    const end = body.top + body.height - viewport;
    const half = readingProgress((body.top - line + end) / 2, viewport, line, body);
    expect(half).toBeCloseTo(0.5, 2);
    expect(readingProgress(end - 10, viewport, line, body)).toBeLessThan(1);
    expect(readingProgress(end, viewport, line, body)).toBe(1);
    expect(readingProgress(end + 500, viewport, line, body)).toBe(1);
  });

  it('treats a body shorter than the window as read once its end is visible', () => {
    const short = { top: 300, height: 200 };
    expect(readingProgress(0, viewport, line, short)).toBe(1);
    expect(readingProgress(0, 400, line, short)).toBe(0);
  });

  it('is 0 for an empty body', () => {
    expect(readingProgress(500, viewport, line, { top: 0, height: 0 })).toBe(0);
  });
});

describe('sectionAt', () => {
  const headings = [
    { id: 'a', top: 1200 },
    { id: 'b', top: 2200 },
    { id: 'c', top: 4200 },
  ];

  it('is the opening before the first heading', () => {
    expect(sectionAt(headings, 1100, body)).toEqual({ section: '', within: 0.5 });
  });

  it('is the last heading above the line, with the share of that section read', () => {
    expect(sectionAt(headings, 1700, body)).toEqual({ section: 'a', within: 0.5 });
    expect(sectionAt(headings, 2200, body)).toEqual({ section: 'b', within: 0 });
  });

  it('measures the last section to the end of the body', () => {
    expect(sectionAt(headings, 5100, body)).toEqual({ section: 'c', within: 0.5 });
  });
});

describe('positionScrollY', () => {
  const headings = [
    { id: 'a', top: 1200 },
    { id: 'b', top: 2200 },
  ];

  it('returns to the same point of the saved section', () => {
    expect(positionScrollY({ section: 'a', within: 0.5, progress: 0.9 }, headings, body, viewport, line)).toBe(1700 - line);
  });

  it('falls back to the share of the body when the section no longer exists', () => {
    const y = positionScrollY({ section: 'gone', within: 0.5, progress: 0.5 }, headings, body, viewport, line);
    expect(readingProgress(y, viewport, line, body)).toBeCloseTo(0.5, 2);
  });

  it('round-trips with sectionAt', () => {
    const at = sectionAt(headings, 2600 + line, body);
    const y = positionScrollY({ ...at, progress: 0 }, headings, body, viewport, line);
    expect(y).toBeCloseTo(2600, 5);
  });
});
