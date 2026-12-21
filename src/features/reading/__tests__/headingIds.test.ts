import { describe, expect, it } from 'vitest';

import { sectionHref, uniqueHeadingIds } from '../headingIds';

describe('uniqueHeadingIds', () => {
  it('keeps ids that are already unique', () => {
    const ids = uniqueHeadingIds([
      { id: 'the-problem', text: 'The problem' },
      { id: 'the-results', text: 'The results' },
    ]);
    expect(ids).toEqual(['the-problem', 'the-results']);
  });

  it('suffixes duplicates in document order, skipping ids taken later in the page', () => {
    const ids = uniqueHeadingIds([
      { id: 'results', text: 'Results' },
      { id: 'results', text: 'Results' },
      { id: 'results-1', text: 'Results, again' },
      { id: 'results', text: 'Results' },
    ]);
    expect(ids).toEqual(['results', 'results-2', 'results-1', 'results-3']);
  });

  it('gives a missing id the slug of the heading text, unique against the rest', () => {
    const ids = uniqueHeadingIds([
      { id: '', text: 'Design decisions' },
      { id: 'design-decisions', text: 'Design decisions' },
      { id: '', text: 'Design decisions' },
      { id: '', text: '' },
      { id: '', text: '???' },
    ]);
    expect(ids).toEqual(['design-decisions-1', 'design-decisions', 'design-decisions-2', 'section', 'section-1']);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('avoids reserved ids used elsewhere in the document', () => {
    expect(uniqueHeadingIds([{ id: 'main', text: 'Main' }], ['main'])).toEqual(['main-1']);
  });

  it('is deterministic', () => {
    const input = [
      { id: '', text: 'A' },
      { id: 'a', text: 'A' },
      { id: 'a', text: 'A' },
    ];
    expect(uniqueHeadingIds(input)).toEqual(uniqueHeadingIds(input));
  });
});

describe('sectionHref', () => {
  it('encodes the id into the section parameter', () => {
    expect(sectionHref('/projects/roundhouse', 'results')).toBe('/projects/roundhouse?section=results');
    expect(sectionHref('/writing/x', 'a b&c')).toBe('/writing/x?section=a%20b%26c');
  });
});
