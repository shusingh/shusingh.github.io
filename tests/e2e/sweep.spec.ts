import { expect, test } from '@playwright/test';

import { expectAccessible } from './a11y';
import { originalRoutes } from './content';

/*
 * Every route at five widths: no console errors, no failed requests, no horizontal overflow, one h1, and
 * (at 390 and 1440 px) no serious or critical accessibility violations. Motion is reduced so the checks
 * see settled pages; the hero still renders its still form.
 */

const TOPICS = ['agentic-ai', 'distributed-systems', 'ai-infrastructure', 'retrieval-systems', 'developer-tooling', 'system-design', 'security-and-isolation', 'observability'];
const routes = [...originalRoutes, '/overview', '/topics', ...TOPICS.map((t) => `/topics/${t}`), '/saved', '/not-a-page'];
const WIDTHS = [320, 390, 720, 1024, 1440];
const AXE_WIDTHS = new Set([390, 1440]);

test.use({ reducedMotion: 'reduce' });

for (const width of WIDTHS) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });
    for (const route of routes) {
      test(route, async ({ page }) => {
        const problems: string[] = [];
        page.on('console', (m) => {
          if (m.type() === 'error') problems.push(`console: ${m.text()}`);
        });
        page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
        page.on('requestfailed', (r) => problems.push(`failed request: ${r.url()} ${r.failure()?.errorText ?? ''}`));
        page.on('response', (r) => {
          // The unknown route is expected to answer 404 from the static host; everything else must load.
          if (r.status() >= 400 && !(route === '/not-a-page' && r.url().endsWith('/not-a-page'))) problems.push(`HTTP ${r.status()}: ${r.url()}`);
        });
        await page.goto(route, { waitUntil: 'networkidle' });
        await expect(page.locator('h1')).toHaveCount(1);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, 'horizontal overflow in px').toBeLessThanOrEqual(1);
        if (AXE_WIDTHS.has(width)) {
          await expectAccessible(page);
        }
        expect(problems).toEqual([]);
      });
    }
  });
}
