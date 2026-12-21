import { afterEach, describe, expect, it, vi } from 'vitest';

import { feedBase, renderRss } from '../../../../scripts/build-rss';
import { loadWritingFrontmatter } from '../../../../scripts/lib/content';
import { SITE_ORIGIN } from '../../../lib/site';

/**
 * A strict well-formedness check for the feed's subset of XML: one declaration, then elements, attributes in
 * double quotes, and text. Every tag must close in order, every `&` must start a predefined entity, and no
 * stray `<` may appear. Returns the element names in document order.
 */
function parseXml(xml: string): string[] {
  const declaration = '<?xml version="1.0" encoding="UTF-8"?>\n';
  expect(xml.startsWith(declaration)).toBe(true);
  const body = xml.slice(declaration.length);
  const tokens = body.match(/<[^<>]*>|[^<]+/g) ?? [];
  expect(tokens.join('')).toBe(body);
  const badEntity = /&(?!(?:amp|lt|gt|quot|apos);)/;
  const stack: string[] = [];
  const names: string[] = [];
  let roots = 0;
  for (const token of tokens) {
    if (!token.startsWith('<')) {
      expect(token, 'text').not.toMatch(badEntity);
      if (!stack.length) expect(token.trim(), 'text outside the root').toBe('');
      continue;
    }
    const tag = /^<(\/?)([A-Za-z][\w:.-]*)((?:\s+[\w:.-]+="[^"<]*")*)\s*(\/?)>$/.exec(token);
    expect(tag, token).not.toBeNull();
    const [, closing, name, attrs, selfClosing] = tag!;
    expect(attrs, token).not.toMatch(badEntity);
    if (closing) {
      expect(stack.pop(), token).toBe(name);
      continue;
    }
    if (!stack.length) roots += 1;
    names.push(name);
    if (!selfClosing) stack.push(name);
  }
  expect(stack).toEqual([]);
  expect(roots).toBe(1);
  return names;
}

const all = (xml: string, tag: string) => [...xml.matchAll(new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`, 'g'))].map((m) => m[1]);
const RFC_822 = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} 00:00:00 GMT$/;

describe('RSS feed', () => {
  const essays = loadWritingFrontmatter();
  const xml = renderRss(essays, SITE_ORIGIN);

  it('is byte-identical for the same content, whatever order it is read in', () => {
    expect(renderRss([...essays].reverse(), SITE_ORIGIN)).toBe(xml);
    expect(renderRss(essays, SITE_ORIGIN)).toBe(xml);
  });

  it('is well-formed RSS 2.0 with the self reference and the channel link to the writing index', () => {
    const names = parseXml(xml);
    expect(names.slice(0, 2)).toEqual(['rss', 'channel']);
    expect(xml).toContain('<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">');
    expect(xml).toContain(`<atom:link href="${SITE_ORIGIN}/rss.xml" rel="self" type="application/rss+xml" />`);
    expect(all(xml, 'link')[0]).toBe(`${SITE_ORIGIN}/writing`);
  });

  it('has one item per published essay, newest first, with valid dates and lastBuildDate from the newest', () => {
    const published = essays.filter((e) => !e.draft);
    expect(all(xml, 'guid')).toHaveLength(published.length);
    const dates = all(xml, 'pubDate');
    for (const d of dates) expect(d).toMatch(RFC_822);
    // The channel's pubDate comes first, then one per item.
    const itemTimes = dates.slice(1).map((d) => Date.parse(d));
    expect(itemTimes).toEqual([...itemTimes].sort((a, b) => b - a));
    expect(all(xml, 'lastBuildDate')).toEqual([dates[1]]);
  });

  it('uses the absolute essay URL as a unique, permanent GUID', () => {
    const guids = all(xml, 'guid');
    expect(new Set(guids).size).toBe(guids.length);
    expect(all(xml, 'link').slice(1)).toEqual(guids);
    for (const g of guids) expect(g).toMatch(new RegExp(`^${SITE_ORIGIN}/writing/[a-z0-9-]+$`));
    expect(xml.match(/<guid isPermaLink="true">/g)).toHaveLength(guids.length);
  });

  it('carries each essay title, excerpt, date and tags', () => {
    const newest = essays.reduce((max, e) => (e.date > max ? e.date : max), '');
    const first = essays.filter((e) => e.date === newest).sort((a, b) => (a.slug < b.slug ? -1 : 1))[0];
    const item = xml.slice(xml.indexOf('<item>'), xml.indexOf('</item>'));
    const escape = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
    expect(item).toContain(`<title>${escape(first.title)}</title>`);
    expect(item).toContain(`<description>${escape(first.excerpt)}</description>`);
    expect(item).toContain(`<link>${SITE_ORIGIN}/writing/${first.slug}</link>`);
    expect(item).toContain(`<pubDate>${new Date(`${first.date}T00:00:00Z`).toUTCString()}</pubDate>`);
    for (const tag of first.tags) expect(item).toContain(`<category>${tag}</category>`);
    expect(all(item + '</item>', 'title')).toHaveLength(1);
  });

  it('escapes markup and leaves drafts out', () => {
    const fixture = renderRss(
      [
        { slug: 'a', title: 'Fish & <chips> "quoted"', excerpt: "It's < 2 & > 1", date: '2026-01-02', tags: ['a&b'] },
        { slug: 'hidden', title: 'Draft', excerpt: 'Not yet', date: '2026-02-01', tags: [], draft: true },
      ],
      'https://example.test',
    );
    parseXml(fixture);
    expect(fixture).toContain('<title>Fish &amp; &lt;chips&gt; &quot;quoted&quot;</title>');
    expect(fixture).toContain('<description>It&apos;s &lt; 2 &amp; &gt; 1</description>');
    expect(fixture).toContain('<category>a&amp;b</category>');
    expect(fixture).not.toContain('hidden');
    expect(fixture).not.toContain('Draft');
    expect(all(fixture, 'lastBuildDate')).toEqual(['Fri, 02 Jan 2026 00:00:00 GMT']);
  });

  it('builds every link under a subpath base from SITE_URL', () => {
    const base = feedBase('https://example.test/sub/');
    expect(base).toBe('https://example.test/sub');
    const sub = renderRss(essays, base);
    parseXml(sub);
    expect(sub).toContain('<atom:link href="https://example.test/sub/rss.xml"');
    const links = all(sub, 'link');
    expect(links[0]).toBe('https://example.test/sub/writing');
    for (const l of links.slice(1)) expect(l).toMatch(/^https:\/\/example\.test\/sub\/writing\/[a-z0-9-]+$/);
    expect(sub).not.toContain(SITE_ORIGIN);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('reads the base from the SITE_URL environment variable', () => {
    vi.stubEnv('SITE_URL', 'https://example.test/sub');
    expect(feedBase()).toBe('https://example.test/sub');
    vi.stubEnv('SITE_URL', '');
    expect(feedBase()).toBe(SITE_ORIGIN);
  });

  it('refuses two essays with the same slug, whose GUIDs would collide', () => {
    const essay = { slug: 'same', title: 'x', excerpt: 'x', date: '2026-01-01', tags: [] };
    expect(() => renderRss([essay, { ...essay, date: '2026-01-02' }], SITE_ORIGIN)).toThrow();
  });

  it('rejects a SITE_URL that is not an absolute http address', () => {
    expect(feedBase('')).toBe(SITE_ORIGIN);
    expect(() => feedBase('example.test/sub')).toThrow();
    expect(() => feedBase('ftp://example.test')).toThrow();
    expect(() => feedBase('https://example.test/?q=1')).toThrow();
  });

  it('rejects a date that is not a calendar day', () => {
    expect(() => renderRss([{ slug: 'x', title: 'x', excerpt: 'x', date: '2026-02-30', tags: [] }], SITE_ORIGIN)).toThrow();
  });
});
