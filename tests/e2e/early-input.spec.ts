import { expect, test, type Page } from '@playwright/test';

import type {} from '../../src/lib/early';

/*
 * The static page can be read and used before its code arrives. What the reader types or presses in that time must
 * take effect once the page is live. Every script is held back here until the reader has acted.
 */

/** Opens the static page with its scripts held back; the returned function lets them through. */
async function openHeld(page: Page, path: string, held = '**/assets/*.js') {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route(held, async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto(path, { waitUntil: 'commit' });
  await page.locator('footer').waitFor();
  return release;
}

const live = (page: Page) => page.waitForFunction(() => !window.earlyInput);
const searchButton = (page: Page) => page.getByRole('banner').getByRole('button', { name: 'Search' });
const siteSearch = (page: Page) => page.getByRole('combobox', { name: 'Search work, projects, essays' });

for (const [path, label] of [['/work', 'Search case studies'], ['/projects', 'Search projects'], ['/writing', 'Search essays']]) {
  test(`text typed early on ${path} filters the list, and typing carries on`, async ({ page }) => {
    const release = await openHeld(page, path);
    const box = page.getByRole('searchbox', { name: label });
    await box.click();
    await page.keyboard.type('red');
    release();
    await live(page);
    await page.keyboard.type('is');
    await expect(box).toHaveValue('redis');
    await expect(page).toHaveURL(new RegExp(`${path}\\?q=redis$`));
    await expect(page.getByRole('button', { name: 'Clear the search' })).toBeVisible();
  });
}

test('text typed early survives on a link that already has a filter, with the focus', async ({ page }) => {
  const release = await openHeld(page, '/writing?tag=agents');
  const box = page.getByRole('searchbox', { name: 'Search essays' });
  await box.click();
  await page.keyboard.type('que');
  release();
  await live(page);
  await expect(box).toBeFocused();
  await page.keyboard.type('ue');
  await expect(page).toHaveURL(/\/writing\?tag=agents&q=queue$/);
  await expect(box).toHaveValue('queue');
});

test('a filtered link keeps its static page up until the real one is ready', async ({ page }) => {
  const release = await openHeld(page, '/writing?tag=agents', '**/assets/WritingIndexPage-*.js');
  await page.waitForLoadState('load');
  await page.waitForTimeout(300);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText('Loading…')).toHaveCount(0);
  await searchButton(page).click();
  release();
  await expect(siteSearch(page)).toBeFocused();
  await expect(page).toHaveURL(/\/writing\?tag=agents$/);
});

test('filters chosen early apply', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const release = await openHeld(page, '/work');
  const technology = page.getByRole('combobox', { name: 'Technology' });
  const choice = await technology.locator('option').nth(1).getAttribute('value');
  await technology.selectOption(choice);
  await page.getByRole('group', { name: 'Order' }).getByRole('button').last().click();
  release();
  await live(page);
  await expect(technology).toHaveValue(choice ?? '');
  await expect.poll(() => new URL(page.url()).searchParams.get('tech')).toBe(choice);
  await expect.poll(() => new URL(page.url()).searchParams.get('sort')).not.toBeNull();
});

test('an early press of Search, or its shortcut, opens the search', async ({ page }) => {
  let release = await openHeld(page, '/work/maverick-iq');
  await searchButton(page).click();
  await searchButton(page).click();
  release();
  await expect(siteSearch(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(searchButton(page)).toBeFocused();

  await page.unrouteAll();
  release = await openHeld(page, '/projects/roundhouse');
  await page.keyboard.press('Control+k');
  release();
  await expect(siteSearch(page)).toBeFocused();
});

test('an early Save is kept, however often it was pressed', async ({ page }) => {
  const release = await openHeld(page, '/writing/four-queues-one-gpu');
  const save = page.locator('[data-save-toggle] button');
  await save.click();
  await save.click();
  release();
  await live(page);
  await expect(save).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => localStorage.getItem('grain:v1:saved'))).toContain('writing:four-queues-one-gpu');
});

test('a press while the code is arriving is applied once', async ({ page }) => {
  // The site's own code runs, but the article's is still on its way, so React cannot answer the press itself.
  const release = await openHeld(page, '/writing/four-queues-one-gpu', '**/assets/WritingDetailPage-*.js');
  await page.waitForLoadState('load');
  await page.waitForTimeout(300);
  const save = page.locator('[data-save-toggle] button');
  await save.click();
  release();
  await live(page);
  await expect(save).toHaveAttribute('aria-pressed', 'true');
});

test('the mobile menu opens after an early press', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const release = await openHeld(page, '/work');
  const menu = page.locator('[aria-controls="site-menu"]');
  await menu.click();
  release();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#site-menu')).toBeVisible();
});

test('a reader who has scrolled the static page stays there', async ({ page }) => {
  const release = await openHeld(page, '/writing/four-queues-one-gpu');
  await page.evaluate(() => window.scrollTo(0, 700));
  release();
  await live(page);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(600);
});
