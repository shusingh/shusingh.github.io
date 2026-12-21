import { describe, expect, it } from 'vitest';

import { filterWork, isDefaultView, parseWorkParams, relevance, workCatalog, workDomains, workTech } from '../workFilter';

const view = (query: string, q = '') => filterWork(parseWorkParams(new URLSearchParams(query), q)).map((e) => e.slug);

describe('work filters', () => {
  it('shows all four, newest first, by default', () => {
    expect(view('')).toEqual(['maverick-iq', 'eu-dsa-pipeline', 'zero-touch', 'disco-ta']);
    expect(isDefaultView(parseWorkParams(new URLSearchParams(''), ''))).toBe(true);
  });

  it('keeps the stack links working: ?tech=Python is ComplianceIQ and the EU DSA pipeline', () => {
    expect(view('tech=Python')).toEqual(['maverick-iq', 'eu-dsa-pipeline']);
    expect(view('tech=python')).toEqual(['maverick-iq', 'eu-dsa-pipeline']);
    expect(view('tech=Step%20Functions')).toEqual(['zero-touch', 'disco-ta']);
  });

  it('ignores unknown values', () => {
    expect(view('tech=Cobol&domain=nope&sort=sideways')).toHaveLength(4);
    expect(parseWorkParams(new URLSearchParams('sort=relevance'), '').sort).toBe('newest');
  });

  it('orders oldest first on request', () => {
    expect(view('sort=oldest')).toEqual(['disco-ta', 'zero-touch', 'eu-dsa-pipeline', 'maverick-iq']);
  });

  it('combines constraints with AND', () => {
    expect(view('domain=distributed-systems')).toEqual(['eu-dsa-pipeline', 'disco-ta']);
    expect(view('domain=distributed-systems&tech=Python')).toEqual(['eu-dsa-pipeline']);
    expect(view('domain=retrieval-systems&tech=PySpark')).toEqual([]);
    expect(view('tech=Python', 'citation')).toEqual(['maverick-iq']);
  });

  it('searches the full body text, not only the summary', () => {
    // From the ComplianceIQ article body: "Tool calls are gated by an explicit allow-list."
    expect(view('', 'explicit allow-list')).toEqual(['maverick-iq']);
    expect(view('', 'no such phrase anywhere zzz')).toEqual([]);
  });

  it('ranks by relevance only when asked and a query exists', () => {
    const q = 'step functions';
    const ranked = filterWork(parseWorkParams(new URLSearchParams('sort=relevance'), q)).map((e) => e.slug);
    expect(ranked[0]).toBe('disco-ta');
    const byId = new Map(workCatalog.map((e) => [e.slug, e]));
    expect(relevance(byId.get('disco-ta')!, q)).toBeGreaterThan(relevance(byId.get('maverick-iq')!, q));
  });

  it('offers domains that hold case studies and every case study technology', () => {
    for (const t of workDomains) expect(workCatalog.some((e) => e.topics.includes(t.slug)), t.slug).toBe(true);
    expect(workTech).toContain('Python');
    expect(new Set(workTech).size).toBe(workTech.length);
  });

  it('is not the default view once anything is set', () => {
    expect(isDefaultView(parseWorkParams(new URLSearchParams('sort=oldest'), ''))).toBe(false);
    expect(isDefaultView(parseWorkParams(new URLSearchParams('tech=Python'), ''))).toBe(false);
    expect(isDefaultView(parseWorkParams(new URLSearchParams(''), 'rag'))).toBe(false);
  });
});
