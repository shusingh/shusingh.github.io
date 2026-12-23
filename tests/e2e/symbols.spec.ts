import { expect, test } from '@playwright/test';

test('hero keeps every form selectable and independent full-screen effects', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const field = page.locator('[data-pond]');
  const art = field.getByRole('img');
  const button = (name: string) => field.getByRole('button', { name, exact: true });
  await expect(field.locator('canvas')).toBeVisible();
  await expect(art).toHaveAttribute('aria-label', /knot/);
  await expect(button('Pause the animation')).toHaveCount(0);
  for (const name of ['nautilus', 'attractor', 'triangle', 'knot']) {
    await button('Next form').click();
    await expect(art).toHaveAttribute('aria-label', new RegExp(name));
  }
  await button('Full screen').click();
  for (const name of ['Erosion', 'Decode']) {
    await expect(button(name)).toHaveAttribute('aria-pressed', 'true');
    await button(name).click();
    await expect(art).toHaveAttribute('data-' + name.toLowerCase(), 'false');
  }
  await button('Exit full screen').click();
  await expect(button('Erosion')).toBeHidden();
  expect(errors).toEqual([]);
});

test('entry and shoreline switch to their own stills with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/projects/roundhouse');
  for (const selector of ['.miniature', '.panorama']) {
    const scene = page.locator(selector);
    await scene.scrollIntoViewIfNeeded();
    await expect(scene.locator('canvas')).toBeVisible();
    await scene.getByRole('button').click();
    await expect(scene).toHaveAttribute('data-paused', '');
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const selector of ['.miniature', '.panorama']) {
    const scene = page.locator(selector);
    await scene.scrollIntoViewIfNeeded();
    await expect(scene.locator('canvas')).toBeHidden();
    await expect(scene.locator('img')).toHaveAttribute('src', /\/(grain\/roundhouse|shore)\.webp$/);
    await expect
      .poll(() => scene.locator('img').evaluate((img) => (img as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
  }
});
