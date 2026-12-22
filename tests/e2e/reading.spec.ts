import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { expect, test, type Page } from '@playwright/test';

import { caseOverviews } from '../../src/data/overviews';
import { expectAccessible } from './a11y';
import { entries } from './content';

// Quick-read overviews and the reading tools of the detail pages: section links, Copy on code, the figure
// viewer, focus mode, resume and print.

const ASPECTS = ['Problem', 'Responsibility', 'Decision', 'Trade-off', 'Outcome'];
// Rendered PDFs go with the other test output (test-results/ is ignored by git).
const shots = fileURLToPath(new URL('../../test-results/reading-pdf/', import.meta.url));

/** The code blocks of an MDX file, exactly as written between their fences. */
function mdxCodeBlocks(file: string): string[] {
  const raw = readFileSync(fileURLToPath(new URL(`../../content/${file}`, import.meta.url)), 'utf8');
  return [...raw.matchAll(/^```[^\n]*\n([\s\S]*?)\n```$/gm)].map((m) => m[1]);
}

/** Distance from the top of the window to the element, in px. */
const topOf = (page: Page, selector: string) => page.locator(selector).evaluate((el) => el.getBoundingClientRect().top);
const readingLine = (page: Page) => page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop));

test.describe('case study overviews', () => {
  for (const overview of caseOverviews) {
    const slug = overview.id.slice('work:'.length);
    const route = `/work/${slug}`;

    test(`${route} in both views`, async ({ page }) => {
      await page.goto(route);
      const title = await page.locator('h1').textContent();
      const views = page.getByRole('group', { name: 'Read as' });
      await expect(views.getByRole('link', { name: 'Full case study' })).toHaveAttribute('aria-current', 'true');
      await expect(page.locator('[data-article-body] h2[id]').first()).toBeVisible();
      const contents = page.locator('aside nav[aria-label="Contents"]');
      await expect(contents).toBeVisible();

      await views.getByRole('link', { name: 'Overview' }).click();
      await expect(page).toHaveURL(`${route}?view=overview`);
      await expect(views.getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'true');
      await expect(views.getByRole('link', { name: 'Full case study' })).not.toHaveAttribute('aria-current');
      // Title, facts and artwork stay; the body is the overview, word for word from the dataset.
      await expect(page.locator('h1')).toHaveText(title ?? '');
      await expect(page.locator('dl[class*="facts"]')).toBeVisible();
      const body = page.locator('[data-article-body]');
      await expect(body).toHaveCount(1);
      await expect(body.locator('dt')).toHaveText(ASPECTS);
      await expect(body.locator('dd')).toHaveText(overview.points.map((p) => p.text));
      // Only what is visible: no Contents rail for the overview, no article headings or section links left behind.
      await expect(contents).toHaveCount(0);
      await expect(page.locator('main [data-section-link]')).toHaveCount(0);
      for (const jump of overview.jumps) {
        await expect(body.getByRole('link', { name: jump.label })).toHaveAttribute('href', `${route}?section=${jump.section}`);
      }
      await expect(body.getByRole('link', { name: 'Read the full case study' })).toHaveAttribute('href', route);
      await expectAccessible(page, 'article');

      // A shared overview address opens the overview; the full article returns from its link.
      await page.goto(`${route}?view=overview`);
      await expect(page.locator('[data-article-body] dt')).toHaveText(ASPECTS);
      await page.getByRole('link', { name: 'Read the full case study' }).click();
      await expect(page).toHaveURL(route);
      // The link went away with the overview; focus lands on the view switch, not the page body.
      await expect(page.getByRole('link', { name: 'Full case study', exact: true })).toBeFocused();
      await expect(page.locator('[data-article-body] h2[id]').first()).toBeVisible();
      await expect(contents).toBeVisible();
    });
  }

  test('an overview jump lands on its section of the full article', async ({ page }) => {
    const overview = caseOverviews.find((o) => o.id === 'work:disco-ta')!;
    const jump = overview.jumps[2];
    await page.goto('/work/disco-ta?view=overview');
    await page.getByRole('link', { name: jump.label }).click();
    await expect(page).toHaveURL(`/work/disco-ta?section=${jump.section}`);
    const heading = page.locator(`[data-article-body] [id="${jump.section}"]`);
    await expect(heading).toBeFocused();
    const line = await readingLine(page);
    await expect.poll(async () => Math.abs((await topOf(page, `[id="${jump.section}"]`)) - line)).toBeLessThan(4);
  });

  test('a section link wins over the overview', async ({ page }) => {
    await page.goto('/work/eu-dsa-pipeline?view=overview&section=the-results');
    await expect(page.locator('[data-article-body] #the-results')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Full case study' })).toHaveAttribute('aria-current', 'true');
  });

  test('an overview visit never records a reading position', async ({ page }) => {
    await page.goto('/work/maverick-iq?view=overview');
    await page.waitForTimeout(4500);
    await page.mouse.wheel(0, 4000);
    await page.waitForTimeout(500);
    await page.goto('/work');
    const stored = await page.evaluate(() => localStorage.getItem('grain:v1:positions'));
    expect(stored === null || !stored.includes('work:maverick-iq')).toBe(true);
  });
});

test.describe('section links', () => {
  test('an engineer copies a link to a Roundhouse section and opens it in a new page', async ({ page, context, browserName }) => {
    if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/projects/roundhouse');
    const heading = page.locator('[data-article-body] h2#what-went-wrong-and-what-it-taught-me');
    // The heading is announced by its own words; the mark beside it is named after the section.
    await expect(heading).toHaveAccessibleName('What went wrong, and what it taught me');
    const mark = page.getByRole('link', { name: 'Link to section: What went wrong, and what it taught me', exact: true });
    await expect(mark).toHaveAttribute('href', '/projects/roundhouse?section=what-went-wrong-and-what-it-taught-me');
    await heading.hover();
    await mark.click();
    await expect(page).toHaveURL('/projects/roundhouse?section=what-went-wrong-and-what-it-taught-me');
    const line = await readingLine(page);
    await expect.poll(async () => Math.abs((await topOf(page, '#what-went-wrong-and-what-it-taught-me')) - line)).toBeLessThan(4);
    await expect(page.locator('[data-reading-announcer]')).toHaveText(/Link to this section copied|address bar/);
    // The Contents rail follows the reader to that section.
    await expect(page.locator('aside nav a[aria-current="location"]')).toHaveText(/What went wrong/);

    let copied = `${new URL(page.url()).origin}/projects/roundhouse?section=what-went-wrong-and-what-it-taught-me`;
    if (browserName === 'chromium') {
      copied = await page.evaluate(() => navigator.clipboard.readText());
      expect(copied).toBe(`${new URL(page.url()).origin}/projects/roundhouse?section=what-went-wrong-and-what-it-taught-me`);
    }
    const fresh = await context.newPage();
    await fresh.goto(copied);
    await expect.poll(async () => Math.abs((await topOf(fresh, '#what-went-wrong-and-what-it-taught-me')) - line)).toBeLessThan(4);
    await expect(fresh.locator('aside nav a[aria-current="location"]')).toHaveText(/What went wrong/);
  });

  test('a link mark followed from the keyboard keeps focus', async ({ page }) => {
    await page.goto('/projects/roundhouse');
    const mark = page.getByRole('link', { name: 'Link to section: Results', exact: true });
    await mark.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/projects/roundhouse?section=results');
    await expect(mark).toBeFocused();
  });

  test('Back after following a section link returns to where the reader was', async ({ page }) => {
    await page.goto('/projects/roundhouse?section=requirements');
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
    await page.waitForTimeout(300);
    const before = await page.evaluate(() => window.scrollY);
    // Clicked in the page, so the test runner does not scroll it into view first (which would move "before").
    await page.locator('[data-section-heading]:has(> #design-decisions) > [data-section-link]').evaluate((el: HTMLElement) => el.click());
    await expect(page).toHaveURL('/projects/roundhouse?section=design-decisions');
    await page.goBack();
    await expect(page).toHaveURL('/projects/roundhouse?section=requirements');
    await page.waitForTimeout(800);
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - before)).toBeLessThan(4);
  });

  test('every article heading has one link mark beside it, named after it, and a unique id', async ({ page }) => {
    for (const route of ['/projects/roundhouse', '/writing/typescript-at-the-api-boundary', '/work/zero-touch']) {
      await page.goto(route);
      const ids = await page.$$eval('[data-article-body] :is(h2, h3)', (els) => els.map((e) => e.id));
      expect(ids.every(Boolean)).toBe(true);
      expect(new Set(ids).size).toBe(ids.length);
      expect(await page.locator('[data-article-body] [data-section-heading] > :is(h2, h3) + [data-section-link]').count()).toBe(ids.length);
      // The mark is the heading's sibling, never inside it, so headings are announced without it.
      expect(await page.locator('[data-article-body] :is(h2, h3) [data-section-link]').count()).toBe(0);
      const names = await page.$$eval('[data-article-body] [data-section-link]', (els) => els.map((e) => e.getAttribute('aria-label')));
      const texts = await page.$$eval('[data-article-body] :is(h2, h3)', (els) => els.map((e) => `Link to section: ${e.textContent}`));
      expect(names).toEqual(texts);
      // The link mark is not part of the heading's text (the Contents rail reads it).
      const entry = entries.find((e) => e.route === route)!;
      for (const id of entry.headingIds) expect(ids).toContain(id);
    }
  });
});

