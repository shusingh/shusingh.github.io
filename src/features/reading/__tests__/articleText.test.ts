import { createElement } from 'react';
import { describe, expect, it } from 'vitest';

import { nodeText, shortName } from '../articleText';

describe('nodeText', () => {
  it('reads strings, numbers and nested elements in order, as textContent would', () => {
    const heading = ['Parse at ', createElement('code', null, 'the edge'), ', then ', createElement('em', null, 'trust'), ' ', 2];
    expect(nodeText(heading)).toBe('Parse at the edge, then trust 2');
  });

  it('ignores empty and boolean content', () => {
    expect(nodeText([null, undefined, false, true, 'Results'])).toBe('Results');
  });
});

describe('shortName', () => {
  it('keeps a short name and cuts a long one to 90 characters ending in an ellipsis', () => {
    expect(shortName('Fig. 1')).toBe('Fig. 1');
    const long = 'a'.repeat(120);
    expect(shortName(long)).toHaveLength(90);
    expect(shortName(long).endsWith('...')).toBe(true);
  });
});
