import type { EntryKind } from '@/catalog/catalog';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const DISCOVERY_STRINGS = {
  /** Lower-case counts per content type, for running text: "2 case studies". */
  kindCount: {
    work: (n: number) => plural(n, 'case study', 'case studies'),
    projects: (n: number) => plural(n, 'project', 'projects'),
    writing: (n: number) => plural(n, 'essay', 'essays'),
  } as Record<EntryKind, (n: number) => string>,
  continue: {
    title: 'Continue exploring',
    linksLabel: 'Related work',
    topicsLabel: 'Explore everywhere',
    explore: 'Explore ',
    everywhere: ' everywhere',
  },
  backToTopic: (label: string) => `Back to ${label}`,
  topics: {
    eyebrow: 'Topics',
    title: 'Browse by topic',
    pageTitle: 'Topics',
    metaDescription: 'Case studies, projects and essays gathered by topic: agentic AI, distributed systems, retrieval and more.',
    lede: 'Case studies, projects and essays gathered by what they are about. Each topic collects the work across every section of the site.',
    listLabel: 'Topics',
    count: (n: number) => `${n} topics`,
    countsLabel: 'In this topic',
  },
  topic: {
    eyebrow: 'Topic',
    all: 'All topics',
    typeLabel: 'Show',
    typeAll: 'Everything',
    total: (n: number) => plural(n, 'entry', 'entries'),
    showing: (n: number, total: number) => `${n} of ${plural(total, 'entry', 'entries')}`,
    groups: { work: 'Case studies', projects: 'Projects', writing: 'Essays' } as Record<EntryKind, string>,
    contributions: 'Open source contributions',
    emptyType: (kind: string) => `This topic has no ${kind} yet.`,
    showEverything: 'Show everything in this topic',
    empty: 'Nothing is filed under this topic yet.',
  },
  unknownTopic: {
    pageTitle: 'Topic not found',
    code: 'Topics',
    title: 'No such topic',
    body: (slug: string) => `There is no topic called “${slug}”. These are the topics the site gathers work under:`,
  },
  browseTopics: 'Browse by topic',
} as const;
