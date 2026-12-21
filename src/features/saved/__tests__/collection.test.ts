import { describe, expect, it } from 'vitest';

import type { EntryId } from '@/catalog/catalog';

import {
  addSaved,
  isSaved,
  positionCount,
  recordVisit,
  removeSaved,
  restoreHistory,
  restorePositions,
  restoreSaved,
  restoreSearches,
  weakest,
} from '../collection';

const a = 'writing:four-queues-one-gpu' as EntryId;
const b = 'projects:roundhouse' as EntryId;
const c = 'work:maverick-iq' as EntryId;

describe('saved items', () => {
  it('adds to the front and never duplicates', () => {
    const once = addSaved([], a, 1);
    const twice = addSaved(once, a, 2);
    expect(twice).toEqual([{ id: a, at: 1 }]);
    expect(addSaved(twice, b, 3)).toEqual([
      { id: b, at: 3 },
      { id: a, at: 1 },
    ]);
  });

  it('saves and unsaves an entry', () => {
    const on = addSaved([], a, 1);
    expect(isSaved(on, a)).toBe(true);
    const off = removeSaved(on, a);
    expect(isSaved(off, a)).toBe(false);
    expect(off).toEqual([]);
  });

  it('does not change the input list', () => {
    const list = [{ id: a, at: 1 }];
    removeSaved(list, a);
    addSaved(list, b, 2);
    expect(list).toEqual([{ id: a, at: 1 }]);
  });

  it('restores a removed item in date order', () => {
    const list = [
      { id: c, at: 30 },
      { id: b, at: 20 },
      { id: a, at: 10 },
    ];
    const removed = list[1];
    expect(restoreSaved(removeSaved(list, b), [removed])).toEqual(list);
  });

  it('keeps the current record when the item was saved again before Undo', () => {
    expect(restoreSaved([{ id: b, at: 50 }], [{ id: b, at: 20 }])).toEqual([{ id: b, at: 50 }]);
  });
});

describe('reading history', () => {
  it('records newest first, once per entry', () => {
    let list = recordVisit([], a, 1);
    list = recordVisit(list, b, 2);
    list = recordVisit(list, a, 3);
    expect(list).toEqual([
      { id: a, at: 3 },
      { id: b, at: 2 },
    ]);
  });

  it('keeps within the cap, dropping the oldest', () => {
    let list = recordVisit([], a, 1, 2);
    list = recordVisit(list, b, 2, 2);
    list = recordVisit(list, c, 3, 2);
    expect(list.map((item) => item.id)).toEqual([c, b]);
  });

  it('merges cleared history back without duplicates or overflow', () => {
    const cleared = [
      { id: b, at: 20 },
      { id: a, at: 10 },
    ];
    const since = [
      { id: a, at: 30 },
      { id: c, at: 25 },
    ];
    expect(restoreHistory(since, cleared, 3)).toEqual([
      { id: a, at: 30 },
      { id: c, at: 25 },
      { id: b, at: 20 },
    ]);
    expect(restoreHistory(since, cleared, 2)).toHaveLength(2);
  });
});

describe('searches and positions', () => {
  it('merges cleared searches back after newer ones, without repeats', () => {
    expect(restoreSearches(['gpu'], ['retrieval', 'gpu', 'queues'], 3)).toEqual(['gpu', 'retrieval', 'queues']);
    expect(restoreSearches([], ['a', 'b', 'c'], 2)).toEqual(['a', 'b']);
  });

  it('merges cleared positions back, preferring positions recorded since', () => {
    const old = { section: 'one', within: 0.5, progress: 0.2, at: 1 };
    const fresh = { section: 'two', within: 0.1, progress: 0.6, at: 2 };
    const merged = restorePositions({ [a]: fresh }, { [a]: old, [b]: old });
    expect(merged).toEqual({ [a]: fresh, [b]: old });
    expect(positionCount(merged)).toBe(2);
  });

  it('keeps only the newest positions within the cap after Undo', () => {
    const at = (n: number) => ({ section: '', within: 0, progress: 0, at: n });
    expect(Object.keys(restorePositions({ [a]: at(3) }, { [b]: at(1), [c]: at(2) }, 2))).toEqual([a, c]);
  });
});

describe('persistence', () => {
  it('reports the least durable store', () => {
    expect(weakest(['local', 'local'])).toBe('local');
    expect(weakest(['local', 'session'])).toBe('session');
    expect(weakest(['session', 'memory', 'local'])).toBe('memory');
    expect(weakest([])).toBe('local');
  });
});
