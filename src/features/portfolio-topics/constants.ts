import type { EntryKind } from '@/catalog/catalog';

const NOUN: Record<EntryKind, string> = { work: 'case study', projects: 'project', writing: 'essay' };

export const MAP_STRINGS = {
  label: 'A map of related work',
  topicsLabel: 'Topics',
  noTopic: 'No topic',
  linkedTo: (title: string) => `Linked to ${title}`,
  noSelection: 'Choose a piece to see what it links to.',
  noLinks: 'Nothing else is linked to this one yet.',
  read: (kind: EntryKind) => `Read the ${NOUN[kind]}`,
  shown: (shown: number, total: number) => (shown === total ? `All ${total} shown.` : `${shown} of ${total} shown.`),
  shownLinks: (shown: number, total: number) => `${shown} of ${total} links shown.`,
  openTopic: (label: string) => `See everything in ${label}`,
  sources:
    'A piece joins a topic through its own tags or stack, or is placed there by hand. Links between pieces are chosen by hand; where there are few, the closest matches by shared topics and tags fill in, and are marked as matched.',
  status: {
    topic: (label: string, shown: number, total: number) => `${label}: ${shown} of ${total} shown`,
    entry: (title: string, links: number) => `${title}: ${links} linked ${links === 1 ? 'piece' : 'pieces'}`,
  },
  edge: {
    tagged: (tags: string) => `Tagged ${tags}`,
    stack: (tags: string) => `Its stack lists ${tags}`,
    placed: 'Placed here by hand',
    noTopic: 'Not filed under a topic',
    chosen: 'Chosen by hand',
    chosenThere: (kind: EntryKind) => `Chosen by hand, from that ${NOUN[kind]}’s page`,
    matched: 'Matched, not chosen by hand',
    sharedTopics: (names: string) => `Both are in ${names}`,
    sharedTags: (names: string) => `Both list ${names}`,
    join: (a: string, b: string) => `${a}. ${b}`,
    more: (n: number) => `${n} more`,
  },
  notice: {
    unknownTopic: (value: string) => `There is no topic called “${value}”.`,
    unknownEntry: (value: string) => `There is no published piece called “${value}”.`,
    notInTopic: (title: string, topic: string) => `${title} is not filed under ${topic}.`,
    showing: (label: string) => ` Showing ${label} instead.`,
  },
} as const;
