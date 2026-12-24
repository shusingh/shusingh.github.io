import { describe, expect, it } from 'vitest';

import { SEARCHES_CAP } from '@/lib/visitor';

import { buildIndex, editDistance, fold, groupResults, queryTerms, queryWords, search, STOP_WORDS, typoBudget, type SearchSource } from '../engine';
import { continueReading } from '../destinations';
import { pageSources } from '../pages';
import { withRecent } from '../recent';
import { sourcesFromCatalog } from '../sources';

const sources = sourcesFromCatalog();
const index = buildIndex(sources);
const ids = (query: string) => search(index, query).map((r) => r.id);

const source = (id: string, fields: Partial<SearchSource> = {}): SearchSource => ({
  id,
  kind: 'projects',
  route: `/projects/${id}`,
  title: id,
  summary: '',
  date: '2024',
  meta: [],
  headings: [],
  body: '',
  ...fields,
});

describe('text folding', () => {
  it('keeps positions while lower-casing, removing accents and blanking punctuation', () => {
    const text = 'Café, RAG-based (v2.0) İstanbul';
    const folded = fold(text);
    expect(folded).toHaveLength(text.length);
    expect(folded).toBe('cafe  rag based  v2 0  istanbul');
  });

  it('reads blank and punctuation-only queries as no terms', () => {
    expect(queryTerms('')).toEqual([]);
    expect(queryTerms('   ')).toEqual([]);
    expect(queryTerms('?!.,;:()[]{}*+')).toEqual([]);
    expect(queryTerms('RAG, rag; Go')).toEqual(['rag', 'go']);
  });

  it('reads at most eight terms', () => {
    expect(queryTerms('b c d e f g h i j k')).toHaveLength(8);
  });
});

describe('stop words', () => {
  it('are left out of the terms but kept, in order, in the words a phrase is matched by', () => {
    expect(queryTerms('The cost of the queue')).toEqual(['cost', 'queue']);
    expect(queryWords('The cost of the queue')).toEqual(['the', 'cost', 'of', 'the', 'queue']);
  });

  it('alone match nothing, so the panel shows its "type a word" hint instead of every entry', () => {
    for (const q of ['a', 'A', 'the', 'of the', 'and or', "it's", ...STOP_WORDS]) {
      expect(queryTerms(q), q).toEqual([]);
      expect(search(index, q), q).toEqual([]);
    }
  });

  it('neither filter nor score in a longer query', () => {
    const idx = buildIndex([
      source('with-the', { title: 'Layered cache', body: 'the end' }),
      source('without', { title: 'Layered cache' }),
    ]);
    const plain = search(idx, 'cache');
    const withStop = search(idx, 'the cache');
    expect(withStop.map((r) => r.id)).toEqual(plain.map((r) => r.id));
    expect(withStop.map((r) => r.score)).toEqual(plain.map((r) => r.score));
    expect(withStop.flatMap((r) => r.titleSegments.filter((x) => x.hit).map((x) => x.text))).toEqual(['cache', 'cache']);
  });

  it('at either end of a query cost no whole-query bonus the entry earns without them', () => {
    const idx = buildIndex([
      source('title', { title: 'One line' }),
      source('body', { title: 'A journal', body: 'The one line I would keep.' }),
    ]);
    for (const q of ['the one line', 'one line of', 'the one line in']) {
      expect(search(idx, q).map((r) => [r.id, r.score]), q).toEqual(search(idx, 'one line').map((r) => [r.id, r.score]));
    }
  });

  it('count inside an exact phrase', () => {
    const idx = buildIndex([
      source('apart', { body: 'cache the results' }),
      source('phrase', { body: 'flush the cache daily' }),
    ]);
    expect(search(idx, 'the cache').map((r) => r.id)).toEqual(['phrase', 'apart']);
  });

  it('are never the target of a typo correction', () => {
    const idx = buildIndex([source('a', { body: 'with care' })]);
    expect(search(idx, 'witha')).toEqual([]);
  });
});