test.describe('copy code', () => {
  const file = 'writing/typescript-at-the-api-boundary.mdx';
  const route = '/writing/typescript-at-the-api-boundary';

  test('copies each block exactly as written', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'Clipboard permissions are granted in Chromium only; Firefox runs the fallback test.');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(route);
    const blocks = mdxCodeBlocks(file);
    const buttons = page.locator('[data-article-body] button', { hasText: 'Copy' });
    await expect(buttons).toHaveCount(blocks.length);
    for (const [i, expected] of blocks.entries()) {
      const button = buttons.nth(i);
      await button.click();
      await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(expected);
      await expect(page.locator('[data-reading-announcer]')).toHaveText('Code copied to the clipboard.');
      await expect(page.getByRole('button', { name: 'Copied' })).toHaveCount(0, { timeout: 4000 });
    }
    // The block still scrolls sideways; the button stays outside the scroller.
    const pre = page.locator('[data-article-body] pre').first();
    expect(await pre.evaluate((el) => getComputedStyle(el).overflowX)).toBe('auto');
    expect(await pre.locator('button').count()).toBe(0);
  });

  test('on a phone, no first line runs under Copy, and each scrolling block has its own name', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(route);
    const blocks = page.locator('[data-article-body] pre');
    // Font metrics differ by platform. Every overflowing block must be a labelled region.
    await page.evaluate(() => document.fonts.ready);
    await expect.poll(() => blocks.evaluateAll((nodes) => nodes.filter((el) =>
      (el.scrollWidth > el.clientWidth + 1) !== (el.getAttribute('role') === 'region')
    ).length)).toBe(0);
    for (let i = 0; i < (await blocks.count()); i += 1) {
      const pre = blocks.nth(i);
      const button = (await pre.locator('xpath=..').getByRole('button').boundingBox())!;
      // The top of the first line of code, measured on its first character.
      const firstLine = await pre.evaluate((el) => {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const at = node.textContent!.search(/\S/);
          if (at < 0) continue;
          const range = document.createRange();
          range.setStart(node, at);
          range.setEnd(node, at + 1);
          return range.getBoundingClientRect().top;
        }
        return Infinity;
      });
      expect(firstLine).toBeGreaterThanOrEqual(button.y + button.height);
    }
    const names = await page.$$eval('[data-article-body] pre[role="region"]', (els) => els.map((e) => e.getAttribute('aria-label')));
    expect(names.length).toBeGreaterThan(1);
    expect(new Set(names).size).toBe(names.length);
    expect(names[0]).toMatch(/^Code, TypeScript, (in .+, )?scrolls sideways$/);
    expect(names.some((name) => / in .+, scrolls sideways$/.test(name ?? ''))).toBe(true);
  });

  test('selects the code when the clipboard is refused', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) }, configurable: true });
    });
    await page.goto(route);
    const expected = mdxCodeBlocks(file)[1];
    await page.locator('[data-article-body] button', { hasText: 'Copy' }).nth(1).click();
    await expect(page.getByRole('button', { name: 'Selected' })).toBeVisible();
    const selected = (await page.evaluate(() => window.getSelection()?.toString())) ?? '';
    expect(selected.replace(/\n$/, '')).toBe(expected);
    await expect(page.locator('[data-reading-announcer]')).toHaveText(/selected instead/);
  });
});

