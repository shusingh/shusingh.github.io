import { catalog, getEntry, kindOf, type CatalogEntry } from '@/catalog/catalog';
import { curatedRelated } from '@/data/discovery';
import { milestones } from '@/data/timeline';
import type { TimelineMilestone } from '@/data/types';

import { TIMELINE_STRINGS as S } from './constants';

/*
 * The About page's timeline: the professional milestones from src/data/timeline.ts plus one event per catalogue
 * entry, each dated at the precision its source supports and no finer.
 *   - Essays: the published day.
 *   - Case studies: the month of the article's date only, labelled "Case study"; it is not a work period.
 *   - Projects and open-source contributions: the year only ("Built" or "Contributed").
 *   - Roles and education: their period, from start month to end month or "present".
 *
 * Order (documented, stable on every machine): years newest first, a period under its starting year. Within a
 * year, events with a month or day come first, newest first by their date as written (a period by its start;
 * a month-only date such as "2026-05" sorts after the days of that month; ties by identity). Year-only events
 * follow in alphabetical order of title, because nothing in the sources orders them inside the year.
 */

export const TIMELINE_FILTERS = ['roles', 'case-studies', 'projects', 'open-source', 'essays'] as const;
export type TimelineFilter = (typeof TIMELINE_FILTERS)[number];

export type TimelineKind = keyof typeof S.kinds;

export interface TimelineEvent {
  /** Identity for deduplication: the entry id, or the milestone id. */
  key: string;
  filter: TimelineFilter;
  kind: TimelineKind;
  /** Start, at source precision: "YYYY-MM-DD", "YYYY-MM" or "YYYY". */
  date: string;
  /** End of a period: "YYYY-MM" or "present". */
  end?: string;
  year: number;
  title: string;
  detail?: string;
  /** Where the event leads: a path on this site, or a public address. */
  href: string;
  /** The link goes to a section of the résumé. */
  resume?: boolean;
  /** The public pull request of an open-source contribution. */
  pullRequest?: string;
  /** The project or case study an essay is curated as connected to. */
  related?: { title: string; route: string };
}

export interface TimelineYear {
  year: number;
  events: TimelineEvent[];
}

const isPublicUrl = (href: string) => /^https:\/\//.test(href);
const precisionOf = (date: string) => (date.length === 4 ? 'year' : date.length === 7 ? 'month' : 'day');

/** Code-unit order: the same on every machine, whatever its locale. */
const byCodeUnit = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** What a milestone says about itself: its kind, dates, title and detail. */
function milestoneFields(m: TimelineMilestone) {
  return { kind: m.category, date: m.date, end: m.end, year: Number(m.date.slice(0, 4)), title: m.title, detail: m.detail };
}

/** A milestone that links to a résumé section or a public address, filed under roles and education. */
function milestoneEvent(m: TimelineMilestone, link: { resume: string } | { href: string }): TimelineEvent {
  const resume = 'resume' in link;
  return { key: m.id, filter: 'roles', href: resume ? `/resume#${link.resume}` : link.href, resume, ...milestoneFields(m) };
}

/** The first curated link from an essay to a case study or project. */
function subjectOf(entry: CatalogEntry): TimelineEvent['related'] {
  for (const link of curatedRelated[entry.id] ?? []) {
    const kind = kindOf(link.to);
    const target = getEntry(link.to);
    if (target && (kind === 'work' || kind === 'projects')) return { title: target.title, route: target.route };
  }
  return undefined;
}

function entryEvent(entry: CatalogEntry): TimelineEvent {
  const base = { key: entry.id, year: entry.year, title: entry.title, href: entry.route };
  if (entry.kind === 'writing') return { ...base, filter: 'essays', kind: 'published', date: entry.date, related: subjectOf(entry) };
  if (entry.kind === 'work') return { ...base, filter: 'case-studies', kind: 'case-study', date: entry.date.slice(0, 7) };
  const contribution = entry.project?.kind === 'contribution';
  return {
    ...base,
    filter: contribution ? 'open-source' : 'projects',
    kind: contribution ? 'contributed' : 'built',
    date: String(entry.year),
    pullRequest: contribution && entry.project?.prUrl && isPublicUrl(entry.project.prUrl) ? entry.project.prUrl : undefined,
  };
}

function compareWithinYear(a: TimelineEvent, b: TimelineEvent): number {
  const aYearOnly = precisionOf(a.date) === 'year';
  const bYearOnly = precisionOf(b.date) === 'year';
  if (aYearOnly !== bYearOnly) return aYearOnly ? 1 : -1;
  if (aYearOnly) return a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }) || byCodeUnit(a.key, b.key);
  return byCodeUnit(b.date, a.date) || byCodeUnit(a.key, b.key);
}

/**
 * Every event in timeline order, one per identity. A milestone that links to an entry takes that entry's place:
 * it keeps the entry's category and links and shows the milestone's own kind, dates and title.
 */
export function timelineEvents(sources: { milestones: TimelineMilestone[]; entries: CatalogEntry[] } = { milestones, entries: catalog }): TimelineEvent[] {
  const byKey = new Map<string, TimelineEvent>();
  for (const entry of sources.entries) if (!byKey.has(entry.id)) byKey.set(entry.id, entryEvent(entry));
  for (const m of sources.milestones) {
    const link = m.link;
    if (!('entry' in link)) byKey.set(m.id, milestoneEvent(m, link));
    else {
      const linked = byKey.get(link.entry);
      if (linked) byKey.set(link.entry, { ...linked, ...milestoneFields(m) });
    }
  }
  return [...byKey.values()].sort((a, b) => b.year - a.year || compareWithinYear(a, b));
}

let cached: TimelineEvent[] | undefined;
/** The events, derived on first use rather than when the app starts. */
export const allTimelineEvents = () => (cached ??= timelineEvents());

/** The filter named in the URL, or "" (All) for a missing or unknown value. */
export function parseTimelineFilter(value: string | null): TimelineFilter | '' {
  return (TIMELINE_FILTERS as readonly string[]).includes(value ?? '') ? (value as TimelineFilter) : '';
}

/** Events of one filter (or all), grouped by year. Expects events in timeline order. */
export function groupByYear(events: TimelineEvent[], filter: TimelineFilter | '' = ''): TimelineYear[] {
  const years: TimelineYear[] = [];
  for (const event of events) {
    if (filter && event.filter !== filter) continue;
    const last = years[years.length - 1];
    if (last && last.year === event.year) last.events.push(event);
    else years.push({ year: event.year, events: [event] });
  }
  return years;
}

/** "18 May 2026", "May 2026" or "2026": a date shown at exactly its own precision. */
export function formatTimelineDate(date: string): string {
  const [year, month, day] = date.split('-');
  if (!month) return year;
  const name = S.months[Number(month) - 1];
  return day ? `${Number(day)} ${name} ${year}` : `${name} ${year}`;
}
