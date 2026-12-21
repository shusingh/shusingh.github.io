import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/**
 * Serious and critical axe violations inside `selector` (the whole page when omitted), as "rule: targets" lines.
 * Finite animations (the page fading in, a hover easing) are allowed to finish first, so contrast is measured on
 * the settled page.
 */
export async function seriousViolations(page: Page, selector?: string): Promise<string[]> {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );
  const builder = new AxeBuilder({ page });
  if (selector) builder.include(selector);
  const { violations } = await builder.analyze();
  return violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`);
}

/** Fails on serious or critical accessibility violations inside `selector` (the whole page when omitted). */
export async function expectAccessible(page: Page, selector?: string): Promise<void> {
  expect(await seriousViolations(page, selector)).toEqual([]);
}