describe('typo tolerance', () => {
  it('allows no typos under five letters, one up to seven, two from eight', () => {
    expect([typoBudget('rag'), typoBudget('cache'), typoBudget('caching'), typoBudget('roundhuse')]).toEqual([0, 1, 1, 2]);
  });

  it('measures edit distance with an early exit', () => {
    expect(editDistance('roundhuse', 'roundhouse', 2)).toBe(1);
    expect(editDistance('kitten', 'sitting', 3)).toBe(3);
    expect(editDistance('kitten', 'sitting', 1)).toBe(2);
  });

  it('finds a word with one typo in five to seven letters, but not two', () => {
    const idx = buildIndex([source('a', { title: 'Caching layers' })]);
    expect(search(idx, 'cachng').map((r) => r.id)).toEqual(['a']);
    expect(search(idx, 'cchng')).toEqual([]);
  });

  it('never corrects short words', () => {
    const idx = buildIndex([source('a', { title: 'RAG platform' })]);
    expect(search(idx, 'rgg')).toEqual([]);
    expect(search(idx, 'rga')).toEqual([]);
  });
});

describe('short technical terms', () => {
  it('match whole words only: "Go" is not inside Google or algorithm', () => {
    const idx = buildIndex([
      source('google', { title: 'Google search', body: 'An algorithm for going places and good ideas.' }),
      source('go', { title: 'A service', meta: ['Go'] }),
    ]);
    expect(search(idx, 'Go').map((r) => r.id)).toEqual(['go']);
  });

  it('every catalogue result for "Go", "AI" and "MCP" holds the whole word', () => {
    for (const term of ['go', 'ai', 'mcp', 'a2a']) {
      const results = search(index, term);
      expect(results.length, term).toBeGreaterThan(0);
      for (const r of results) {
        const s = sources.find((x) => x.id === r.id)!;
        const all = ` ${fold([s.title, s.summary, ...s.meta, ...s.headings.map((h) => h.text), s.body].join(' '))} `;
        expect(all.includes(` ${term} `), `${term} in ${r.id}`).toBe(true);
      }
    }
  });
});

describe('the catalogue', () => {
  it('"RAG" finds ComplianceIQ, AgentOps RAG and the essay on RAG citations', () => {
    const found = ids('RAG');
    expect(found).toContain('work:maverick-iq');
    expect(found).toContain('projects:agentops-rag');
    expect(found).toContain('writing:hidden-engineering-behind-rag-citations');
  });

  it('"Firecracker" finds Roundhouse first', () => {
    expect(ids('Firecracker')[0]).toBe('projects:roundhouse');
  });

  it('"Roundhuse" finds Roundhouse', () => {
    expect(ids('Roundhuse')[0]).toBe('projects:roundhouse');
  });

  it('a phrase only in a case study body finds that case study, with the passage as its snippet', () => {
    const phrase = 'burn compute polling';
    const holders = sources.filter((s) => fold(s.body).includes(fold(phrase)));
    expect(holders.map((s) => s.id)).toEqual(['work:disco-ta']);
    const [first] = search(index, phrase);
    expect(first.id).toBe('work:disco-ta');
    expect(first.field).toBe('body');
    expect(first.snippet.filter((s) => s.hit).map((s) => s.text)).toEqual(['burn', 'compute', 'polling']);
    expect(first.href).toBe('/work/disco-ta');
  });

  it('"Retrieval needs failure behavior" leads with the essay whose heading it is, linked to that section', () => {
    const [first] = groupResults(search(index, 'Retrieval needs failure behavior'))[0].results;
    expect(first.id).toBe('writing:what-production-agents-need');
    expect(first.href).toBe('/writing/what-production-agents-need?section=retrieval-needs-failure-behavior');
  });

  it('"Go" and "Golang" lead with the Go projects, before entries that only use the verb', () => {
    const goTagged = (id: string) => sources.find((s) => s.id === id)!.meta.some((m) => ['go', 'golang'].includes(fold(m).trim()));
    const tagged = sources.filter((s) => goTagged(s.id)).map((s) => s.id);
    expect(tagged.length).toBeGreaterThan(0);
    for (const q of ['Go', 'golang']) {
      const shown = groupResults(search(index, q)).flatMap((g) => g.results.map((r) => r.id));
      expect(shown.slice(0, tagged.length).sort(), q).toEqual([...tagged].sort());
    }
    expect(search(index, 'Go').map((r) => r.id)).toContain('work:zero-touch');
  });

  it('"step functions" leads with the essay titled by it, then the case studies tagged with it', () => {
    const found = ids('step functions');
    expect(found.slice(0, 3)).toEqual(['writing:from-chained-lambdas-to-step-functions', 'work:disco-ta', 'work:zero-touch']);
    expect(found.indexOf('writing:typescript-at-the-api-boundary')).toBeGreaterThan(3);
  });

  it('"retrieval" finds ComplianceIQ', () => {
    expect(ids('retrieval')).toContain('work:maverick-iq');
  });

  it('a nonsense query finds nothing, and punctuation or blank input is safe', () => {
    expect(search(index, 'zzqxv plorbt')).toEqual([]);
    expect(search(index, '')).toEqual([]);
    expect(search(index, '   ')).toEqual([]);
    expect(search(index, '?!*(.+)[]\\')).toEqual([]);
    expect(() => search(index, '<img src=x onerror=alert(1)> (.*')).not.toThrow();
  });

  it('builds a result link for every match, to an entry or one of its sections', () => {
    for (const q of ['agents', 'idempotency', 'vsock', 'Step Functions', 'design doc']) {
      for (const r of search(index, q)) {
        const s = sources.find((x) => x.id === r.id)!;
        if (r.section) {
          expect(r.href).toBe(`${s.route}?section=${encodeURIComponent(r.section.id)}`);
          expect(s.headings.map((h) => h.id)).toContain(r.section.id);
        } else {
          expect(r.href).toBe(s.route);
        }
        expect(r.snippet.length, `${q} ${r.id}`).toBeGreaterThan(0);
      }
    }
  });
});

