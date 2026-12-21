/*
 * Writes dist/rss.xml, the RSS 2.0 feed of the published essays, during `npm run build`.
 *
 * Base address: every link in the feed starts with SITE_ORIGIN from src/lib/site.ts. Set SITE_URL to give the
 * feed another base, including a subpath, for example `SITE_URL=https://example.test/sub npm run build`. It must
 * be an absolute http or https address without a query or fragment; a trailing slash is ignored. SITE_URL only
 * changes the feed's absolute links: the site itself must be served at that base for them to resolve, and the
 * page autodiscovery link and footer link stay relative to the site.
 *
 * The output is deterministic: items run newest first (by slug within a day), and lastBuildDate is the newest
 * item's date rather than the time of the build, so the same content always produces the same bytes.
 *
 * A feed reader can only subscribe to the hosted address (<base>/rss.xml); a file on disk or a loopback preview
 * cannot be polled by one.
 *
 * There is deliberately no project releases feed: no project has a genuine release date (see RELEASES in
 * src/data/timeline.ts), and a year or a "released" status is not a release record.
 */
import fs from 'node:fs';
import path from 'node:path';

import type { WritingFrontmatter } from '../src/content/types';
import { SITE_AUTHOR, SITE_DESCRIPTION, SITE_ORIGIN, SITE_TITLE } from '../src/lib/site';
import { distDir, loadWritingFrontmatter } from './lib/content';

type FeedEssay = Pick<WritingFrontmatter, 'slug' | 'title' | 'excerpt' | 'date' | 'tags' | 'draft'>;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** The feed's base address: SITE_URL when set (validated), else the site's origin. Never ends in a slash. */
export function feedBase(siteUrl: string | undefined = process.env.SITE_URL): string {
  if (!siteUrl) return SITE_ORIGIN;
  let url: URL;
  try {
    url = new URL(siteUrl);
  } catch {
    throw new Error(`[rss] SITE_URL is not an absolute address: ${siteUrl}`);
  }
  if ((url.protocol !== 'https:' && url.protocol !== 'http:') || url.search || url.hash) {
    throw new Error(`[rss] SITE_URL must be an http or https address without a query or fragment: ${siteUrl}`);
  }
  return `${url.origin}${url.pathname}`.replace(/\/+$/, '');
}

/** An RFC 822 date for a "YYYY-MM-DD" frontmatter day, at midnight UTC. */
function rfc822(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== day) {
    throw new Error(`[rss] not a calendar date: ${day}`);
  }
  return date.toUTCString();
}

/** The feed's XML for the given essays: drafts left out, newest first, every link absolute under `base`. */
export function renderRss(essays: FeedEssay[], base: string): string {
  const published = essays
    .filter((fm) => !fm.draft)
    // Code-unit order for the tie-break, so the result does not depend on the build machine's locale.
    .sort((a, b) => (a.date === b.date ? (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0) : a.date < b.date ? 1 : -1));
  const slugs = new Set(published.map((fm) => fm.slug));
  if (slugs.size !== published.length) throw new Error('[rss] two essays share a slug, so their GUIDs would collide');

  const items = published.map((fm) => {
    const url = escapeXml(`${base}/writing/${encodeURIComponent(fm.slug)}`);
    return [
      '    <item>',
      `      <title>${escapeXml(fm.title)}</title>`,
      `      <link>${url}</link>`,
      `      <guid isPermaLink="true">${url}</guid>`,
      `      <pubDate>${rfc822(fm.date)}</pubDate>`,
      `      <description>${escapeXml(fm.excerpt)}</description>`,
      ...fm.tags.map((tag) => `      <category>${escapeXml(tag)}</category>`),
      '    </item>',
    ].join('\n');
  });

  const newest = published[0] ? rfc822(published[0].date) : undefined;
  const channel = [
    `    <title>${escapeXml(SITE_TITLE)}</title>`,
    `    <link>${escapeXml(`${base}/writing`)}</link>`,
    `    <atom:link href="${escapeXml(`${base}/rss.xml`)}" rel="self" type="application/rss+xml" />`,
    `    <description>${escapeXml(SITE_DESCRIPTION)}</description>`,
    '    <language>en-us</language>',
    `    <managingEditor>shubh.singh.dev@gmail.com (${escapeXml(SITE_AUTHOR)})</managingEditor>`,
    ...(newest ? [`    <lastBuildDate>${newest}</lastBuildDate>`, `    <pubDate>${newest}</pubDate>`] : []),
    ...items,
  ].join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
${channel}
  </channel>
</rss>
`;
}

export function buildRss(): void {
  const writing = loadWritingFrontmatter();
  fs.mkdirSync(distDir, { recursive: true });
  fs.writeFileSync(path.join(distDir, 'rss.xml'), renderRss(writing, feedBase()), 'utf8');
  console.log(`[rss] wrote ${writing.length} items`);
}
