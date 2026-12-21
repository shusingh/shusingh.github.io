import { entryId, getEntry, getTopic, kindOf, type EntryId, type EntryKind } from '@/catalog/catalog';

/** The catalogue id of the published entry a site path points at ("/work/maverick-iq" is "work:maverick-iq"), or null. */
export function entryIdFromPath(path: string): EntryId | null {
  const match = /^\/(work|projects|writing)\/([a-z0-9-]+)\/?$/.exec(path.split(/[?#]/)[0]);
  if (!match) return null;
  const id = entryId(match[1] as EntryKind, match[2]);
  return getEntry(id) ? id : null;
}

/** Which list a path is: an index page ("work"), or a topic collection ("topic"), with its topic slug. */
export type ListKind = EntryKind | 'topic';

const LIST_PATH = /^\/(work|projects|writing)\/?(\?[^#\s\\]*)?$/;
const TOPIC_PATH = /^\/topics\/([a-z0-9-]+)\/?(\?[^#\s\\]*)?$/;
// Room for the longest search (200 characters, each up to nine bytes once percent-encoded) plus the filters.
const MAX_PATH = 2400;

/**
 * Accepts only an internal list address on this site: /work, /projects or /writing, or a known topic
 * collection, each with an optional query string. Anything else (another origin, a protocol-relative
 * address, a fragment, a backslash, an unknown topic) is refused, so a stored value can never send
 * the reader somewhere unexpected.
 */
export function parseListPath(path: unknown): { kind: ListKind; topic?: string } | null {
  if (typeof path !== 'string' || path.length > MAX_PATH) return null;
  const list = LIST_PATH.exec(path);
  if (list) return { kind: list[1] as EntryKind };
  const topic = TOPIC_PATH.exec(path);
  if (topic && getTopic(topic[1])) return { kind: 'topic', topic: topic[1] };
  return null;
}

/** True when an entry id belongs to the list: its own section's index, or a topic it is a member of. */
export function listHolds(list: { kind: ListKind; topic?: string }, id: EntryId): boolean {
  if (list.kind === 'topic') return Boolean(list.topic && getEntry(id)?.topics.includes(list.topic));
  return kindOf(id) === list.kind;
}
