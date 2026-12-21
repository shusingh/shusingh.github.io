import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import matter from 'gray-matter';
import { describe, expect, it } from 'vitest';

import { catalog, entryId, getEntry, relatedFor, type EntryKind } from '@/catalog/catalog';
import { getAdjacent, getProjectBySlug, getWorkBySlug, getWritingBySlug, projectEntries, workEntries, writingEntries } from '@/content/load';
import { curatedRelated } from '@/data/discovery';

import { entryIdFromPath } from '../paths';

/** Published ids read straight from the MDX on disk, independently of the catalogue. */
const published = new Set(
  (['work', 'projects', 'writing'] as const).flatMap((kind) =>
    readdirSync(path.resolve('content', kind))
      .filter((f) => f.endsWith('.mdx'))
      .map((f) => matter(readFileSync(path.resolve('content', kind, f), 'utf8')).data)
      .filter((data) => !data.draft)
      .map((data) => `${kind}:${data.slug}`),
  ),
);

const lists = { work: workEntries, projects: projectEntries, writing: writingEntries };
const pages: Record<EntryKind, (slug: string) => unknown> = { work: getWorkBySlug, projects: getProjectBySlug, writing: getWritingBySlug };

/** The pager's neighbours of an entry, as the detail pages compute them, converted the way ContinueExploring does. */
function pagerIds(kind: EntryKind, slug: string) {
  const { prev, next } = getAdjacent(lists[kind] as { frontmatter: { slug: string } }[], slug);
  return [prev, next].filter((e) => e !== undefined).map((e) => entryIdFromPath(`/${kind}/${e.frontmatter.slug}`));
}

describe('continue exploring, all 49 recommendation sets', () => {
  it('covers every published entry', () => {
    expect(published.size).toBe(49);
    expect(new Set(catalog.map((e) => e.id))).toEqual(published);
  });

  for (const entry of catalog) {
    it(entry.id, () => {
      const avoid = pagerIds(entry.kind, entry.slug);
      expect(avoid.every((id) => id !== null), 'pager paths resolve to entries').toBe(true);
      const links = relatedFor(entry.id, { avoid: avoid as string[] });
      const ids = links.map((l) => l.entry.id);

      expect(links.length).toBeLessThanOrEqual(3);
      expect(ids).not.toContain(entry.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of avoid) expect(ids).not.toContain(id);
      for (const link of links) {
        expect(published.has(link.entry.id), `${link.entry.id} is published`).toBe(true);
        expect(link.entry.route).toBe(`/${link.entry.kind}/${link.entry.slug}`);
        expect(pages[link.entry.kind](link.entry.slug), `${link.entry.route} has a page`).toBeTruthy();
        expect(link.thread.trim().length).toBeGreaterThan(0);
      }

      // The editorial choices that survive the pager lead, in their curated order.
      const curated = (curatedRelated[entry.id] ?? []).map((c) => c.to).filter((to) => getEntry(to) && !avoid.includes(to));
      expect(ids.slice(0, Math.min(3, curated.length))).toEqual(curated.slice(0, 3));
      expect(links.slice(0, curated.length).every((l) => l.curated)).toBe(true);
    });
  }

  it('connects ComplianceIQ to AgentOps RAG and the RAG citations essay', () => {
    const id = entryId('work', 'maverick-iq');
    const ids = relatedFor(id, { avoid: pagerIds('work', 'maverick-iq') as string[] }).map((l) => l.entry.id);
    expect(ids.slice(0, 2)).toEqual(['projects:agentops-rag', 'writing:hidden-engineering-behind-rag-citations']);
  });

  it('curates links for every case study', () => {
    for (const e of catalog.filter((x) => x.kind === 'work')) expect(curatedRelated[e.id]?.length, e.id).toBeGreaterThan(0);
  });
});
