import { describe, expect, it } from 'vitest';

import { readingView, viewHref } from '../view';

const q = (s: string) => new URLSearchParams(s);

describe('readingView', () => {
  it('defaults to the full article', () => {
    expect(readingView(q(''), true)).toEqual({ view: 'full', section: null });
  });

  it('shows the overview only for entries that have one', () => {
    expect(readingView(q('view=overview'), true).view).toBe('overview');
    expect(readingView(q('view=overview'), false).view).toBe('full');
    expect(readingView(q('view=OVERVIEW'), true).view).toBe('full');
  });

  it('lets a section link win over the overview', () => {
    expect(readingView(q('view=overview&section=the-results'), true)).toEqual({ view: 'full', section: 'the-results' });
  });

  it('lets a fragment win over the overview', () => {
    expect(readingView(q('view=overview'), true, '#the-results').view).toBe('full');
    expect(readingView(q('view=overview'), true, '').view).toBe('overview');
  });

  it('ignores an empty or oversized section', () => {
    expect(readingView(q('section='), true).section).toBeNull();
    expect(readingView(q(`section=${'a'.repeat(201)}`), true).section).toBeNull();
  });
});

describe('viewHref', () => {
  it('gives each view its own address', () => {
    expect(viewHref('/work/maverick-iq', 'overview')).toBe('/work/maverick-iq?view=overview');
    expect(viewHref('/work/maverick-iq', 'full')).toBe('/work/maverick-iq');
  });
});
