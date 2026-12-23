import { test as base } from '@playwright/test';

import type {} from '../../src/lib/early';

export { expect, type Page } from '@playwright/test';

/**
 * The usual `test`, for journeys that begin on a live page: opening or reloading one also waits for React to take it
 * over. What happens to input before that is covered in early-input.spec.ts.
 */
export const test = base.extend({
  page: async ({ page }, provide) => {
    const live = () => page.waitForFunction(() => !window.earlyInput);
    const goto = page.goto.bind(page);
    const reload = page.reload.bind(page);
    page.goto = async (url, options) => {
      const response = await goto(url, options);
      if (url !== 'about:blank') await live();
      return response;
    };
    page.reload = async (options) => {
      const response = await reload(options);
      await live();
      return response;
    };
    await provide(page);
  },
});
