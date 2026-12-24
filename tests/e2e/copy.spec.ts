import { expect, test, type Page } from './live';

import { SITE } from '../../src/content/site';
import { expectAccessible } from './a11y';

/* The two copy buttons: the email address beside each way to write, and the link to a whole piece. */

const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
const announcer = (page: Page) => page.locator('[data-reading-announcer]');

/** Records what a page writes, since only Chromium lets a test read the real clipboard back. */
async function recordCopies(page: Page) {
  await page.addInitScript(() => {
    const written: string[] = [];
    Object.assign(window, { written });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: (text: string) => Promise.resolve(void written.push(text)) },
      configurable: true,
    });
  });
  return () => page.evaluate(() => (window as unknown as { written: string[] }).written);
}

async function refuseCopies(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) }, configurable: true });
  });
}

test.describe('copy email', () => {
  for (const [place, url, scope] of [
    ['the home page', '/', 'main'],
    ['the profile', '/overview', 'main'],
    ['the footer', '/writing', 'footer'],
  ]) {
    test(`${place} copies the address and says so without moving anything`, async ({ page }) => {
      const written = await recordCopies(page);
      await page.goto(url);
      const area = page.locator(scope);
      const button = area.getByRole('button', { name: 'Copy email address' });
      await button.scrollIntoViewIfNeeded();
      const before = (await button.boundingBox())!.width;
      await button.click();
      const done = area.getByRole('button', { name: 'Copied', exact: true });
      await expect(done).toBeVisible();
      expect(Math.abs((await done.boundingBox())!.width - before)).toBeLessThan(1);
      expect(await written()).toEqual([SITE.email]);
      await expect(announcer(page)).toHaveText('Email address copied.');
      await expect(button).toBeVisible({ timeout: 4000 });
    });
  }

  test('shows and selects the address when the clipboard is refused', async ({ page }) => {
    await refuseCopies(page);
    await page.goto('/');
    await page.locator('main').getByRole('button', { name: 'Copy email address' }).click();
    await expect.poll(() => page.evaluate(() => window.getSelection()?.toString())).toBe(SITE.email);
    await expect(announcer(page)).toHaveText(/selected instead/);
  });

  test('on a phone the hero keeps one line of actions, and the footer has the button', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('main').getByRole('button', { name: 'Copy email address' })).toBeHidden();
    await expect(page.locator('footer').getByRole('button', { name: 'Copy email address' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});

test.describe('copy link', () => {
  test('every kind of piece copies its own address, without the section the reader arrived by', async ({ page }) => {
    const written = await recordCopies(page);
    for (const path of ['/work/maverick-iq', '/projects/roundhouse', '/writing/four-queues-one-gpu']) {
      await page.goto(path === '/projects/roundhouse' ? `${path}?section=results` : path);
      await page.locator('article header').getByRole('button', { name: 'Copy link' }).click();
      await expect(page.locator('article header').getByRole('button', { name: 'Copied' })).toBeVisible();
      expect(await written()).toEqual([`${new URL(page.url()).origin}${path}`]);
      await expect(announcer(page)).toHaveText('Link to this page copied.');
    }
    await expectAccessible(page, 'article header');
  });

  test('a case study read as its overview is shared as its overview', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'Clipboard permissions are granted in Chromium only.');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/work/maverick-iq?view=overview');
    await page.getByRole('button', { name: 'Copy link' }).click();
    await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
    const link = await clipboard(page);
    expect(link).toBe(`${new URL(page.url()).origin}/work/maverick-iq?view=overview`);
    await page.goto(link);
    await expect(page.getByRole('heading', { name: 'In brief' })).toBeVisible();
  });

  test('points to the address bar when the clipboard is refused', async ({ page }) => {
    await refuseCopies(page);
    await page.goto('/writing/four-queues-one-gpu');
    await page.getByRole('button', { name: 'Copy link' }).click();
    await expect(page.getByRole('button', { name: 'Copy it from the address bar' })).toBeVisible();
    await expect(announcer(page)).toHaveText(/address bar/);
  });
});
