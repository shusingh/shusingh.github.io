import { topicMembers, type CatalogEntry, type EntryKind } from '@/catalog/catalog';

import { DISCOVERY_STRINGS } from './constants';

/** The content types in the order a collection shows them. */
export const KINDS: EntryKind[] = ['work', 'projects', 'writing'];

/** The `type` filter of a topic collection; anything but a content type is ignored. */
export const parseTopicType = (value: string | null): EntryKind | '' => (KINDS.find((k) => k === value) ?? '');

/** A topic's members split by content type, each group in catalogue order (newest first for case studies and essays). */
export function groupByKind(members: CatalogEntry[]): Record<EntryKind, CatalogEntry[]> {
  return {
    work: members.filter((e) => e.kind === 'work'),
    projects: members.filter((e) => e.kind === 'projects'),
    writing: members.filter((e) => e.kind === 'writing'),
  };
}

/** "2 case studies · 4 projects · 3 essays", leaving out the types a topic has none of. */
export function kindCounts(slug: string): string {
  const groups = groupByKind(topicMembers(slug));
  return KINDS.filter((k) => groups[k].length > 0)
    .map((k) => DISCOVERY_STRINGS.kindCount[k](groups[k].length))
    .join(' · ');
}
