import { catalog, getEntry, getTopic, relatedFor, topicMembers, type CatalogEntry, type EntryId, type EntryKind } from '@/catalog/catalog';
import { tagLabel } from '@/content/load';
import { curatedRelated } from '@/data/discovery';
import type { Topic } from '@/data/types';

import { MAP_STRINGS } from './constants';

/*
 * The small part of the catalogue the map draws: the members of one topic, and what one of them links to. Every edge
 * comes from src/data/discovery.ts or the entry's own tags, and carries the reason it exists. The same catalogue
 * always gives the same neighbourhood in the same order.
 */

const S = MAP_STRINGS.edge;

/** The most entries either column shows. */
export const MAX_NEIGHBOURS = 6;
/** An entry with fewer hand-picked links than this is filled up to it with automatic matches, as on its own page. */
const FILL_TO = 3;
const KINDS: EntryKind[] = ['work', 'projects', 'writing'];

export interface Member {
  entry: CatalogEntry;
  /** Why the entry is in the topic. */
  reason: string;
}

export type LinkSource = 'chosen' | 'chosen-there' | 'matched';

export interface Linked {
  entry: CatalogEntry;
  /** What the two have in common. */
  reason: string;
  source: LinkSource;
  /** The source, in words. */
  sourceLabel: string;
}

/** "A", "A and B", "A, B and 2 more". */
export function listNames(names: string[], max = 2): string {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  if (rest > 0) return `${shown.join(', ')} and ${S.more(rest)}`;
  return shown.length > 1 ? `${shown.slice(0, -1).join(', ')} and ${shown[shown.length - 1]}` : (shown[0] ?? '');
}

/** An essay's "step-functions" reads as words; a name such as "Multi-agent Systems" is kept as written. */
const readable = (tag: string) => (tag === tag.toLowerCase() ? tagLabel(tag) : tag);

export function memberReason(entry: CatalogEntry, topic: Topic): string {
  const placing = new Set(topic.tags.map((t) => t.toLowerCase()));
  const tags = entry.tags.filter((t) => placing.has(t.toLowerCase())).map(readable);
  if (!tags.length) return S.placed;
  return entry.kind === 'work' ? S.stack(listNames(tags)) : S.tagged(listNames(tags));
}

const newestFirst = (a: CatalogEntry, b: CatalogEntry) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id);
const leadsOn = (e: CatalogEntry) => (curatedRelated[e.id]?.length ? 1 : 0);

/**
 * Up to `max` members of a topic, taken in turn from case studies, projects and essays so each type is represented.
 * Entries with hand-picked links of their own come first, then the newest. A selected member is always among them,
 * in place of the last one taken of its type. Listed in the order of the topic's own page.
 */
export function visibleMembers(topic: Topic, selected?: EntryId, max = MAX_NEIGHBOURS): { shown: Member[]; total: number } {
  const members = topicMembers(topic.slug);
  const queues = KINDS.map((k) => members.filter((e) => e.kind === k).sort((a, b) => leadsOn(b) - leadsOn(a) || newestFirst(a, b)));
  const picked: CatalogEntry[] = [];
  for (let round = 0; picked.length < Math.min(max, members.length); round++) {
    for (const queue of queues) if (queue[round] && picked.length < max) picked.push(queue[round]);
  }
  const own = members.find((e) => e.id === selected);
  if (own && !picked.includes(own)) picked[Math.max(0, picked.map((e) => e.kind).lastIndexOf(own.kind))] = own;
  return {
    shown: members.filter((e) => picked.includes(e)).map((entry) => ({ entry, reason: memberReason(entry, topic) })),
    total: members.length,
  };
}

function matchReason(a: CatalogEntry, b: CatalogEntry): string {
  const topics = a.topics.filter((t) => b.topics.includes(t)).flatMap((t) => getTopic(t)?.label ?? []);
  const own = new Set(b.tags.map((t) => t.toLowerCase()));
  // A tag that only repeats a shared topic's name says nothing more.
  const named = new Set(topics.map((t) => t.toLowerCase()));
  const tags = a.tags.filter((t) => own.has(t.toLowerCase()) && !named.has(tagLabel(t).toLowerCase())).map(readable);
  return [topics.length ? S.sharedTopics(listNames(topics)) : '', tags.length ? S.sharedTags(listNames(tags)) : '']
    .filter(Boolean)
    .reduce((x, y) => S.join(x, y));
}

/**
 * What an entry links to: the links chosen for its own page, then entries whose pages were given a link to it, then,
 * for an entry with few of either, the automatic matches its page also offers.
 */
export function linkedWork(entry: CatalogEntry, max = MAX_NEIGHBOURS): { shown: Linked[]; total: number } {
  const chosen = (curatedRelated[entry.id] ?? []).flatMap((link): Linked[] => {
    const other = getEntry(link.to);
    return other ? [{ entry: other, reason: link.thread, source: 'chosen', sourceLabel: S.chosen }] : [];
  });
  const taken = new Set(chosen.map((l) => l.entry.id));
  const incoming = catalog.flatMap((other): Linked[] => {
    const link = taken.has(other.id) ? undefined : curatedRelated[other.id]?.find((l) => l.to === entry.id);
    return link ? [{ entry: other, reason: link.thread, source: 'chosen-there', sourceLabel: S.chosenThere(other.kind) }] : [];
  });
  const all = [...chosen, ...incoming];
  if (all.length < FILL_TO) {
    const matches = relatedFor(entry.id, { max: FILL_TO - incoming.length, avoid: incoming.map((l) => l.entry.id) });
    for (const m of matches) {
      if (m.curated) continue;
      all.push({ entry: m.entry, reason: matchReason(entry, m.entry), source: 'matched', sourceLabel: S.matched });
    }
  }
  return { shown: all.slice(0, max), total: all.length };
}