test.describe('figure viewer', () => {
  test('opens a raster figure with zoom, pan, Escape and focus restored', async ({ page }) => {
    await page.goto('/projects/roundhouse');
    const open = page.getByRole('button', { name: /^Expand figure: Roundhouse architecture/ });
    await open.click();
    const dialog = page.getByRole('dialog', { name: 'Figure viewer' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused();
    await expect(dialog.getByText('Fig. 1. The create and exec path')).toBeVisible();
    await expect(dialog.getByText(/^Description/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.hasAttribute('data-figure-open'))).toBe(true);
    await expectAccessible(page, 'dialog');

    const canvas = dialog.locator('[style*="scale"]');
    const scale = async () => Number((await canvas.getAttribute('style'))?.match(/scale\(([\d.]+)\)/)?.[1]);
    const opening = await scale();
    for (let i = 0; i < 4; i += 1) await dialog.getByRole('button', { name: 'Zoom in' }).click();
    expect(await scale()).toBeGreaterThan(opening * 3.8);
    // Keyboard pan once zoomed.
    await dialog.locator('[role="group"]').focus();
    const before = await canvas.getAttribute('style');
    await page.keyboard.press('ArrowRight');
    expect(await canvas.getAttribute('style')).not.toBe(before);
    // Pointer drag pans too.
    const box = (await dialog.locator('[role="group"]').boundingBox())!;
    const afterKey = await canvas.getAttribute('style');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2 + 40, { steps: 4 });
    await page.mouse.up();
    expect(await canvas.getAttribute('style')).not.toBe(afterKey);
    await dialog.getByRole('button', { name: 'Reset' }).click();
    expect(await scale()).toBeCloseTo(opening, 3);

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(open).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.hasAttribute('data-figure-open'))).toBe(false);
  });

  test('opens a rendered diagram with its caption', async ({ page }) => {
    await page.goto('/writing/error-isolation-batch-pipelines');
    const figure = page.locator('[data-article-body] figure').filter({ has: page.locator('figcaption') }).first();
    const caption = (await figure.locator('figcaption').textContent()) ?? '';
    await figure.getByRole('button', { name: /^Expand figure/ }).click();
    const dialog = page.getByRole('dialog', { name: 'Figure viewer' });
    await expect(dialog.getByText(caption, { exact: true })).toBeVisible();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toHaveCount(0);
  });

  test('a captioned image keeps its own labels clear: Expand sits on the caption line', async ({ page }) => {
    await page.goto('/projects/roundhouse');
    const figure = page.locator('[data-article-body] figure').filter({ has: page.locator('img') }).first();
    const image = (await figure.locator('img').boundingBox())!;
    const open = (await figure.getByRole('button', { name: /^Expand figure/ }).boundingBox())!;
    const caption = (await figure.locator('figcaption').boundingBox())!;
    expect(open.y).toBeGreaterThanOrEqual(image.y + image.height);
    expect(open.y).toBeLessThan(caption.y + caption.height);
  });

  test('a diagram without a caption is named by its own labels, and zoom steps are spoken', async ({ page }) => {
    await page.goto('/writing/agentic-systems-basics');
    const open = page.getByRole('button', { name: 'Expand figure: Input to Model to Output', exact: true });
    await open.click();
    const dialog = page.getByRole('dialog', { name: 'Figure viewer: Input to Model to Output' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('group', { name: 'Input to Model to Output', exact: true })).toBeVisible();
    await expect(dialog.getByRole('group')).toHaveAccessibleDescription(/arrow keys/);
    const status = dialog.getByRole('status');
    await expect(status).toHaveText('');
    await dialog.getByRole('button', { name: 'Zoom in' }).click();
    await expect(status).toHaveText(/^Zoom \d+%$/);
    const percent = (await dialog.getByText(/^\d+%$/).textContent())!;
    await expect(status).toHaveText(`Zoom ${percent}`);
    await dialog.getByRole('button', { name: 'Reset' }).click();
    await expect(status).not.toHaveText(`Zoom ${percent}`);
    await expectAccessible(page, 'dialog');
    await page.keyboard.press('Escape');
    await expect(open).toBeFocused();
    // Every uncaptioned diagram gets a name of its own.
    const names = await page.$$eval('[data-article-body] figure button[aria-label^="Expand figure"]', (els) => els.map((e) => e.getAttribute('aria-label')));
    expect(names).not.toContain('Expand figure');
  });

  test('on touch, the viewer explains drag and pinch', async ({ browser, browserName }) => {
    test.skip(browserName !== 'chromium', 'Firefox has no mobile emulation for a coarse pointer.');
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.goto('/projects/roundhouse');
    await page.getByRole('button', { name: /^Expand figure: Roundhouse architecture/ }).tap();
    const dialog = page.getByRole('dialog', { name: /^Figure viewer/ });
    await expect(dialog.getByRole('group')).toHaveAccessibleDescription(/pinch/);
    await context.close();
  });

  test('decorative art has no viewer', async ({ page }) => {
    await page.goto('/projects/roundhouse');
    await expect(page.locator('.miniature button[aria-label^="Expand"]')).toHaveCount(0);
    await expect(page.locator('header[class*="header"] [aria-label^="Expand figure"]')).toHaveCount(0);
  });
});