describe('ranking', () => {
  const ranked = buildIndex([
    source('body', { body: 'We tuned the sampler for weeks.' }),
    source('heading', { headings: [{ id: 'the-sampler', text: 'The sampler' }] }),
    source('summary', { summary: 'A sampler for traces.' }),
    source('meta', { meta: ['Sampler'] }),
    source('prefix', { title: 'Samplers at scale' }),
    source('title', { title: 'The sampler service' }),
    source('exact', { title: 'Sampler' }),
  ]);

  it('orders exact title, title words, title prefixes, metadata, summary, headings, then body', () => {
    expect(search(ranked, 'sampler').map((r) => r.id)).toEqual(['exact', 'title', 'prefix', 'meta', 'summary', 'heading', 'body']);
    expect(search(ranked, 'sampl').map((r) => r.id)).toEqual(['exact', 'prefix', 'title', 'meta', 'summary', 'heading', 'body']);
  });

  it('links a heading match to its section and shows the heading', () => {
    const [r] = search(ranked, 'sampler').filter((x) => x.id === 'heading');
    expect(r.href).toBe('/projects/heading?section=the-sampler');
    expect(r.section).toEqual({ id: 'the-sampler', text: 'The sampler' });
    expect(r.snippet).toEqual([
      { text: 'The ', hit: false },
      { text: 'sampler', hit: true },
    ]);
  });

  it('shows the body passage for a term found only in the body, even when another term is in a heading', () => {
    const idx = buildIndex([source('a', { headings: [{ id: 'h', text: 'Queues' }], body: 'Workers retry with jitter.' })]);
    const [r] = search(idx, 'queues jitter');
    expect(r.field).toBe('body');
    expect(r.snippet.filter((x) => x.hit).map((x) => x.text)).toEqual(['jitter']);
  });

  it('needs every term to match, and adds their scores', () => {
    const idx = buildIndex([
      source('both', { title: 'Queue', body: 'retries and backoff' }),
      source('one', { title: 'Queue' }),
      source('title-both', { title: 'Queue retries' }),
    ]);
    expect(search(idx, 'queue retries').map((r) => r.id)).toEqual(['title-both', 'both']);
  });

  it('ranks a multi-word phrase anywhere above every entry that has the words apart, even in its title', () => {
    const idx = buildIndex([
      source('title-apart', { title: 'Failure modes and retrieval', meta: ['Behavior'], summary: 'What retrieval needs.' }),
      source('body-phrase', { body: 'In short, retrieval needs failure behavior before launch.' }),
    ]);
    expect(search(idx, 'retrieval needs failure behavior').map((r) => r.id)).toEqual(['body-phrase', 'title-apart']);
  });

  it('never finds a phrase across the end of a clause, but does across punctuation inside a word', () => {
    const idx = buildIndex([
      source('apart', { body: 'Tools for search, RAG, and agents.' }),
      source('title', { title: 'RAG search' }),
      source('dotted', { body: 'Built on Node.js today.' }),
    ]);
    expect(search(idx, 'search rag').map((r) => r.id)).toEqual(['title', 'apart']);
    expect(search(idx, 'node js')[0].score).toBeGreaterThan(2000);
  });

  it('links to the section when the whole query is a phrase in a heading but not in the title', () => {
    const idx = buildIndex([
      source('a', { title: 'Grounding answers', summary: 'With a fail-closed grounding policy.', headings: [{ id: 'policy', text: 'A fail-closed grounding policy' }] }),
      source('b', { title: 'A fail-closed grounding policy', headings: [{ id: 'policy', text: 'A fail-closed grounding policy' }] }),
    ]);
    const [b, a] = search(idx, 'fail-closed grounding policy');
    expect([a.field, a.href]).toEqual(['heading', '/projects/a?section=policy']);
    expect([b.field, b.href]).toEqual(['title', '/projects/b']);
  });

  it('prefers the query as a phrase', () => {
    const idx = buildIndex([
      source('apart', { body: 'compute is cheap, polling is not, burn rates vary' }),
      source('phrase', { body: 'do not burn compute polling for completion' }),
    ]);
    expect(search(idx, 'burn compute polling').map((r) => r.id)).toEqual(['phrase', 'apart']);
  });

  it('is deterministic whatever the input order, with case studies, projects, essays, newer, then id on ties', () => {
    const list = [
      source('b', { title: 'Same', date: '2023' }),
      source('a', { title: 'Same', date: '2023' }),
      source('new', { title: 'Same', date: '2025' }),
      source('essay', { title: 'Same', kind: 'writing', date: '2026-01-01' }),
      source('case', { title: 'Same', kind: 'work', date: '2020-01-01' }),
    ];
    const order = search(buildIndex(list), 'same').map((r) => r.id);
    expect(order).toEqual(['case', 'new', 'a', 'b', 'essay']);
    expect(search(buildIndex([...list].reverse()), 'same').map((r) => r.id)).toEqual(order);
  });

  it('names the metadata that matched when the title and summary do not show it', () => {
    const idx = buildIndex([source('a', { title: 'ComplianceIQ', summary: 'Answers questions.', meta: ['RAG', 'Python'] })]);
    expect(search(idx, 'rag')[0].via).toBe('RAG');
  });
});

