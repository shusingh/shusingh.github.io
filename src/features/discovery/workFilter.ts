import { bodyText } from '@/catalog/bodyText';
import { catalog, topicList, type CatalogEntry } from '@/catalog/catalog';
import type { Topic } from '@/data/types';
import { matches, terms } from '@/lib/search';

/*
 * Search, filters and order for the case study index. Pure functions over the catalogue, so the page and the
 * tests share one definition of what each URL shows.
 */

export type WorkSort = 'newest' | 'oldest' | 'relevance';

export interface WorkQuery {
  q: string;
  /** A topic slug that has case studies, or "". */
  domain: string;
  /** One of the case studies' technologies, in its original spelling, or "". */
  tech: string;
  sort: WorkSort;
}

export const workCatalog: CatalogEntry[] = catalog.filter((e) => e.kind === 'work');

/** The topics that hold at least one case study, in the topic list's order. */
export const workDomains: Topic[] = topicList.filter((t) => workCatalog.some((e) => e.topics.includes(t.slug)));

/** Every technology the case studies list, once each, alphabetically. */
export const workTech: string[] = Array.from(new Set(workCatalog.flatMap((e) => e.tags))).sort((a, b) => a.localeCompare(b));

/**
 * The validated state behind a /work URL. Unknown domains, technologies and orders are ignored; a technology
 * matches whatever its case ("?tech=python" is Python). Relevance needs a query, so without one it reads as newest.
 */
export function parseWorkParams(params: URLSearchParams, q: string): WorkQuery {
  const domainParam = params.get('domain') ?? '';
  const techParam = (params.get('tech') ?? '').trim().toLowerCase();
  const sortParam = params.get('sort');
  const domain = workDomains.some((t) => t.slug === domainParam) ? domainParam : '';
  const tech = workTech.find((t) => t.toLowerCase() === techParam) ?? '';
  const hasQuery = terms(q).length > 0;
  const sort: WorkSort = sortParam === 'oldest' ? 'oldest' : sortParam === 'relevance' && hasQuery ? 'relevance' : 'newest';
  return { q, domain, tech, sort };
}

interface Fields {
  title: string;
  meta: string;
  summary: string;
  headings: string;
  body: string;
}

const fieldsOf = (e: CatalogEntry): Fields => ({
  title: e.title.toLowerCase(),
  meta: [e.eyebrow ?? '', ...e.tags, ...e.aliases].join(' ').toLowerCase(),
  summary: e.summary.toLowerCase(),
  headings: e.headings.map((h) => h.text).join(' ').toLowerCase(),
  body: bodyText(e.id).toLowerCase(),
});

// Built on first use, so the index page does no work for it until someone searches.
let fieldCache: Map<string, Fields> | null = null;
function fields(e: CatalogEntry): Fields {
  fieldCache ??= new Map(workCatalog.map((w) => [w.id, fieldsOf(w)]));
  return fieldCache.get(e.id) ?? fieldsOf(e);
}

/** Text a query is matched against: title, summary, technologies, eyebrow, aliases, headings and the full body. */
export const searchableText = (e: CatalogEntry) => {
  const f = fields(e);
  return `${f.title} ${f.meta} ${f.summary} ${f.headings} ${f.body}`;
};

/** True when every word of the query is found only in the body, so a passage from it explains the match. */
export function matchesOnlyInBody(e: CatalogEntry, words: string[]): boolean {
  const f = fields(e);
  return !matches(`${f.title} ${f.meta} ${f.summary} ${f.headings}`, words);
}

/**
 * How well an entry answers a query: a hit in the title counts most, then technologies and eyebrow, the summary,
 * the headings, and the body last. The whole phrase found in one field adds a bonus. Deterministic.
 */
export function relevance(e: CatalogEntry, q: string): number {
  const words = terms(q);
  if (!words.length) return 0;
  const f = fields(e);
  const weights: [keyof Fields, number][] = [
    ['title', 10],
    ['meta', 6],
    ['summary', 4],
    ['headings', 3],
    ['body', 1],
  ];
  let score = 0;
  for (const w of words) for (const [field, weight] of weights) if (f[field].includes(w)) score += weight;
  const phrase = words.join(' ');
  if (words.length > 1) for (const [field, weight] of weights) if (f[field].includes(phrase)) score += weight * 2;
  return score;
}

const byNewest = (a: CatalogEntry, b: CatalogEntry) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id);

/** The case studies a query shows, in order. Every constraint has to hold (search AND domain AND technology). */
export function filterWork(query: WorkQuery, entries: CatalogEntry[] = workCatalog): CatalogEntry[] {
  const words = terms(query.q);
  const shown = entries.filter(
    (e) =>
      (!words.length || matches(searchableText(e), words)) &&
      (!query.domain || e.topics.includes(query.domain)) &&
      (!query.tech || e.tags.includes(query.tech)),
  );
  if (query.sort === 'oldest') return shown.sort((a, b) => byNewest(b, a));
  if (query.sort === 'relevance' && words.length) {
    const scores = new Map(shown.map((e) => [e.id, relevance(e, query.q)]));
    return shown.sort((a, b) => (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0) || byNewest(a, b));
  }
  return shown.sort(byNewest);
}

/** True for the unfiltered default view, the only one in which the newest case study is set as the lead. */
export const isDefaultView = (query: WorkQuery) => !terms(query.q).length && !query.domain && !query.tech && query.sort === 'newest';
