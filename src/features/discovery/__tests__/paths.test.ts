import { describe, expect, it } from 'vitest';

import { entryIdFromPath, listHolds, parseListPath } from '../paths';
import { parseListReturn } from '../listReturn';

describe('entryIdFromPath', () => {
  it('maps entry paths to catalogue ids', () => {
    expect(entryIdFromPath('/work/maverick-iq')).toBe('work:maverick-iq');
    expect(entryIdFromPath('/writing/four-queues-one-gpu?section=x')).toBe('writing:four-queues-one-gpu');
  });
  it('refuses lists, unknown slugs and other paths', () => {
    expect(entryIdFromPath('/work')).toBeNull();
    expect(entryIdFromPath('/work/nope')).toBeNull();
    expect(entryIdFromPath('/about')).toBeNull();
  });
});

describe('parseListPath', () => {
  it('accepts the index pages and known topics, with a query', () => {
    expect(parseListPath('/work?tech=Python')).toEqual({ kind: 'work' });
    expect(parseListPath('/projects')).toEqual({ kind: 'projects' });
    expect(parseListPath('/writing?q=rag&tag=rag')).toEqual({ kind: 'writing' });
    expect(parseListPath('/topics/retrieval-systems?type=work')).toEqual({ kind: 'topic', topic: 'retrieval-systems' });
  });
  it('refuses anything that could leave the site or is not a list', () => {
    for (const bad of [
      'https://example.com/work',
      '//example.com/work',
      '/\\example.com',
      '/work#x',
      '/work/maverick-iq',
      '/topics/nope',
      '/topics',
      'javascript:alert(1)',
      '/work?q=a b',
      `/work?q=${'a'.repeat(2500)}`,
      42,
      null,
    ]) {
      expect(parseListPath(bad), String(bad)).toBeNull();
    }
  });
});

describe('listHolds', () => {
  it('holds an entry of its own section, or a member of its topic', () => {
    expect(listHolds({ kind: 'work' }, 'work:maverick-iq')).toBe(true);
    expect(listHolds({ kind: 'writing' }, 'work:maverick-iq')).toBe(false);
    expect(listHolds({ kind: 'topic', topic: 'retrieval-systems' }, 'work:maverick-iq')).toBe(true);
    expect(listHolds({ kind: 'topic', topic: 'retrieval-systems' }, 'work:zero-touch')).toBe(false);
  });
});

describe('parseListReturn', () => {
  it('keeps a valid record', () => {
    const v = { path: '/work?tech=Python', scrollY: 420, keys: ['k2f9a', 'b81cd'] };
    expect(parseListReturn(v)).toEqual(v);
  });
  it('drops records with a foreign path, a bad destination or missing fields', () => {
    expect(parseListReturn({ path: 'https://evil.example/', scrollY: 0, keys: ['a1'] })).toBeNull();
    expect(parseListReturn({ path: '/work', scrollY: 'top', keys: ['a1'] })).toBeNull();
    expect(parseListReturn({ path: '/work', scrollY: 0 })).toBeNull();
    expect(parseListReturn({ path: '/work', scrollY: 0, keys: ['ok', 7, '', 'x'.repeat(41)] })?.keys).toEqual(['ok']);
    expect(parseListReturn('/work')).toBeNull();
  });
});
