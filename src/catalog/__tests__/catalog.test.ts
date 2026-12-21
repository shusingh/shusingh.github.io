import { describe, expect, it } from 'vitest';

import { catalog, getEntry, relatedFor, topicMembers } from '../catalog';

describe('catalogue', () => {
  it('has one entry per published case study, project and essay', () => {
    expect(catalog).toHaveLength(49);
    expect(catalog.filter((e) => e.kind === 'work')).toHaveLength(4);
    expect(catalog.filter((e) => e.kind === 'projects')).toHaveLength(19);
    expect(catalog.filter((e) => e.kind === 'writing')).toHaveLength(26);
    expect(new Set(catalog.map((e) => e.id)).size).toBe(49);
  });

  it('gives every entry headings with unique ids', () => {
    for (const e of catalog) {
      expect(e.headings.length, e.id).toBeGreaterThan(0);
      const ids = e.headings.map((h) => h.id);
      expect(new Set(ids).size, e.id).toBe(ids.length);
    }
  });

  it('keeps dates at source precision', () => {
    for (const e of catalog) {
      expect(e.date, e.id).toMatch(e.kind === 'projects' ? /^\d{4}$/ : /^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('finds the Python case studies the stack links point at', () => {
    const python = catalog.filter((e) => e.kind === 'work' && e.tags.includes('Python')).map((e) => e.slug);
    expect(python).toContain('maverick-iq');
    expect(python).toContain('eu-dsa-pipeline');
  });

  it('puts ComplianceIQ in retrieval systems', () => {
    expect(topicMembers('retrieval-systems').map((e) => e.id)).toContain('work:maverick-iq');
  });
});

describe('related work', () => {
  it('returns at most three valid links for all 49 entries, never itself or a duplicate', () => {
    for (const e of catalog) {
      const links = relatedFor(e.id);
      expect(links.length, e.id).toBeLessThanOrEqual(3);
      const ids = links.map((l) => l.entry.id);
      expect(ids, e.id).not.toContain(e.id);
      expect(new Set(ids).size, e.id).toBe(ids.length);
      for (const l of links) {
        expect(getEntry(l.entry.id), l.entry.id).toBeTruthy();
        expect(l.thread.length).toBeGreaterThan(0);
      }
    }
  });

  it('leads ComplianceIQ with its editorial links', () => {
    const ids = relatedFor('work:maverick-iq').map((l) => l.entry.id);
    expect(ids).toContain('projects:agentops-rag');
    expect(ids).toContain('writing:hidden-engineering-behind-rag-citations');
  });

  it('skips entries the pager already links', () => {
    const first = relatedFor('work:maverick-iq')[0].entry.id;
    expect(relatedFor('work:maverick-iq', { avoid: [first] }).map((l) => l.entry.id)).not.toContain(first);
  });
});
