import { expect, test } from '@playwright/test';

import { entries } from './content';

// Section links, search results and overviews jump to headings by the ids the build extracts from the MDX.
// Those must be exactly the ids rehype-slug gives the rendered headings.
test.describe('heading ids', () => {
  for (const entry of entries) {
    test(entry.route, async ({ page }) => {
      await page.goto(entry.route);
      await page.locator('h1').first().waitFor();
      const rendered = await page.$$eval('main [data-article-body] :is(h2, h3, h4)[id], main .layout-main :is(h2, h3, h4)[id]', (els) =>
        [...new Set(els.map((e) => e.id))],
      );
      for (const id of entry.headingIds) expect(rendered, `${entry.route} #${id}`).toContain(id);
    });
  }
});