test.describe('focus mode', () => {
  test('quiets the page, keeps the paragraph in view, and leaves with Escape or on navigation', async ({ page }) => {
    await page.goto('/writing/typescript-at-the-api-boundary');
    const paragraph = page.locator('[data-article-body] > p').nth(8);
    await paragraph.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 200));
    await page.waitForTimeout(200);
    const before = await paragraph.evaluate((el) => el.getBoundingClientRect().top);
    // A dispatched click, so Playwright does not scroll the button into view and move the paragraph first.
    await page.getByRole('button', { name: 'Focus mode' }).dispatchEvent('click');
    expect(await page.evaluate(() => document.documentElement.hasAttribute('data-reading-focus'))).toBe(true);
    const after = await paragraph.evaluate((el) => el.getBoundingClientRect().top);
    expect(Math.abs(after - before)).toBeLessThan(200);
    await expect(page.locator('#root > header nav')).toBeHidden();
    await expect(page.locator('aside nav[aria-label="Contents"]')).toBeHidden();
    const exit = page.getByRole('button', { name: 'Exit focus mode' });
    await expect(exit).toBeVisible();
    await expect(exit).toBeFocused();
    await expectAccessible(page);
    // Exit sits in the site header, so the keyboard meets it before the article, not after the footer.
    await expect(page.locator('#root > header').getByRole('button', { name: 'Exit focus mode' })).toBeVisible();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('link', { name: 'Shubham Singh, home' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(exit).toBeFocused();
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest('main')))).toBe(true);
    await exit.focus();
    // Code and section links still work in focus mode.
    await expect(page.locator('[data-article-body] button', { hasText: 'Copy' }).first()).toBeVisible();
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => document.documentElement.hasAttribute('data-reading-focus'))).toBe(false);
    await expect(page.locator('#root > header nav')).toBeVisible();

    await page.getByRole('button', { name: 'Focus mode' }).click();
    await exit.click();
    expect(await page.evaluate(() => document.documentElement.hasAttribute('data-reading-focus'))).toBe(false);
    await expect(page.getByRole('button', { name: 'Focus mode' })).toBeFocused();

    await page.getByRole('button', { name: 'Focus mode' }).click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator('#root > header a').first().click();
    await expect(page).toHaveURL('/');
    await expect.poll(() => page.evaluate(() => document.documentElement.hasAttribute('data-reading-focus'))).toBe(false);
  });
});