describe('snippets', () => {
  it('are plain text segments; markup in the content stays text', () => {
    const idx = buildIndex([source('a', { body: 'Escape <script>alert(1)</script> before rendering the snippet text.' })]);
    const [r] = search(idx, 'rendering');
    expect(r.snippet.map((s) => s.text).join('')).toContain('<script>');
    expect(r.snippet.filter((s) => s.hit)).toEqual([{ text: 'rendering', hit: true }]);
  });

  it('cut a long body to a short passage around the hit', () => {
    const filler = 'lorem ipsum dolor sit amet '.repeat(40);
    const idx = buildIndex([source('a', { body: `${filler} the needle sits here ${filler}` })]);
    const [r] = search(idx, 'needle');
    const text = r.snippet.map((s) => s.text).join('');
    expect(text.length).toBeLessThan(220);
    expect(text.startsWith('… ')).toBe(true);
    expect(text.endsWith(' …')).toBe(true);
  });
});

describe('pages', () => {
  const site = buildIndex([...sources, ...pageSources]);
  const first = (query: string) => search(site, query)[0]?.id;

  it('lead when a visitor asks for them by name or by another word for them', () => {
    for (const q of ['resume', 'résumé', 'resu', 'CV', 'skills', 'experience']) expect(first(q), q).toBe('pages:resume');
    for (const q of ['contact', 'email', 'get in touch', 'hire']) expect(first(q), q).toBe('pages:email');
    expect(first('profile')).toBe('pages:profile');
    expect(first('about')).toBe('pages:about');
    expect(first('Shubham Singh')).toBe('pages:about');
    expect(first('now')).toBe('pages:now');
  });

  it('stay behind the articles for a technology the articles cover', () => {
    for (const q of ['Go', 'Python', 'Step Functions', 'retrieval', 'RAG']) expect(first(q), q).not.toMatch(/^pages:/);
  });
});

