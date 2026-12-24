import { expect, test, type Page } from './live';

/* The symbols a click pops out of the pointer (src/effects/pop.ts). */

const symbols = (page: Page) => page.locator('#pops > span');

/** Presses at a point and waits long enough for a burst to have started, but not to have ended. */
async function press(page: Page, x: number, y: number) {
  await page.mouse.click(x, y);
  await page.waitForTimeout(100);
}

test('a click pops symbols that clear themselves away', async ({ page }) => {
  await page.goto('/about');
  await page.mouse.click(20, 500);
  await expect(symbols(page).first()).toBeAttached();
  expect(await page.locator('#pops').getAttribute('aria-hidden')).toBe('true');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await expect(page.locator('#pops')).toHaveCount(0);
});

test('each symbol makes one continuous throw, without stopping on the way', async ({ page }) => {
  await page.goto('/about');
  await page.mouse.click(20, 500);
  await expect(symbols(page).first()).toBeAttached();
  // Together the symbols never come to rest: at any moment their average speed, in px per second, is well above a stop.
  const speeds = await symbols(page).evaluateAll((spans) => {
    const flights = spans.map((span) => span.getAnimations()[0]);
    flights.forEach((flight) => flight.pause());
    const places = (ms: number) => {
      flights.forEach((flight) => (flight.currentTime = ms));
      return spans.map((span) => new DOMMatrix(getComputedStyle(span).transform));
    };
    return Array.from({ length: 35 }, (_, i) => {
      const from = places(i * 20);
      const to = places(i * 20 + 10);
      return from.reduce((sum, m, k) => sum + Math.hypot(to[k].e - m.e, to[k].f - m.f), 0) / spans.length / 0.01;
    });
  });
  expect(Math.min(...speeds)).toBeGreaterThan(25);
});

test('links and dialogs keep working, with the burst on top', async ({ page }) => {
  await page.goto('/about');
  await page.getByRole('banner').getByRole('link', { name: 'Writing' }).click();
  await expect(page).toHaveURL(/\/writing$/);
  await expect(symbols(page).first()).toBeAttached();
  await expect(page.locator('#pops')).toHaveCount(0);
  await page.keyboard.press('Control+k');
  await page.locator('dialog[open]').getByRole('heading', { name: 'Topics', exact: true }).click();
  await expect(page.locator('dialog[open] #pops > span').first()).toBeAttached();
});

test('text fields, drags and the keyboard stay quiet', async ({ page }) => {
  await page.goto('/about');
  await page.mouse.move(300, 300);
  await page.mouse.down();
  await page.mouse.move(500, 340, { steps: 5 });
  await page.mouse.up();
  await page.waitForTimeout(100);
  await expect(symbols(page)).toHaveCount(0);
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox').click();
  await page.waitForTimeout(100);
  await expect(symbols(page)).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByRole('banner').getByRole('link', { name: 'Now' }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/now$/);
  await expect(symbols(page)).toHaveCount(0);
});

test('nothing pops for a visitor who prefers reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/about');
  await press(page, 20, 500);
  await expect(symbols(page)).toHaveCount(0);
});
