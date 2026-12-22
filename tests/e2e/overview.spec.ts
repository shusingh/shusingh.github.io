import { expect, test } from '@playwright/test';

test.describe('static delivery', () => {
  test.use({ javaScriptEnabled: false });

  test('profile, resume and article bodies are available without scripts', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Profile' }).click();
    await expect(page.locator('main h1')).toHaveText('Shubham Singh');
    await expect(page.locator('main a[href^="/work/"]')).toHaveCount(4);
    await expect(page.locator('main a[href^="/projects/"]')).toHaveCount(3);
    await expect(page.locator('main a[download]')).toHaveAttribute('href', '/Shubham_Resume.pdf');
    await page.getByText('Read online', { exact: true }).click();
    await expect(page.locator('main #projects')).toContainText('Switchyard');
    await page.locator('main #projects a').first().click();
    await expect(page.locator('[data-article-body]')).toContainText('241 ms');
    await page.goto('/work/maverick-iq/');
    await expect(page.locator('[data-article-body]')).toContainText('A model can invent a provision');
  });
});

test.describe('mobile priorities', () => {
  test.use({ viewport: { width: 375, height: 667 }, hasTouch: true, reducedMotion: 'reduce' });

  test('the main actions, outcome and quick read fit on the first screen', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    for (const name of ['See the work', 'Profile', 'Get in touch']) {
      await expect(page.locator('main').getByRole('link', { name, exact: true })).toBeInViewport({ ratio: 1 });
    }
    await page.goto('/work/maverick-iq/');
    await expect(page.locator('main .entry-copy').getByText('90%', { exact: false }).last()).toBeInViewport();
    await expect(page.getByRole('link', { name: 'Overview', exact: true })).toBeInViewport({ ratio: 1 });
  });

  for (const path of ['work', 'projects', 'writing']) {
    test(`${path} starts with visible content and expandable filters`, async ({ page }) => {
      await page.goto('/' + path);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('main :is(h2,h3) a').first()).toBeInViewport({ ratio: 1 });
      const filters = page.getByRole('button', { name: 'Filters', exact: true });
      await expect(filters).toHaveAttribute('aria-expanded', 'false');
      await filters.tap();
      await expect(page.locator('[data-filter-panel]')).toBeVisible();
      await filters.tap();
      await expect(page.locator('[data-filter-panel]')).toBeHidden();
    });
  }
});
