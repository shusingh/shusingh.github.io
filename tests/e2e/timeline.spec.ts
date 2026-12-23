import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { expect, test, type Page } from '@playwright/test';

import { milestones } from '../../src/data/timeline';
import { seriousViolations } from './a11y';
import { entries } from './content';

const projectFile = (slug: string) => fileURLToPath(new URL(`../../content/projects/${slug}.mdx`, import.meta.url));
const count = {
  all: entries.length + milestones.length,
  roles: milestones.length,
  caseStudies: entries.filter((e) => e.kind === 'work').length,
  essays: entries.filter((e) => e.kind === 'writing').length,
  contributions: entries.filter((e) => e.kind === 'projects' && /^kind:\s*"?contribution"?\s*$/m.test(readFileSync(projectFile(e.slug), 'utf8'))).length,
};

/** Serious or critical accessibility violations inside the given part of the page. */

const timeline = (page: Page) => page.locator('#timeline');
const events = (page: Page) => timeline(page).locator('ol > li');

test.describe('About timeline', () => {
  test('a recruiter filters to roles and education and follows a milestone to the résumé', async ({ page }) => {
    await page.goto('/about');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Shubham Singh');
    await expect(page.getByRole('img', { name: /Shubham Singh/ })).toBeVisible();

    expect(await seriousViolations(page, 'main')).toEqual([]);
    await page.getByRole('link', { name: 'Timeline, year by year' }).click();
    await expect(page.getByRole('heading', { name: 'Timeline', level: 2 })).toBeInViewport();

    await timeline(page).getByRole('button', { name: 'Roles and education' }).click();
    await expect(page).toHaveURL(/\/about\?timeline=roles$/);
    await expect(timeline(page).getByRole('button', { name: 'Roles and education' })).toHaveAttribute('aria-pressed', 'true');
    await expect(events(page)).toHaveCount(count.roles);
    await expect(timeline(page).getByText(`${count.roles} of ${count.all} events`)).toBeVisible();
    // Choosing a filter keeps the reader at the timeline.
    await expect(page.getByRole('heading', { name: 'Timeline', level: 2 })).toBeInViewport();
    expect(await seriousViolations(page, '#timeline')).toEqual([]);

    const role = events(page).filter({ hasText: 'SDE II, Amazon' });
    await expect(role.locator('time').first()).toHaveAttribute('datetime', '2025-10');
    await expect(role).toContainText('Oct 2025 to present');
    await role.getByRole('link', { name: /SDE II, Amazon/ }).click();
    await expect(page).toHaveURL(/\/resume#experience$/);
    await expect(page.locator('#experience').getByRole('heading', { name: 'Experience', level: 2 })).toBeInViewport();

    await page.goBack();
    await expect(page).toHaveURL(/\/about\?timeline=roles$/);
    await expect(events(page)).toHaveCount(count.roles);
  });

  test('the education milestone lands on the résumé education section', async ({ page }) => {
    await page.goto('/about?timeline=roles');
    await events(page).filter({ hasText: 'Indiana University' }).getByRole('link').click();
    await expect(page).toHaveURL(/\/resume#education$/);
    await expect(page.locator('#education')).toBeInViewport();
  });

  test('an essay event reaches the essay, with its published day', async ({ page }) => {
    await page.goto('/about?timeline=essays');
    const first = events(page).first();
    await expect(first).toContainText('Published');
    await expect(first.locator('time')).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}$/);
    const link = first.getByRole('link').first();
    const title = (await link.textContent())!.trim();
    const href = await link.getAttribute('href');
    expect(href).toMatch(/^\/writing\/[a-z0-9-]+$/);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  });

  test('projects show only a year and contributions link to their public pull request', async ({ page }) => {
    await page.goto('/about?timeline=open-source');
    expect(count.contributions).toBeGreaterThan(0);
    await expect(events(page)).toHaveCount(count.contributions);
    for (const item of await events(page).all()) {
      await expect(item.locator('time')).toHaveAttribute('datetime', /^\d{4}$/);
      await expect(item.getByRole('link', { name: /Pull request/ })).toHaveAttribute('href', /^https:\/\/github\.com\/.+\/pull\/\d+$/);
      await expect(item.getByRole('link').first()).toHaveAttribute('href', /^\/projects\//);
    }
    await timeline(page).getByRole('button', { name: 'Projects' }).click();
    await expect(page).toHaveURL(/\?timeline=projects$/);
    for (const time of await timeline(page).locator('time').all()) await expect(time).toHaveAttribute('datetime', /^\d{4}$/);
    expect(await seriousViolations(page, '#timeline')).toEqual([]);
  });

  test('an unknown filter falls back to All', async ({ page }) => {
    await page.goto('/about?timeline=%3Cscript%3E');
    await expect(timeline(page).getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(timeline(page).getByText(`${count.all} events`, { exact: true })).toBeVisible();
    await timeline(page).getByRole('button', { name: 'Case studies' }).click();
    await expect(page).toHaveURL(/\?timeline=case-studies$/);
    await expect(events(page)).toHaveCount(count.caseStudies);
    await timeline(page).getByRole('button', { name: 'All', exact: true }).click();
    await expect(page).toHaveURL(/\/about$/);
  });

  test('one short line sits above the filters, and the notes on dates follow the list', async ({ page }) => {
    await page.goto('/about');
    const intro = timeline(page).getByText('Newest first.', { exact: true });
    const note = timeline(page).getByText(/^A case study shows the month its article carries, not when the work happened\. Projects carry only a year/);
    const filters = timeline(page).getByRole('group', { name: 'Show' });
    const [i, f, n, last] = [await intro.boundingBox(), await filters.boundingBox(), await note.boundingBox(), await events(page).last().boundingBox()];
    expect(i!.y).toBeLessThan(f!.y);
    expect(n!.y).toBeGreaterThan(last!.y + last!.height);
  });

  test('a dense year opens fully on request and moves focus to the first revealed event', async ({ page }) => {
    await page.goto('/about');
    const year = timeline(page).locator('section').filter({ has: page.getByRole('heading', { name: '2026', level: 3 }) });
    await expect(year.locator('li')).toHaveCount(6);
    const more = year.getByRole('button', { name: /^Show all \d+ in 2026$/ });
    const total = Number((await more.textContent())!.match(/\d+/)![0]);
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await more.focus();
    await page.keyboard.press('Enter');
    await expect(year.locator('li')).toHaveCount(total);
    await expect(year.locator('li').nth(6).getByRole('link').first()).toBeFocused();
    const fewer = year.getByRole('button', { name: 'Show fewer' });
    await expect(fewer).toHaveAttribute('aria-expanded', 'true');
    expect(await seriousViolations(page, '#timeline')).toEqual([]);
    await fewer.focus();
    await page.keyboard.press('Enter');
    await expect(year.locator('li')).toHaveCount(6);
    await expect(more).toBeFocused();
    await expect(more).toBeInViewport();
  });

  test('Back and a reload keep an opened year open and the reader in place', async ({ page }) => {
    await page.goto('/about');
    const year = timeline(page).locator('section').filter({ has: page.getByRole('heading', { name: '2026', level: 3 }) });
    await year.getByRole('button', { name: /^Show all \d+ in 2026$/ }).click();
    await expect(year.getByRole('button', { name: 'Show fewer' })).toBeVisible();
    const last = year.locator('li').last().locator('a[href^="/"]').first();
    await last.scrollIntoViewIfNeeded();
    const y = await page.evaluate(() => window.scrollY);
    // The position is written a moment after the scroll.
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem('grain:v1:scroll'))).toContain(`,${Math.floor(y)}`);
    await last.click();
    await expect(page).not.toHaveURL(/\/about/);
    await page.goBack();
    await expect(last).toBeInViewport();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(y);
    await page.reload();
    await expect(last).toBeInViewport();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(y);
    await year.getByRole('button', { name: 'Show fewer' }).click();
    await expect(year.locator('li')).toHaveCount(6);
  });

  test('fits a 320 pixel screen without sideways scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto('/about');
    await timeline(page).getByRole('button', { name: /^Show all \d+ in 2026$/ }).click();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    for (const link of await events(page).getByRole('link').all()) {
      const box = (await link.boundingBox())!;
      expect(box.x + box.width, await link.textContent()).toBeLessThanOrEqual(320);
    }
    expect(await seriousViolations(page, '#timeline')).toEqual([]);
  });
});

