import { expect, test, type Page } from '@playwright/test';

test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 820 } });

const span = (page: Page) =>
  page.locator('#fireflies path').evaluate((el) => Math.round((el as SVGPathElement).getBBox().width));

test('angles bracket the link while the dot follows the mouse', async ({ page }) => {
  await page.goto('/');
  const button = page.getByRole('link', { name: 'See the work', exact: true });
  await expect(button).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const box = (await button.boundingBox())!;
  const cursor = page.locator('#fireflies');
  const dot = cursor.locator('circle');
  const x = Math.round(box.x + box.width / 2);
  const y = Math.round(box.y + box.height / 2);
  await page.mouse.move(x, y - 50);
  await expect(dot).toHaveCount(1);
  await expect.poll(() => span(page)).toBe(20);
  await page.mouse.move(x, y);
  await expect.poll(() => span(page)).toBe(Math.round(box.width + 20));
  await page.mouse.move(x + 25, y);
  await expect(dot).toHaveAttribute('cx', String(x + 25));
  await expect(dot).toHaveAttribute('cy', String(y));
  await page.mouse.move(x, y - 50);
  await expect.poll(() => span(page)).toBe(20);
  await page.getByRole('heading', { level: 1 }).hover();
  await expect(cursor).toHaveCount(0);
  await button.hover();
  await expect(cursor).toHaveCount(1);
  await page.mouse.down();
  await expect.poll(() => span(page)).toBe(Math.round(box.width + 14));
  await page.mouse.up();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(cursor).toHaveCount(0);
  await expect(button).not.toHaveCSS('cursor', 'none');
});

test('the pointer follows full-screen controls and yields to text inputs', async ({ page }) => {
  await page.goto('/');
  const field = page.locator('[data-pond]');
  await field.locator('canvas').waitFor();
  await field.getByRole('button', { name: 'Full screen' }).click();
  const decode = field.getByRole('button', { name: 'Decode' });
  await decode.hover();
  await expect.poll(() => span(page)).toBe(Math.round((await decode.boundingBox())!.width + 20));
  if (await page.evaluate(() => !!document.fullscreenElement)) await expect(field.locator('#fireflies')).toHaveCount(1);
  await field.getByRole('button', { name: 'Exit full screen' }).click();
  await page.getByRole('banner').getByRole('button', { name: 'Search' }).click();
  await page.locator('dialog[open] input').hover();
  await expect(page.locator('#fireflies')).toHaveCount(0);
});

test('the I-beam is limited to the text on each line, including after scrolling', async ({ page }) => {
  await page.goto('/');
  const intro = page.locator('#hero-title + p + p');
  await expect(intro).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const { text, blank, y } = await intro.evaluate((p) => {
    const range = document.createRange();
    range.selectNodeContents(p);
    const lines = Array.from(range.getClientRects());
    const line = lines[lines.length - 1];
    const end = p.getBoundingClientRect().right;
    if (end - line.right < 8) throw new Error('Expected space after the last line of the introduction');
    return { text: line.left + 6, blank: end - 4, y: line.top + line.height / 2 };
  });
  const cursor = page.locator('#fireflies');
  await page.mouse.move(blank, y);
  await expect(cursor).toHaveCount(1);
  await page.mouse.move(text, y);
  await expect(cursor).toHaveCount(0);
  await page.evaluate(() => window.scrollBy(0, 32));
  await expect(cursor).toHaveCount(1);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(cursor).toHaveCount(0);
});

test('article padding keeps the custom pointer', async ({ page }) => {
  await page.goto('/work/maverick-iq/');
  const top = page.locator('main article > .layout').first();
  await expect(top).toBeVisible();
  await top.hover({ position: { x: 10, y: 10 } });
  await expect(page.locator('#fireflies')).toHaveCount(1);
  await expect(top).toHaveCSS('cursor', 'none');
});
