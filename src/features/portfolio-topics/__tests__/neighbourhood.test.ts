import { describe, expect, it } from 'vitest';

import { catalog, getEntry, getTopic, topicList, topicMembers, type CatalogEntry } from '@/catalog/catalog';
import { curatedRelated } from '@/data/discovery';
import type { Topic } from '@/data/types';

import { MAX_NEIGHBOURS, linkedWork, listNames, memberReason, visibleMembers } from '../neighbourhood';

const topic = (slug: string) => getTopic(slug) as Topic;
const entry = (id: string) => getEntry(id) as CatalogEntry;
const ids = (items: { entry: CatalogEntry }[]) => items.map((i) => i.entry.id);

describe('topic members on the map', () => {
  it('shows only real members, within the limit, and counts them all', () => {
    for (const t of topicList) {
      const members = topicMembers(t.slug);
      const { shown, total } = visibleMembers(t);
      expect(total, t.slug).toBe(members.length);
      expect(shown.length, t.slug).toBe(Math.min(MAX_NEIGHBOURS, members.length));
      expect(new Set(ids(shown)).size, t.slug).toBe(shown.length);
      for (const m of shown) expect(m.entry.topics, `${t.slug} ${m.entry.id}`).toContain(t.slug);
    }
  });

  it('is deterministic, in the order of the topic page, whatever order the picks were made in', () => {
    for (const t of topicList) {
      const shown = ids(visibleMembers(t).shown);
      expect(ids(visibleMembers(t).shown)).toEqual(shown);
      expect(topicMembers(t.slug).map((e) => e.id).filter((id) => shown.includes(id))).toEqual(shown);
    }
    expect(ids(visibleMembers(topic('distributed-systems')).shown)).toEqual([
      'work:eu-dsa-pipeline',
      'work:disco-ta',
      'projects:switchyard',
      'projects:distributed-rate-limiter',
      'writing:four-queues-one-gpu',
      'writing:idempotency-the-underloved-primitive',
    ]);
  });

  it('shows every type a topic has', () => {
    for (const t of topicList) {
      expect(new Set(visibleMembers(t).shown.map((m) => m.entry.kind)), t.slug).toEqual(new Set(topicMembers(t.slug).map((e) => e.kind)));
    }
  });

  it('always includes the selected member, and changes nothing when it was already there', () => {
    for (const t of topicList) {
      const usual = ids(visibleMembers(t).shown);
      for (const e of topicMembers(t.slug)) {
        const shown = ids(visibleMembers(t, e.id).shown);
        expect(shown, `${t.slug} ${e.id}`).toContain(e.id);
        expect(shown).toHaveLength(usual.length);
        if (usual.includes(e.id)) expect(shown).toEqual(usual);
      }
    }
  });

  it('says why each member is there, from the data that placed it', () => {
    expect(memberReason(entry('projects:switchyard'), topic('distributed-systems'))).toBe('Tagged Distributed Systems');
    expect(memberReason(entry('work:disco-ta'), topic('distributed-systems'))).toBe('Its stack lists Step Functions');
    expect(memberReason(entry('projects:dify'), topic('distributed-systems'))).toBe('Placed here by hand');
    for (const t of topicList) {
      for (const e of topicMembers(t.slug)) {
        const tagged = e.tags.some((tag) => t.tags.some((own) => own.toLowerCase() === tag.toLowerCase()));
        expect(memberReason(e, t) === 'Placed here by hand', `${t.slug} ${e.id}`).toBe(!tagged);
        if (!tagged) expect(t.include).toContain(e.id);
      }
    }
  });

  it('copes with a topic that has no members', () => {
    expect(visibleMembers({ ...topic('observability'), slug: 'nothing-here' })).toEqual({ shown: [], total: 0 });
  });
});

describe('linked work on the map', () => {
  it('uses curated links in both directions, word for word, and marks everything else as matched', () => {
    for (const e of catalog) {
      const { shown, total } = linkedWork(e);
      expect(shown.length, e.id).toBe(Math.min(total, MAX_NEIGHBOURS));
      expect(new Set(ids(shown)).size, e.id).toBe(shown.length);
      expect(ids(shown), e.id).not.toContain(e.id);
      for (const l of shown) {
        const out = curatedRelated[e.id]?.find((c) => c.to === l.entry.id);
        const back = curatedRelated[l.entry.id]?.find((c) => c.to === e.id);
        const where = `${e.id} -> ${l.entry.id}`;
        expect(l.source, where).toBe(out ? 'chosen' : back ? 'chosen-there' : 'matched');
        if (out ?? back) expect(l.reason, where).toBe((out ?? back)?.thread);
        else {
          expect(l.reason, where).toMatch(/^Both (are in|list) /);
          expect([...l.entry.topics, ...l.entry.tags.map((t) => t.toLowerCase())].some((t) => [...e.topics, ...e.tags.map((x) => x.toLowerCase())].includes(t)), where).toBe(true);
        }
      }
    }
  });

  it('leads from Switchyard to the essay about it', () => {
    const [first, ...rest] = linkedWork(entry('projects:switchyard')).shown;
    expect(first).toMatchObject({ entry: { id: 'writing:four-queues-one-gpu' }, reason: 'Why the estimated_ttft policy lost on a shared GPU', source: 'chosen' });
    expect(rest.map((l) => [l.entry.id, l.reason])).toEqual([
      ['projects:distributed-rate-limiter', 'Both are in Distributed systems. Both list Go'],
      ['work:eu-dsa-pipeline', 'Both are in Distributed systems'],
    ]);
  });

  it('is empty for an entry nothing is linked to', () => {
    expect(linkedWork(entry('projects:chill-pixel'))).toEqual({ shown: [], total: 0 });
    expect(linkedWork(entry('projects:rust-blog-api'))).toEqual({ shown: [], total: 0 });
  });

  it('keeps to the limit and still reports the total', () => {
    const { shown, total } = linkedWork(entry('projects:agentops-rag'), 2);
    expect(shown).toHaveLength(2);
    expect(total).toBe(6);
  });
});

it('names lists in running text', () => {
  expect(listNames([])).toBe('');
  expect(listNames(['A'])).toBe('A');
  expect(listNames(['A', 'B'])).toBe('A and B');
  expect(listNames(['A', 'B', 'C', 'D'])).toBe('A, B and 2 more');
});