test.describe('progress and resume', () => {
  test('progress follows the body and completes at its end', async ({ page }) => {
    await page.goto('/writing/typescript-at-the-api-boundary');
    const line = page.locator('body > span[aria-hidden="true"] > span');
    await expect(line).toHaveCount(1);
    await page.evaluate(() => document.fonts.ready);
    await page.locator('main > div').evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)));
    await expect(line).not.toHaveAttribute('data-started');
    await page.locator('[data-article-body]').evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().bottom + window.scrollY - window.innerHeight));
    await expect.poll(() => line.evaluate((el) => el.style.transform)).toBe('scaleX(1)');
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(() => line.evaluate((el) => el.style.transform)).toBe('scaleX(0)');
  });

  test('offers to continue a partial read on a later visit, then forgets a finished one', async ({ page }) => {
    const route = '/projects/roundhouse';
    await page.goto(route);
    const results = page.locator('#results');
    await results.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + 120));
    await page.waitForTimeout(4600);
    await page.mouse.wheel(0, 10);
    const saved = await page.evaluate(() => window.scrollY);
    // Leaving the page writes the position.
    await page.getByRole('link', { name: 'All projects' }).first().click();
    await expect(page).toHaveURL('/projects');
    const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('grain:v1:positions') ?? '{}')['projects:roundhouse']?.section);
    await expect.poll(stored).toBe('results');

    // A later visit starts at the top and offers to continue; nothing moves until it is chosen.
    await page.goto(route);
    const offer = page.getByRole('button', { name: /^Continue reading/ });
    await expect(offer).toBeVisible();
    await expect(offer).toContainText('Results');
    // On the line of the way back, in the first screen.
    await expect(page.locator('[data-resume-slot]').getByRole('button', { name: /^Continue reading/ })).toBeInViewport();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expectAccessible(page, 'article');
    await offer.click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(saved - 40);
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - saved)).toBeLessThan(40);
    await expect(offer).toHaveCount(0);

    // An explicit section link takes priority: no offer.
    await page.goto(`${route}?section=requirements`);
    await expect(page.getByRole('button', { name: 'Print or save as PDF' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Continue reading/ })).toHaveCount(0);

    // Reading to the end forgets the position.
    await page.locator('[data-article-body]').evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().bottom + window.scrollY - window.innerHeight + 10));
    await expect.poll(async () => JSON.parse((await page.evaluate(() => localStorage.getItem('grain:v1:positions'))) ?? '{}')['projects:roundhouse']).toBeUndefined();
  });

  for (const width of [390, 320]) {
    test(`at ${width} the offer is in the first screen under the way back, with the section named in full`, async ({ page }) => {
      await page.setViewportSize({ width, height: 640 });
      await page.goto('/work');
      const section = 'the-infrastructure-that-made-it-shippable';
      await page.evaluate(
        (at) => localStorage.setItem('grain:v1:positions', JSON.stringify({ 'work:maverick-iq': { section: at, within: 0.2, progress: 0.4, at: Date.now() } })),
        section,
      );
      await page.goto('/work/maverick-iq');
      const offer = page.getByRole('button', { name: 'Continue reading at The infrastructure that made it shippable' });
      await expect(offer).toBeInViewport({ ratio: 1 });
      const back = (await page.getByRole('link', { name: 'All case studies' }).boundingBox())!;
      const box = (await offer.boundingBox())!;
      expect(box.y).toBeGreaterThan(back.y);
      // The name wraps rather than being cut.
      expect(await offer.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      await expectAccessible(page, 'article');
    });
  }

  test('the offer can be dismissed, which forgets the position', async ({ page }) => {
    await page.goto('/projects');
    await page.evaluate(() =>
      localStorage.setItem('grain:v1:positions', JSON.stringify({ 'projects:roundhouse': { section: 'results', within: 0.2, progress: 0.4, at: Date.now() } })),
    );
    await page.goto('/projects/roundhouse');
    // Focus mode leaves out the way back but keeps the offer.
    await page.getByRole('button', { name: 'Focus mode' }).click();
    await expect(page.getByRole('link', { name: 'All projects' })).toBeHidden();
    await expect(page.getByRole('button', { name: /^Continue reading/ })).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Forget this reading position' }).click();
    await expect(page.getByRole('button', { name: /^Continue reading/ })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'All projects' })).toBeFocused();
    expect(await page.evaluate(() => localStorage.getItem('grain:v1:positions'))).toBe('{}');
  });
});

