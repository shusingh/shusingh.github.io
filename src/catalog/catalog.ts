import headingIndex from 'virtual:content-headings';
import bodyIndex from 'virtual:content-text';

import { projectEntries, tagLabel, workEntries, writingEntries } from '@/content/load';
import type { ProjectKind, ProjectStatus, WorkStat } from '@/content/types';
import { curatedRelated, entryAliases, topics } from '@/data/discovery';
import type { CuratedLink, EntryId, Topic } from '@/data/types';

import type { Heading } from './extract';

/*
 * The content catalogue: one record per published case study, project and essay, with a stable identity
 * ("work:maverick-iq", "projects:roundhouse", "writing:four-queues-one-gpu"). Derived from the MDX frontmatter,
 * the build-time heading and text index, and the reviewable datasets in src/data. Search, filters, related
 * links, topics, saved items and the timeline all read it. Visitor state never lives here.
 */

export type EntryKind = 'work' | 'projects' | 'writing';
export type { EntryId, Heading };

export interface CatalogEntry {
  id: EntryId;
  kind: EntryKind;
  slug: string;
  /** The page's path on this site. */
  route: string;
  title: string;
  /** Frontmatter description (case studies, projects) or excerpt (essays). */
  summary: string;
  /**
   * The entry's date at source precision: "YYYY-MM-DD" for case studies and essays (the frontmatter date),
   * "YYYY" for projects, whose frontmatter only carries a year.
   */
  date: string;
  year: number;
  /** Original frontmatter tags (essays, projects) or tech (case studies), unchanged. */
  tags: string[];
  /** Canonical topic slugs from src/data/discovery.ts. */
  topics: string[];
  /** Extra search terms that the source supports (src/data/discovery.ts). */
  aliases: string[];
  headings: Heading[];
  readTime?: string;
  eyebrow?: string;
  stat?: WorkStat;
  project?: { kind: ProjectKind; status?: ProjectStatus; upstream?: string; repo?: string; liveUrl?: string; prUrl?: string };
}

export const KIND_LABEL: Record<EntryKind, { one: string; many: string }> = {
  work: { one: 'Case study', many: 'Case studies' },
  projects: { one: 'Project', many: 'Projects' },
  writing: { one: 'Essay', many: 'Essays' },
};

export const entryId = (kind: EntryKind, slug: string) => `${kind}:${slug}` as EntryId;

export function kindOf(id: string): EntryKind | null {
  const kind = id.slice(0, id.indexOf(':'));
  return kind === 'work' || kind === 'projects' || kind === 'writing' ? kind : null;
}

const lower = (values: string[]) => values.map((v) => v.toLowerCase());
/** "Agentic AI" reads "agentic AI" mid-sentence; a leading acronym ("AI infrastructure") is kept. */
const inSentence = (label: string) => (/^[A-Z][a-z]/.test(label) ? label[0].toLowerCase() + label.slice(1) : label);

/** Topic slugs an entry belongs to: an exact tag match, or an explicit include, and never an exclude. */
function topicsOf(id: EntryId, tags: string[]): string[] {
  const own = new Set(lower(tags));
  return topics
    .filter((t) => !t.exclude.includes(id) && (t.include.includes(id) || lower(t.tags).some((tag) => own.has(tag))))
    .map((t) => t.slug);
}

function make(
  kind: EntryKind,
  slug: string,
  fields: Omit<CatalogEntry, 'id' | 'kind' | 'slug' | 'route' | 'topics' | 'aliases' | 'headings'>,
): CatalogEntry {
  const id = entryId(kind, slug);
  return {
    id,
    kind,
    slug,
    route: `/${kind}/${slug}`,
    topics: topicsOf(id, fields.tags),
    aliases: entryAliases[id] ?? [],
    headings: headingIndex[id] ?? [],
    ...fields,
  };
}

