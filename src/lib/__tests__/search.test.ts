import { describe, expect, it } from 'vitest';

import { matches, snippet, terms } from '../search';

describe('list search', () => {
  it('needs every word', () => {
    expect(matches('Tool calls are gated', terms('gated  TOOL'))).toBe(true);
    expect(matches('Tool calls are gated', terms('gated rust'))).toBe(false);
  });

  it('centres a snippet on the whole phrase when it appears', () => {
    const text = 'Nothing happens without an explicit sign-off. Tool calls are gated by an explicit allow-list.';
    expect(snippet(text, terms('explicit allow-list'))?.hit).toBe('explicit allow-list');
    expect(snippet(text, terms('explicit'))?.hit).toBe('explicit');
    expect(snippet(text, terms('allow-list explicit'))?.hit).toBe('explicit');
    expect(snippet(text, terms('absent'))).toBeNull();
  });
});