test.describe('tools row', () => {
  /** The distinct lines the row's visible controls sit on. */
  const lines = (page: Page) =>
    page.locator('article header [class*="entryTools"]').evaluate((row) => {
      const tops = [...row.querySelectorAll('button, a')]
        .map((el) => el.getBoundingClientRect())
        .filter((r) => r.width > 0)
        .map((r) => Math.round(r.top + r.height / 2));
      return new Set(tops).size;
    });

  test('one line of quiet actions at one height on a wide screen', async ({ page }) => {
    await page.goto('/work/maverick-iq');
    expect(await lines(page)).toBe(1);
    const heights = await page.locator('article header [class*="entryTools"]').evaluate((row) =>
      [...row.querySelectorAll('button:not([aria-expanded]), [role="group"]')].map((el) => Math.round(el.getBoundingClientRect().height)),
    );
    expect(new Set(heights)).toEqual(new Set([32]));
    await expect(page.getByRole('button', { name: 'More' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Focus mode' })).toBeVisible();
  });

  for (const width of [390, 320]) {
    test(`at ${width} the row keeps to two lines, with Focus mode and Print behind More`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/work/maverick-iq');
      const more = page.getByRole('button', { name: 'More' });
      await expect(more).toHaveAttribute('aria-expanded', 'false');
      await expect(page.getByRole('button', { name: 'Focus mode' })).toBeHidden();
      expect(await lines(page)).toBeLessThanOrEqual(2);
      await more.click();
      await expect(more).toHaveAttribute('aria-expanded', 'true');
      await expect(page.getByRole('button', { name: 'Print or save as PDF' })).toBeVisible();
      await expectAccessible(page, 'article header');
      // Leaving focus mode returns focus to its toggle inside the open disclosure.
      await page.getByRole('button', { name: 'Focus mode' }).click();
      await page.getByRole('button', { name: 'Exit focus mode' }).click();
      await expect(page.getByRole('button', { name: 'Focus mode' })).toBeFocused();
    });
  }

  test('on touch, Save and the tools are at least 44px tall', async ({ browser, browserName }) => {
    test.skip(browserName !== 'chromium', 'Firefox has no mobile emulation for a coarse pointer.');
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    await page.goto('/writing/four-queues-one-gpu');
    for (const name of [/^Saved?$/, /^More$/]) {
      const box = (await page.getByRole('button', { name }).boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    await context.close();
  });
});

test.describe('print', () => {
  test('print emulation keeps the piece and drops the chrome', async ({ page, browserName }) => {
    await page.goto('/writing/typescript-at-the-api-boundary');
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('#root > header')).toBeHidden();
    await expect(page.locator('#root > footer, footer').first()).toBeHidden();
    await expect(page.locator('aside nav[aria-label="Contents"]')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Print or save as PDF' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Focus mode' })).toBeHidden();
    await expect(page.locator('[data-article-body] [data-section-link]').first()).toBeHidden();
    await expect(page.locator('[data-article-body] button', { hasText: 'Copy' }).first()).toBeHidden();
    await expect(page.locator('body > span[aria-hidden="true"]')).toBeHidden();
    await expect(page.locator('nav[aria-label="More writing"], [data-article-body] ~ *').first()).toBeHidden();
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('[data-article-body] > p').first()).toBeVisible();
    await expect(page.locator('[data-print-source]')).toHaveText('shusingh.github.io/writing/typescript-at-the-api-boundary');
    const pre = page.locator('[data-article-body] pre').first();
    expect(await pre.evaluate((el) => getComputedStyle(el).whiteSpace)).toBe('pre-wrap');

    if (browserName === 'chromium') {
      mkdirSync(shots, { recursive: true });
      const pdf = await page.pdf({ path: `${shots}typescript-at-the-api-boundary.pdf`, format: 'A4', printBackground: true });
      const pages = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0;
      expect(pages).toBeGreaterThan(1);
    }
  });

  test('the resume keeps its own print layout', async ({ page }) => {
    await page.goto('/resume');
    await page.emulateMedia({ media: 'print' });
    const columns = await page.locator('main .layout').first().evaluate((el) => getComputedStyle(el).gridTemplateColumns.match(/[\d.]+px/g)?.length);
    expect(columns).toBe(2);
  });
});
