import { getEntry, getTopic, topicList, type CatalogEntry } from '@/catalog/catalog';
import type { Topic } from '@/data/types';

import { MAP_STRINGS } from './constants';
import { MAP_VIEW } from './mapView';

/*
 * What the map shows lives in the URL: /topics?view=map&topic=distributed-systems&entry=projects:switchyard.
 * Ids are checked against the catalogue, so an old or mistyped link still opens a map and says what was missing.
 */

const S = MAP_STRINGS.notice;
const START_TOPIC = 'distributed-systems';
const MAX_SHOWN = 60;

export interface MapState {
  /** The topic the map starts from; null only for a selected entry that has none. */
  topic: Topic | null;
  entry: CatalogEntry | null;
  /** What the URL asked for that the site does not have. */
  notice: string;
}

const clip = (value: string) => (value.length > MAX_SHOWN ? `${value.slice(0, MAX_SHOWN)}…` : value);
const startTopic = (): Topic => getTopic(START_TOPIC) ?? topicList[0];

/** The topic an entry is shown under: the preferred one if it is a member, else its first, else none. */
function homeTopic(entry: CatalogEntry, preferred?: string): Topic | null {
  const slug = preferred && entry.topics.includes(preferred) ? preferred : entry.topics[0];
  return (slug && getTopic(slug)) || null;
}

export function parseMapState(params: URLSearchParams): MapState {
  const topicParam = params.get('topic') ?? '';
  const entryParam = params.get('entry') ?? '';
  const asked = getTopic(topicParam);
  const entry = getEntry(entryParam) ?? null;
  const topic = entry ? homeTopic(entry, topicParam) : (asked ?? startTopic());

  const problems: string[] = [];
  if (topicParam && !asked) problems.push(S.unknownTopic(clip(topicParam)));
  if (entryParam && !entry) problems.push(S.unknownEntry(clip(entryParam)));
  if (asked && entry && topic !== asked) problems.push(S.notInTopic(entry.title, asked.label));
  const replaced = topicParam && topic !== asked && topic;
  return { topic, entry, notice: problems.join(' ') + (problems.length && replaced ? S.showing(replaced.label) : '') };
}

const href = (topic: string | undefined, entry?: string) =>
  `/topics?view=${MAP_VIEW}${topic ? `&topic=${topic}` : ''}${entry ? `&entry=${entry}` : ''}`;

export const topicHref = (topic: Topic): string => href(topic.slug);

/** The map with an entry selected, staying in the current topic when the entry belongs to it. */
export const entryHref = (entry: CatalogEntry, current: Topic | null): string => href(homeTopic(entry, current?.slug)?.slug, entry.id);