export const catalog: CatalogEntry[] = [
  ...workEntries.map(({ frontmatter: f }) =>
    make('work', f.slug, {
      title: f.title,
      summary: f.description,
      date: f.date,
      year: Number(f.date.slice(0, 4)),
      tags: f.tech,
      eyebrow: f.eyebrow,
      stat: f.stat,
    }),
  ),
  ...projectEntries.map(({ frontmatter: f }) =>
    make('projects', f.slug, {
      title: f.title,
      summary: f.description,
      date: String(f.year),
      year: f.year,
      tags: f.tags,
      stat: f.stat,
      project: { kind: f.kind, status: f.status, upstream: f.upstream, repo: f.repo, liveUrl: f.liveUrl, prUrl: f.prUrl },
    }),
  ),
  ...writingEntries.map(({ frontmatter: f }) =>
    make('writing', f.slug, {
      title: f.title,
      summary: f.excerpt,
      date: f.date,
      year: Number(f.date.slice(0, 4)),
      tags: f.tags,
      readTime: f.readTime,
    }),
  ),
];

const byId = new Map(catalog.map((e) => [e.id, e]));

export const getEntry = (id: string): CatalogEntry | undefined => byId.get(id as EntryId);

/** Plain body text of an entry, for search. Never stored in visitor state. */
export const bodyText = (id: EntryId): string => bodyIndex[id] ?? '';

/* ---------- Topics ---------- */

export const topicList: Topic[] = topics;
export const getTopic = (slug: string): Topic | undefined => topics.find((t) => t.slug === slug);
export const topicMembers = (slug: string): CatalogEntry[] => catalog.filter((e) => e.topics.includes(slug));

/* ---------- Related work ---------- */

export interface RelatedLink {
  entry: CatalogEntry;
  /** The genuine common thread, shown to readers. */
  thread: string;
  curated: boolean;
}

/**
 * Up to `max` links to continue from an entry: the editorial choices first, then the strongest automatic
 * matches by shared topic or technology, spread across content types. Weak matches are left out.
 * `avoid` holds entries already linked nearby (the previous and next links), which are skipped.
 */
export function relatedFor(id: EntryId, { max = 3, avoid = [] as string[] } = {}): RelatedLink[] {
  const self = byId.get(id);
  if (!self) return [];
  const picked: RelatedLink[] = [];
  const taken = new Set<string>([id, ...avoid]);
  for (const link of curatedRelated[id] ?? ([] as CuratedLink[])) {
    const entry = byId.get(link.to);
    if (!entry || taken.has(entry.id)) continue;
    picked[picked.length] = { entry, thread: link.thread, curated: true };
    taken.add(entry.id);
    if (picked.length >= max) return picked;
  }
  const ownTags = new Set(lower(self.tags));
  const scored = catalog
    .filter((e) => !taken.has(e.id))
    .map((e) => {
      const sharedTopics = e.topics.filter((t) => self.topics.includes(t));
      const sharedTags = e.tags.filter((t) => ownTags.has(t.toLowerCase()));
      return { e, sharedTopics, sharedTags, score: sharedTopics.length * 3 + sharedTags.length * 2 };
    })
    // A strong match shares a topic and something more, or at least two specific technologies.
    .filter((s) => s.score >= 5)
    .sort((a, b) => b.score - a.score || b.e.date.localeCompare(a.e.date) || a.e.id.localeCompare(b.e.id));
  while (picked.length < max && scored.length) {
    const kinds = new Set(picked.map((p) => p.entry.kind));
    const at = Math.max(0, scored.findIndex((s) => !kinds.has(s.e.kind)));
    const [best] = scored.splice(at, 1);
    const topic = best.sharedTopics.length ? getTopic(best.sharedTopics[0]) : undefined;
    const shared = best.sharedTags.slice(0, 2).map(tagLabel).join(' and ');
    // Case studies list technologies (`tech`); essays and projects list subjects, which an entry is about, not uses.
    const thread = topic ? `Also about ${inSentence(topic.label)}` : self.kind === 'work' && best.e.kind === 'work' ? `Also uses ${shared}` : `Also about ${shared}`;
    picked[picked.length] = { entry: best.e, thread, curated: false };
  }
  return picked;
}
