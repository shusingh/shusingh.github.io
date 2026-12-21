import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { headings, slugOf } from '@/catalog/extract';

import { curatedRelated, entryAliases, topics } from '../discovery';
import { caseOverviews } from '../overviews';
import { milestones } from '../timeline';
import type { EntryId, Walkthrough } from '../types';
import { projectWalkthroughs } from '../walkthroughs-projects';
import { workWalkthroughs } from '../walkthroughs-work';

/*
 * Every curated id, topic, overview, walkthrough and timeline milestone must point at real, published
 * content and real headings. Read straight from the MDX on disk, independently of the site's own loader.
 */

const root = path.resolve(__dirname, '../../../content');
interface Article {
  raw: string;
  ids: Set<string>;
  tags: string[];
  draft: boolean;
}
const articles = new Map<EntryId, Article>();
for (const kind of ['work', 'projects', 'writing'] as const) {
  for (const file of readdirSync(path.join(root, kind)).filter((f) => f.endsWith('.mdx'))) {
    const raw = readFileSync(path.join(root, kind, file), 'utf8');
    const slug = slugOf(raw);
    if (!slug) continue;
    const front = raw.slice(0, raw.indexOf('\n---', 4));
    const list = (name: string) => {
      const block = new RegExp(`^${name}:\\n((?:\\s+- .*\\n?)+)`, 'm').exec(front)?.[1] ?? '';
      const inline = new RegExp(`^${name}:\\s*\\[(.*)\\]`, 'm').exec(front)?.[1];
      const items = inline ? inline.split(',') : block.split('\n').map((l) => l.replace(/^\s+- /, ''));
      return items.map((t) => t.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
    };
    articles.set(`${kind}:${slug}` as EntryId, {
      raw,
      ids: new Set(headings(raw).map((h) => h.id)),
      tags: [...list('tags'), ...list('tech')],
      draft: /^draft:\s*true/m.test(front),
    });
  }
}
const published = (id: string) => articles.has(id as EntryId) && !articles.get(id as EntryId)!.draft;
const sourceOk = (id: EntryId, source: string) => source === 'frontmatter' || articles.get(id)!.ids.has(source);
const DASHES = /[\u2013\u2014]/;

describe('content inventory', () => {
  it('finds the 49 entries the site publishes', () => {
    expect([...articles.keys()].filter(published)).toHaveLength(49);
  });
});

describe('discovery data', () => {
  const allTags = new Set([...articles.values()].flatMap((a) => a.tags.map((t) => t.toLowerCase())));
  it.each(topics.map((t) => [t.slug, t] as const))('topic %s is valid', (_slug, topic) => {
    for (const tag of topic.tags) expect(allTags.has(tag.toLowerCase()), `tag ${tag}`).toBe(true);
    for (const id of [...topic.include, ...topic.exclude]) expect(published(id), id).toBe(true);
    const members = [...articles.entries()].filter(
      ([id, a]) => published(id) && !topic.exclude.includes(id) && (topic.include.includes(id) || a.tags.some((t) => topic.tags.map((x) => x.toLowerCase()).includes(t.toLowerCase()))),
    );
    expect(members.length).toBeGreaterThanOrEqual(3);
    expect(DASHES.test(topic.scope + topic.label)).toBe(false);
  });
  it('places ComplianceIQ in retrieval systems', () => {
    const topic = topics.find((t) => t.slug === 'retrieval-systems')!;
    const own = articles.get('work:maverick-iq')!.tags.map((t) => t.toLowerCase());
    expect(topic.include.includes('work:maverick-iq') || topic.tags.some((t) => own.includes(t.toLowerCase()))).toBe(true);
  });
  it('has aliases only for published entries', () => {
    for (const id of Object.keys(entryAliases)) expect(published(id), id).toBe(true);
  });
  it('curates valid, distinct links for every case study', () => {
    for (const [from, links] of Object.entries(curatedRelated)) {
      expect(published(from), from).toBe(true);
      const seen = new Set<string>();
      for (const link of links ?? []) {
        expect(published(link.to), `${from} -> ${link.to}`).toBe(true);
        expect(link.to).not.toBe(from);
        expect(seen.has(link.to)).toBe(false);
        seen.add(link.to);
        expect(link.thread.length).toBeLessThanOrEqual(70);
        expect(DASHES.test(link.thread)).toBe(false);
      }
    }
    for (const slug of ['maverick-iq', 'eu-dsa-pipeline', 'zero-touch', 'disco-ta']) {
      expect((curatedRelated[`work:${slug}`] ?? []).length, slug).toBeGreaterThanOrEqual(2);
    }
    const compliance = (curatedRelated['work:maverick-iq'] ?? []).map((l) => l.to);
    expect(compliance).toContain('projects:agentops-rag');
    expect(compliance).toContain('writing:hidden-engineering-behind-rag-citations');
  });
});

describe('case study overviews', () => {
  it('covers all four case studies in 100 to 170 words with real sources', () => {
    expect(caseOverviews.map((o) => o.id).sort()).toEqual(['work:disco-ta', 'work:eu-dsa-pipeline', 'work:maverick-iq', 'work:zero-touch']);
    for (const o of caseOverviews) {
      const words = o.points.map((p) => p.text).join(' ').split(/\s+/).filter(Boolean).length;
      expect(words, o.id).toBeGreaterThanOrEqual(100);
      expect(words, o.id).toBeLessThanOrEqual(170);
      expect(o.points.map((p) => p.aspect)).toEqual(['problem', 'responsibility', 'decision', 'tradeoff', 'outcome']);
      for (const p of o.points) {
        expect(sourceOk(o.id, p.source), `${o.id} ${p.source}`).toBe(true);
        expect(DASHES.test(p.text)).toBe(false);
      }
      for (const j of o.jumps) expect(articles.get(o.id)!.ids.has(j.section), `${o.id} ${j.section}`).toBe(true);
    }
  });
});

function checkWalkthrough(w: Walkthrough) {
  expect(published(w.id), w.id).toBe(true);
  const nodes = new Set(w.nodes.map((n) => n.id));
  const edges = new Map(w.edges.map((e) => [e.id, e]));
  const cells = new Set<string>();
  for (const n of w.nodes) {
    expect(sourceOk(w.id, n.source), `${w.id} node ${n.id} ${n.source}`).toBe(true);
    expect(n.col).toBeGreaterThanOrEqual(0);
    expect(n.col).toBeLessThanOrEqual(5);
    expect(n.row).toBeGreaterThanOrEqual(0);
    expect(n.row).toBeLessThanOrEqual(3);
    expect(cells.has(`${n.col},${n.row}`), `${w.id} cell ${n.col},${n.row}`).toBe(false);
    cells.add(`${n.col},${n.row}`);
  }
  for (const e of w.edges) {
    expect(nodes.has(e.from) && nodes.has(e.to), `${w.id} edge ${e.id}`).toBe(true);
  }
  expect(w.scenarios[0].kind).toBe('normal');
  for (const s of w.scenarios) {
    for (const step of s.steps) {
      expect(sourceOk(w.id, step.source), `${w.id} ${s.id} ${step.source}`).toBe(true);
      for (const n of step.nodes) expect(nodes.has(n), `${w.id} ${s.id} node ${n}`).toBe(true);
      for (const id of step.edges) {
        const e = edges.get(id);
        expect(e, `${w.id} ${s.id} edge ${id}`).toBeTruthy();
        expect(step.nodes.includes(e!.from) && step.nodes.includes(e!.to), `${w.id} ${s.id} edge ${id} joins active nodes`).toBe(true);
      }
      expect(DASHES.test(step.title + step.text)).toBe(false);
    }
  }
}

describe('architecture walkthroughs', () => {
  it('covers the four case studies and Roundhouse', () => {
    const ids = [...workWalkthroughs, ...projectWalkthroughs].map((w) => w.id);
    for (const id of ['work:maverick-iq', 'work:eu-dsa-pipeline', 'work:zero-touch', 'work:disco-ta', 'projects:roundhouse']) {
      expect(ids).toContain(id);
    }
  });
  it.each([...workWalkthroughs, ...projectWalkthroughs].map((w) => [w.id, w] as const))('%s is consistent', (_id, w) => checkWalkthrough(w));
});

describe('timeline milestones', () => {
  it('uses dates at source precision and real links', () => {
    for (const m of milestones) {
      expect(m.date).toMatch(/^\d{4}(-\d{2}(-\d{2})?)?$/);
      if (m.end && m.end !== 'present') expect(m.end.length).toBe(m.date.length);
      if ('entry' in m.link) expect(published(m.link.entry)).toBe(true);
      expect(DASHES.test(m.title + (m.detail ?? ''))).toBe(false);
    }
  });
});
