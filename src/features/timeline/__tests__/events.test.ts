import { describe, expect, it } from 'vitest';

import { catalog, getEntry } from '@/catalog/catalog';
import { milestones } from '@/data/timeline';

import {
  formatTimelineDate,
  groupByYear,
  parseTimelineFilter,
  TIMELINE_FILTERS,
  timelineEvents,
  type TimelineEvent,
} from '../events';

const events = timelineEvents();
const byKey = new Map(events.map((e) => [e.key, e]));
const precision = (date: string) => (date.length === 4 ? 'year' : date.length === 7 ? 'month' : 'day');

describe('timeline events', () => {
  it('has one event per milestone and per published entry, with unique keys', () => {
    expect(events).toHaveLength(milestones.length + catalog.length);
    expect(new Set(events.map((e) => e.key)).size).toBe(events.length);
  });

  it('dates essays by their published day', () => {
    for (const entry of catalog.filter((e) => e.kind === 'writing')) {
      const event = byKey.get(entry.id)!;
      expect(event).toMatchObject({ filter: 'essays', kind: 'published', date: entry.date, href: entry.route });
      expect(event.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('shows case studies by the month of their article only, never as a period', () => {
    for (const entry of catalog.filter((e) => e.kind === 'work')) {
      const event = byKey.get(entry.id)!;
      expect(event).toMatchObject({ filter: 'case-studies', kind: 'case-study', date: entry.date.slice(0, 7), href: entry.route });
      expect(event.end).toBeUndefined();
    }
    expect(byKey.get('work:disco-ta')!.date).toBe('2025-03');
  });

  it('dates projects and contributions by year only, with no month anywhere', () => {
    for (const entry of catalog.filter((e) => e.kind === 'projects')) {
      const event = byKey.get(entry.id)!;
      const contribution = entry.project?.kind === 'contribution';
      expect(event).toMatchObject({
        filter: contribution ? 'open-source' : 'projects',
        kind: contribution ? 'contributed' : 'built',
        date: String(entry.year),
      });
      expect(formatTimelineDate(event.date)).toBe(String(entry.year));
    }
  });

  it('links each contribution to its page and its public pull request', () => {
    const contributions = events.filter((e) => e.filter === 'open-source');
    expect(contributions).toHaveLength(5);
    for (const event of contributions) {
      expect(event.href).toMatch(/^\/projects\//);
      expect(event.pullRequest).toBe(getEntry(event.key)!.project!.prUrl);
      expect(event.pullRequest).toMatch(/^https:\/\/github\.com\/[^/]+\/[^/]+\/pull\/\d+$/);
    }
  });

  it('links roles and education to their résumé section, with their periods', () => {
    expect(byKey.get('role:amazon-sde-ii')).toMatchObject({ filter: 'roles', kind: 'role', date: '2025-10', end: 'present', href: '/resume#experience', resume: true });
    expect(byKey.get('role:amazon-sde-i')).toMatchObject({ date: '2022-08', end: '2025-10', year: 2022 });
    expect(byKey.get('education:iu-ms-data-science')).toMatchObject({ kind: 'education', href: '/resume#education', year: 2021 });
  });

  it('keeps follow-up writing connected to its curated subject, and infers nothing else', () => {
    expect(byKey.get('writing:four-queues-one-gpu')!.related).toEqual({ title: 'Switchyard', route: '/projects/switchyard' });
    // Its only curated link is to another essay.
    expect(byKey.get('writing:typescript-at-the-api-boundary')!.related).toBeUndefined();
    for (const event of events.filter((e) => e.filter !== 'essays')) expect(event.related).toBeUndefined();
  });

  it('deduplicates an entry that a milestone also links to', () => {
    const entry = catalog.find((e) => e.id === 'projects:switchyard')!;
    const merged = timelineEvents({
      milestones: [{ id: 'milestone:x', date: '2026-01', dateKind: 'milestone', category: 'milestone', title: 'Switchyard shipped', link: { entry: entry.id }, source: 'test' }],
      entries: [entry, entry],
    });
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({
      key: 'projects:switchyard',
      filter: 'projects',
      kind: 'milestone',
      date: '2026-01',
      title: 'Switchyard shipped',
      href: '/projects/switchyard',
    });
  });

  it('gives the same order whatever order its sources arrive in', () => {
    const reversed = timelineEvents({ milestones: [...milestones].reverse(), entries: [...catalog].reverse() });
    expect(reversed.map((e) => e.key)).toEqual(events.map((e) => e.key));
  });

  it('orders years newest first, dated events newest first, then year-only events alphabetically', () => {
    const years = groupByYear(events);
    expect(years.map((y) => y.year)).toEqual([...new Set(events.map((e) => e.year))].sort((a, b) => b - a));
    for (const { year, events: inYear } of years) {
      for (const e of inYear) expect(e.year).toBe(year);
      const firstYearOnly = inYear.findIndex((e) => precision(e.date) === 'year');
      const dated = firstYearOnly === -1 ? inYear : inYear.slice(0, firstYearOnly);
      const yearOnly = firstYearOnly === -1 ? [] : inYear.slice(firstYearOnly);
      expect(yearOnly.every((e) => precision(e.date) === 'year')).toBe(true);
      expect(dated.map((e) => e.date)).toEqual(dated.map((e) => e.date).sort().reverse());
      const titles = yearOnly.map((e) => e.title);
      expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })));
    }
  });

  it('filters by category, and All shows everything', () => {
    const count = (list: { events: TimelineEvent[] }[]) => list.reduce((n, y) => n + y.events.length, 0);
    expect(count(groupByYear(events, ''))).toBe(events.length);
    let total = 0;
    for (const filter of TIMELINE_FILTERS) {
      const shown = groupByYear(events, filter);
      expect(shown.length, filter).toBeGreaterThan(0);
      for (const y of shown) for (const e of y.events) expect(e.filter).toBe(filter);
      total += count(shown);
    }
    expect(total).toBe(events.length);
    expect(count(groupByYear(events, 'roles'))).toBe(milestones.length);
  });
});

describe('timeline filter in the URL', () => {
  it('accepts the known filters and falls back to All for anything else', () => {
    for (const filter of TIMELINE_FILTERS) expect(parseTimelineFilter(filter)).toBe(filter);
    for (const bad of [null, '', 'ESSAYS', 'essay', '__proto__', 'essays ', '<script>']) expect(parseTimelineFilter(bad)).toBe('');
  });
});

describe('timeline dates', () => {
  it('formats a date at exactly its own precision', () => {
    expect(formatTimelineDate('2026-05-18')).toBe('18 May 2026');
    expect(formatTimelineDate('2026-05-01')).toBe('1 May 2026');
    expect(formatTimelineDate('2025-10')).toBe('Oct 2025');
    expect(formatTimelineDate('2026')).toBe('2026');
  });
});