test.describe('RSS', () => {
  test('the feed parses as XML and an item reaches the intended essay', async ({ page }) => {
    const response = await page.request.get('/rss.xml');
    expect(response.ok()).toBe(true);
    const xml = await response.text();
    await page.goto('/about');
    const feed = await page.evaluate((source) => {
      const doc = new DOMParser().parseFromString(source, 'application/xml');
      const text = (el: Element, tag: string) => el.getElementsByTagName(tag)[0]?.textContent ?? '';
      const channel = doc.getElementsByTagName('channel')[0];
      return {
        error: doc.getElementsByTagName('parsererror').length > 0,
        root: doc.documentElement.nodeName,
        version: doc.documentElement.getAttribute('version'),
        channelLink: channel ? text(channel, 'link') : '',
        self: doc.getElementsByTagNameNS('http://www.w3.org/2005/Atom', 'link')[0]?.getAttribute('href'),
        lastBuildDate: channel ? text(channel, 'lastBuildDate') : '',
        items: [...doc.getElementsByTagName('item')].map((item) => ({
          title: text(item, 'title'),
          link: text(item, 'link'),
          guid: text(item, 'guid'),
          pubDate: text(item, 'pubDate'),
        })),
      };
    }, xml);
    expect(feed.error).toBe(false);
    expect(feed).toMatchObject({ root: 'rss', version: '2.0', channelLink: 'https://shusingh.github.io/writing', self: 'https://shusingh.github.io/rss.xml' });
    expect(feed.items).toHaveLength(count.essays);
    expect(new Set(feed.items.map((i) => i.guid)).size).toBe(count.essays);
    for (const item of feed.items) expect(item.guid).toBe(item.link);
    const times = feed.items.map((i) => Date.parse(i.pubDate));
    expect(times.every(Number.isFinite)).toBe(true);
    expect(times).toEqual([...times].sort((a, b) => b - a));
    expect(feed.lastBuildDate).toBe(feed.items[0].pubDate);

    const item = feed.items[1];
    await page.goto(new URL(item.link).pathname);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(item.title);
  });

  test('the footer offers the feed quietly and says how to subscribe', async ({ page }) => {
    await page.goto('/writing');
    const link = page.locator('footer').getByRole('link', { name: /^RSS/ });
    await expect(link).toHaveAttribute('href', '/rss.xml');
    await expect(link).toHaveAttribute('title', /https:\/\/shusingh\.github\.io\/rss\.xml/);
    await expect(page.locator('head link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute('href', '/rss.xml');
    expect(await seriousViolations(page, 'footer')).toEqual([]);
  });
});
