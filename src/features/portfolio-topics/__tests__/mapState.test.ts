import { describe, expect, it } from 'vitest';

import { catalog, getEntry, getTopic, topicList, type CatalogEntry } from '@/catalog/catalog';
import type { Topic } from '@/data/types';

import { entryHref, parseMapState, topicHref } from '../mapState';
import { isMapView } from '../mapView';

const parse = (query: string) => {
  const { topic, entry, notice } = parseMapState(new URLSearchParams(query));
  return { topic: topic?.slug, entry: entry?.id, notice };
};
const queryOf = (href: string) => href.slice(href.indexOf('?'));

describe('the map in the URL', () => {
  it('leaves the directory as the default view', () => {
    expect(isMapView(new URLSearchParams('view=map'))).toBe(true);
    for (const q of ['', 'view=', 'view=MAP', 'view=graph', 'topic=agentic-ai']) expect(isMapView(new URLSearchParams(q)), q).toBe(false);
  });

  it('starts from distributed systems with nothing selected', () => {
    expect(parse('view=map')).toEqual({ topic: 'distributed-systems', entry: undefined, notice: '' });
    expect(parse('view=map&topic=&entry=')).toEqual({ topic: 'distributed-systems', entry: undefined, notice: '' });
  });

  it('round-trips every topic, and every entry in each of its topics', () => {
    for (const t of topicList) expect(parse(queryOf(topicHref(t)))).toEqual({ topic: t.slug, entry: undefined, notice: '' });
    for (const e of catalog) {
      for (const slug of e.topics.length ? e.topics : [undefined]) {
        const href = entryHref(e, slug ? (getTopic(slug) as Topic) : null);
        expect(parse(queryOf(href)), href).toEqual({ topic: slug, entry: e.id, notice: '' });
      }
    }
  });

  it('moves to a topic the entry belongs to when it is not in the current one', () => {
    const essay = getEntry('writing:hld-cross-team-review') as CatalogEntry;
    expect(entryHref(essay, getTopic('agentic-ai') as Topic)).toBe('/topics?view=map&topic=system-design&entry=writing:hld-cross-team-review');
    expect(entryHref(getEntry('projects:jotdown') as CatalogEntry, getTopic('agentic-ai') as Topic)).toBe('/topics?view=map&entry=projects:jotdown');
  });

  it('falls back and says so for ids that do not exist', () => {
    expect(parse('topic=nope')).toEqual({ topic: 'distributed-systems', entry: undefined, notice: 'There is no topic called “nope”. Showing Distributed systems instead.' });
    expect(parse('topic=agentic-ai&entry=projects:gone')).toEqual({ topic: 'agentic-ai', entry: undefined, notice: 'There is no published piece called “projects:gone”.' });
    expect(parse('topic=nope&entry=projects:switchyard')).toMatchObject({ topic: 'distributed-systems', entry: 'projects:switchyard' });
    for (const odd of ['__proto__', 'constructor', '<script>', '../work', '%E0%A4%A']) {
      expect(parse(`topic=${odd}&entry=${odd}`), odd).toMatchObject({ topic: 'distributed-systems', entry: undefined });
    }
  });

  it('corrects an entry filed elsewhere', () => {
    expect(parse('topic=agentic-ai&entry=projects:switchyard')).toEqual({
      topic: 'distributed-systems',
      entry: 'projects:switchyard',
      notice: 'Switchyard is not filed under Agentic AI. Showing Distributed systems instead.',
    });
    expect(parse('topic=agentic-ai&entry=projects:chill-pixel')).toMatchObject({ topic: undefined, entry: 'projects:chill-pixel' });
  });

  it('cuts a long unknown value short', () => {
    expect(parse(`topic=${'x'.repeat(5000)}`).notice.length).toBeLessThan(160);
  });
});
