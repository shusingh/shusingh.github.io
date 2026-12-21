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
