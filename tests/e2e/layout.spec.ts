import { expect, test, type Page } from '@playwright/test';

/*
 * Where the site leaves the reader: a reload and Back from another site return to the same scroll position, and a
 * ?section= link lands its heading under the sticky header however the tab arrived there.
 */

const ESSAY = '/writing/typescript-at-the-api-boundary';
const headingTop = (page: Page, id: string) => page.evaluate((h) => Math.round(document.getElementById(h)!.getBoundingClientRect().top), id);
const readingLine = (page: Page) => page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop));

test.describe('scroll position', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('a reload through the redirect GitHub Pages adds keeps a page reached by a link in place', async ({ page }) => {
    await page.route(/\/writing\/[a-z0-9-]+$/, (route) => route.fulfill({ status: 301, headers: { location: `${new URL(route.request().url()).pathname}/` } }));
    await page.goto('/writing');
    await expect(page.locator('meta[name="robots"]')).toHaveCount(1);
    await page.locator('main section a[href^="/writing/"]').first().click();
    await expect(page.locator('[data-article-body]')).toBeVisible();
    await page.mouse.wheel(0, 1500);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(1500);
    await page.reload();
    await expect(page.locator('meta[name="robots"]')).toHaveCount(1);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(1500);
  });

  test('a reload returns to the same place', async ({ page }) => {
    await page.goto(ESSAY);
    await page.mouse.wheel(0, 3000);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(2900);
    const before = await page.evaluate(() => window.scrollY);
    await page.reload();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(before);
  });

  test('Back from another site returns to the same place', async ({ page }) => {
    await page.goto(ESSAY);
    await page.mouse.wheel(0, 2400);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(2300);
    const before = await page.evaluate(() => window.scrollY);
    await page.goto('about:blank');
    await page.goBack();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(before);
  });
});

test.describe('section links', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  const cases = [
    ['/work/maverick-iq', 'tradeoffs-and-limitations'],
    ['/projects/roundhouse', 'design-decisions'],
    ['/writing/hld-cross-team-review', 'the-doc-is-software'],
  ] as const;

  for (const [path, id] of cases) {
    test(`${path}?section=${id} lands under the header in a fresh tab and in one that has shown another page`, async ({ page, context }) => {
      await page.goto(`${path}?section=${id}`);
      const line = await readingLine(page);
      await expect.poll(() => headingTop(page, id), { timeout: 10_000 }).toBe(line);

      const warm = await context.newPage();
      await warm.goto('/writing');
      await warm.goto(`${path}?section=${id}`);
      await expect.poll(() => headingTop(warm, id), { timeout: 10_000 }).toBe(line);
      // It stays there once the page has settled.
      await warm.waitForTimeout(1500);
      expect(await headingTop(warm, id)).toBe(line);
    });
  }
});

test('an address opened afresh starts in its own place, and a reload or Back keeps the old one', async ({ page }) => {
  const y = () => page.evaluate(() => window.scrollY);
  const scrollTo = async (top: number) => {
    // Positions are recorded only once React has taken the page over.
    await page.waitForFunction(() => !window.earlyInput);
    await expect.poll(() => page.evaluate((t) => { window.scrollTo(0, t); return window.scrollY; }, top)).toBe(top);
    // Positions are written 400 ms after the last scroll, or as the page is left.
    await page.waitForTimeout(500);
  };
  await page.goto('/about');
  await scrollTo(900);
  await page.goto('/projects/switchyard');
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
  expect(await y()).toBe(0);
  await scrollTo(600);
  await page.reload();
  await expect.poll(y).toBe(600);
  await page.goBack();
  await expect(page).toHaveURL(/\/about$/);
  await expect.poll(y).toBe(900);
  await page.goto('/about');
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
  // A shared section link still goes to its section.
  await page.goto('/work/maverick-iq?section=tradeoffs-and-limitations');
  await expect(page.locator('#tradeoffs-and-limitations')).toBeInViewport();
});

test('the name gathering on a first visit never widens the page on a phone', async ({ browser, baseURL, browserName }) => {
  test.skip(browserName !== 'chromium', 'Phone viewports are emulated in Chromium only.');
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  try {
    const page = await context.newPage();
    await page.addInitScript(() => {
      const seen = { gathered: false, width: 0, menu: 0 };
      Object.assign(window, { seen });
      const look = () => {
        if (document.querySelector('canvas.gather')) seen.gathered = true;
        seen.width = Math.max(seen.width, document.body ? document.documentElement.scrollWidth : 0);
        seen.menu = Math.max(seen.menu, document.querySelector('header [aria-controls="site-menu"]')?.getBoundingClientRect().right ?? 0);
        requestAnimationFrame(look);
      };
      document.addEventListener('DOMContentLoaded', look);
    });
    await page.goto('/');
    const seen = () => page.evaluate(() => (window as unknown as { seen: { gathered: boolean; width: number; menu: number } }).seen);
    await expect.poll(async () => (await seen()).gathered).toBe(true);
    await expect(page.locator('canvas.gather')).toHaveCount(0);
    const { width, menu } = await seen();
    expect(width).toBe(390);
    expect(menu).toBeLessThanOrEqual(390);
  } finally {
    await context.close();
  }
});

test('large text keeps navigation and contribution tables within the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const url of ['/projects', '/topics/agentic-ai']) {
    await page.goto(url);
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    const header = page.getByRole('banner');
    await expect(header.getByRole('button', { name: 'Search' })).toBeInViewport({ ratio: 1 });
    await expect(header.getByRole('button', { name: 'Menu' })).toBeInViewport({ ratio: 1 });
    await expect(page.locator('main table').first()).toBeVisible();
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    }
    await page.setViewportSize({ width: 1280, height: 800 });
  }
});

test('the static error page provides a way home without scripts', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  try {
    await page.goto('/404.html');
    const home = page.getByRole('link', { name: 'Return to the homepage' });
    await expect(home).toHaveAttribute('href', '/');
    await expect(home).toBeVisible();
  } finally {
    await page.close();
  }
});
