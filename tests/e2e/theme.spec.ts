import { expect, test, type Page } from '@playwright/test';

import { expectAccessible } from './a11y';
import { originalRoutes } from './content';

/* The light theme: choosing it, keeping it, and every page, image and canvas following it. */

const KEY = 'grain:v1:theme';
const toggle = (page: Page) => page.getByRole('banner').getByRole('button', { name: 'Light theme' });
const shown = (page: Page) => page.evaluate(() => document.documentElement.dataset.mode ?? 'dark');
const startLight = (page: Page) => page.addInitScript((key) => localStorage.setItem(key, '"light"'), KEY);

test('a first visit is dark whatever the system prefers; a choice holds across pages and reloads', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/projects');
  expect(await shown(page)).toBe('dark');
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false');
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
  expect(await shown(page)).toBe('light');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#e6eee8');
  await page.reload();
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('banner').getByRole('link', { name: 'Writing' }).click();
  await expect(page).toHaveURL(/\/writing$/);
  expect(await shown(page)).toBe('light');
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false');
  expect(await shown(page)).toBe('dark');
});

test('the stored theme and its artwork are in place before the code arrives', async ({ page }) => {
  await startLight(page);
  // Hold back the application, so only the static page and its inline scripts run.
  await page.route(/\/assets\/.*\.js$/, () => {});
  await page.goto('/projects/switchyard', { waitUntil: 'commit' });
  await expect(page.locator('h1')).toBeVisible();
  expect(await shown(page)).toBe('light');
  const sources = () => page.locator('img').evaluateAll((all) => all.map((i) => i.getAttribute('src') ?? '').filter((s) => /grain|diagrams|shore/.test(s)));
  await expect.poll(async () => (await sources()).length).toBeGreaterThan(1);
  expect((await sources()).filter((s) => !s.startsWith('/day/'))).toEqual([]);
});

test('stills, diagrams and the shoreline change with the theme, both ways', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/projects/switchyard');
  const themed = page.locator('img[src*="grain/"], img[src*="diagrams/"], img[src*="shore.webp"]');
  const day = () => themed.evaluateAll((all) => all.map((i) => i.getAttribute('src')!.startsWith('/day/')));
  expect((await day()).length).toBeGreaterThan(2);
  expect(await day()).not.toContain(true);
  await toggle(page).click();
  await expect.poll(day).not.toContain(false);
  await toggle(page).click();
  await expect.poll(day).not.toContain(true);
});

test('a paused hero is redrawn in the new colours', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const canvas = page.locator('[data-hero-art] canvas').first();
  // Mean brightness of the drawn symbols: pale by night, dark by day.
  const brightness = () =>
    canvas.evaluate((el: HTMLCanvasElement) => {
      const { data } = el.getContext('2d')!.getImageData(0, 0, el.width, el.height);
      let sum = 0,
        n = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] <= 200) continue;
        sum += data[i] + data[i + 1] + data[i + 2];
        n++;
      }
      return n ? sum / n / 3 : -1;
    });
  await expect.poll(brightness).toBeGreaterThan(0);
  const night = await brightness();
  await toggle(page).click();
  await expect.poll(async () => Math.abs((await brightness()) - night)).toBeGreaterThan(15);
  await toggle(page).click();
  await expect.poll(async () => Math.abs((await brightness()) - night)).toBeLessThan(2);
});

test('a choice made in another tab is followed', async ({ page, context }) => {
  await page.goto('/about');
  const other = await context.newPage();
  await other.goto('/now');
  await toggle(other).click();
  await expect.poll(() => shown(page)).toBe('light');
  await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
});

test('the light theme prints as ink on white paper', async ({ page }) => {
  await startLight(page);
  await page.goto('/resume');
  await page.emulateMedia({ media: 'print' });
  const colours = await page.evaluate(() => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()]);
  expect(colours).toEqual(['rgb(255, 255, 255)', '#111']);
});

test('the header keeps its controls apart on phones and tablets', async ({ page }) => {
  await page.goto('/now');
  const banner = page.getByRole('banner');
  for (const width of [320, 340, 359, 360, 389, 390, 414, 520, 521, 768, 860]) {
    await page.setViewportSize({ width, height: 700 });
    const boxes = await Promise.all(
      [banner.getByRole('link', { name: /home/i }), banner.getByRole('button', { name: 'Search' }), toggle(page), banner.getByRole('button', { name: 'Menu' })].map(async (l) => (await l.boundingBox())!),
    );
    boxes.slice(1).forEach((b, i) => expect(b.x - (boxes[i].x + boxes[i].width), `gap ${i + 1} at ${width}`).toBeGreaterThanOrEqual(i === 0 ? 8 : 4));
    expect(boxes[3].x + boxes[3].width, `menu inside at ${width}`).toBeLessThanOrEqual(width);
  }
});

test.describe('every page in light', () => {
  test.use({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
  for (const route of [...originalRoutes, '/overview', '/topics', '/topics/agentic-ai', '/topics?view=map', '/work/maverick-iq?view=overview', '/saved', '/not-a-page']) {
    test(route, async ({ page }) => {
      await startLight(page);
      const problems: string[] = [];
      page.on('pageerror', (e) => problems.push(e.message));
      page.on('response', (r) => {
        if (r.status() >= 400 && !r.url().endsWith('/not-a-page')) problems.push(`HTTP ${r.status()}: ${r.url()}`);
      });
      await page.goto(route, { waitUntil: 'networkidle' });
      expect(await shown(page)).toBe('light');
      await expectAccessible(page);
      expect(problems).toEqual([]);
    });
  }
});