describe('grouping', () => {
  it('groups by content type, each in rank order, the groups in the order of their best result', () => {
    const idx = buildIndex([
      source('p1', { summary: 'A cache', kind: 'projects' }),
      source('w1', { meta: ['Cache'], kind: 'writing', date: '2024-01-01' }),
      source('p2', { body: 'a cache', kind: 'projects' }),
      source('c1', { body: 'the cache', kind: 'work', date: '2024-01-01' }),
    ]);
    const groups = groupResults(search(idx, 'cache'));
    expect(groups.map((g) => [g.kind, g.results.map((r) => r.id)])).toEqual([
      ['writing', ['w1']],
      ['projects', ['p1', 'p2']],
      ['work', ['c1']],
    ]);
  });

  it('puts a case study that only says "go" in its prose after the Go projects', () => {
    const idx = buildIndex([
      source('prose', { kind: 'work', body: 'All artifact mutations go through the queue.', date: '2026-01-01' }),
      source('lang', { kind: 'projects', meta: ['Go'] }),
    ]);
    expect(groupResults(search(idx, 'Go')).map((g) => g.results[0].id)).toEqual(['lang', 'prose']);
  });

  it('puts the group of a title match first', () => {
    const idx = buildIndex([
      source('c1', { body: 'four queues and one gpu', kind: 'work', date: '2024-01-01' }),
      source('w1', { title: 'Four queues, one GPU', kind: 'writing', date: '2024-01-01' }),
    ]);
    expect(groupResults(search(idx, 'four queues one gpu')).map((g) => g.kind)).toEqual(['writing', 'work']);
  });

  it('"retrieval" leads with the essay titled by it, and lists ComplianceIQ first among the case studies', () => {
    const groups = groupResults(search(index, 'retrieval'));
    expect(groups[0].results[0].id).toBe('writing:hybrid-retrieval-bm25-knn-tradeoffs');
    expect(groups.find((g) => g.kind === 'work')!.results[0].id).toBe('work:maverick-iq');
  });
});

describe('recent searches', () => {
  it('puts the newest first, drops case-insensitive duplicates and caps the list', () => {
    let list: string[] = [];
    for (const q of ['rag', 'Go', '  RAG  ', 'step   functions']) list = withRecent(list, q);
    expect(list).toEqual(['step functions', 'RAG', 'Go']);
    for (let i = 0; i < 10; i++) list = withRecent(list, `query ${i}`);
    expect(list).toHaveLength(SEARCHES_CAP);
    expect(list[0]).toBe('query 9');
  });

  it('ignores blank, punctuation-only and over-long queries', () => {
    expect(withRecent(['a'], '   ')).toEqual(['a']);
    expect(withRecent(['a'], '?!')).toEqual(['a']);
    expect(withRecent(['a'], 'x'.repeat(121))).toEqual(['a']);
  });
});

describe('continue reading', () => {
  const at = (progress: number, time: number, section = '') => ({ section, within: 0, progress, at: time });

  it('offers started, unfinished articles, most recent first, and skips unknown ids', () => {
    const list = continueReading({
      'work:maverick-iq': at(0.4, 10),
      'projects:roundhouse': at(0.2, 30),
      'writing:four-queues-one-gpu': at(0.99, 40),
      'writing:hld-cross-team-review': at(0, 50),
      'writing:not-an-entry': at(0.5, 60),
    } as Parameters<typeof continueReading>[0]);
    expect(list.map((e) => e.id)).toEqual(['projects:roundhouse', 'work:maverick-iq']);
  });

  it('caps the list', () => {
    const many = Object.fromEntries(sources.slice(0, 6).map((s, i) => [s.id, at(0.5, i)]));
    expect(continueReading(many as Parameters<typeof continueReading>[0])).toHaveLength(3);
  });
});
