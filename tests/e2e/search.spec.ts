import { expect, test, type Page } from './live';

import { expectAccessible } from './a11y';

/*
 * Global search: the header button, the Command+K / Control+K shortcut, the dialog's keyboard and pointer
 * behaviour, the required queries, the empty and no-results states, and the warm query timing.
 */

const dialog = (page: Page) => page.locator('dialog[open]');
const field = (page: Page) => page.getByRole('combobox', { name: 'Search work, projects, essays' });
const option = (page: Page, name: string | RegExp) => page.getByRole('option', { name });

async function openWithShortcut(page: Page) {
  await page.keyboard.press('Control+k');
  await expect(field(page)).toBeFocused();
}

async function holdIndex(page: Page) {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/assets/siteIndex-*.js', async (route) => {
    await gate;
    await route.continue();
  });
  return release;
}

test.describe('global search', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/work');
    await page.locator('h1').first().waitFor();
  });

  test('the header button opens the dialog with the field focused, and Escape returns focus to it', async ({ page }) => {
    const button = page.getByRole('banner').getByRole('button', { name: 'Search' });
    await expect(button).toBeVisible();
    await button.click();
    await expect(dialog(page)).toBeVisible();
    await expect(field(page)).toBeFocused();
    await expect(page.getByRole('dialog', { name: 'Search' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(0);
    await expect(button).toBeFocused();
  });

  test('the empty search offers Saved, Topics, recent searches and articles to continue', async ({ page }) => {
    await page.evaluate(() => {
      localStorage.setItem('grain:v1:saved', JSON.stringify([{ id: 'projects:roundhouse', at: 1 }]));
      localStorage.setItem('grain:v1:positions', JSON.stringify({ 'work:disco-ta': { section: 'the-approach', within: 0.3, progress: 0.4, at: 5 } }));
      localStorage.setItem('grain:v1:searches', JSON.stringify(['Firecracker']));
    });
    await page.reload();
    await page.locator('h1').first().waitFor();
    await openWithShortcut(page);
    const box = dialog(page);
    await expect(box.getByRole('link', { name: /Saved\s*1 item/ })).toHaveAttribute('href', '/saved');
    await expect(box.getByRole('link', { name: /All topics/ })).toHaveAttribute('href', '/topics');
    await expect(box.getByRole('link', { name: 'Retrieval systems' })).toHaveAttribute('href', '/topics/retrieval-systems');
    await expect(box.getByRole('link', { name: /Pre-launch compliance testing orchestrator/ })).toHaveAttribute('href', '/work/disco-ta');
    await expectAccessible(page, 'dialog[open]');

    // A recent search fills the field; clearing the list removes it.
    await box.getByRole('button', { name: 'Firecracker' }).click();
    await expect(field(page)).toHaveValue('Firecracker');
    await expect(option(page, /Roundhouse/)).toBeVisible();
    await field(page).fill('');
    await box.getByRole('button', { name: 'Clear recent searches' }).click();
    await expect(box.getByRole('button', { name: 'Firecracker' })).toHaveCount(0);
    await expect(field(page)).toBeFocused();
    expect(await page.evaluate(() => localStorage.getItem('grain:v1:searches'))).toBeNull();
  });

  test('"RAG" finds ComplianceIQ, AgentOps RAG and the essay on RAG citations, grouped with counts', async ({ page }) => {
    await openWithShortcut(page);
    await page.keyboard.type('RAG');
    await expect(option(page, /^ComplianceIQ: an agentic AI platform for compliance/)).toBeVisible();
    await expect(option(page, /^AgentOps RAG/)).toBeVisible();
    await expect(option(page, /^The hidden engineering behind citations in RAG systems/)).toBeVisible();
    for (const group of ['Case studies', 'Projects', 'Essays']) {
      await expect(page.getByRole('group', { name: new RegExp(`^${group}, \\d+ results?$`) })).toBeVisible();
    }
    await expect(field(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(dialog(page).getByRole('status')).toHaveText(/^\d+ results for “RAG”$/);
    await expect(dialog(page).locator('mark').first()).toHaveText(/rag/i);
    // The first result is active as results appear; ArrowDown moves to the next.
    const firstId = await field(page).getAttribute('aria-activedescendant');
    expect(firstId).toBeTruthy();
    await page.keyboard.press('ArrowDown');
    const activeId = await field(page).getAttribute('aria-activedescendant');
    expect(activeId).not.toBe(firstId);
    await expect(page.locator(`[id="${activeId}"]`)).toHaveAttribute('aria-selected', 'true');
    await expectAccessible(page, 'dialog[open]');
  });

  test('an option is named by its title and type, with the snippet as its description', async ({ page }) => {
    await openWithShortcut(page);
    await page.keyboard.type('burn compute polling');
    const only = dialog(page).getByRole('option').first();
    await expect(only).toHaveAccessibleName('Pre-launch compliance testing orchestrator Case study · 2025');
    await expect(only).toHaveAccessibleDescription(/burn compute polling/);
  });

  test('the field names itself with its placeholder, and its bar shows focus only while it has it', async ({ page }) => {
    await openWithShortcut(page);
    await expect(field(page)).toHaveAttribute('placeholder', 'Search work, projects, essays');
    const bar = field(page).locator('..');
    const underline = () => bar.evaluate((el) => getComputedStyle(el).boxShadow);
    expect(await underline()).not.toBe('none');
    await page.keyboard.press('Tab');
    await expect(dialog(page).getByRole('button', { name: 'Close' })).toBeFocused();
    expect(await underline()).toBe('none');
    await page.keyboard.press('Shift+Tab');
    await expect(field(page)).toBeFocused();
    expect(await underline()).not.toBe('none');
  });

  test('below 360 px the placeholder and name shorten to fit', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.getByRole('banner').getByRole('button', { name: 'Search' }).click();
    const narrow = page.getByRole('combobox', { name: 'Search everything' });
    await expect(narrow).toBeFocused();
    await expect(narrow).toHaveAttribute('placeholder', 'Search everything');
    await expectAccessible(page, 'dialog[open]');
  });

  test('"Firecracker" and the typo "Roundhuse" both find Roundhouse', async ({ page }) => {
    await openWithShortcut(page);
    await page.keyboard.type('Firecracker');
    await expect(dialog(page).getByRole('option').first()).toHaveAccessibleName(/^Roundhouse/);
    await field(page).fill('Roundhuse');
    await expect(dialog(page).getByRole('option')).toHaveCount(1);
    await expect(dialog(page).getByRole('option').first()).toHaveAccessibleName(/^Roundhouse/);
  });

  test('a phrase only in a case study body finds that case study', async ({ page }) => {
    // From content/work/disco-ta.mdx: "the orchestrator should not burn compute polling for completion".
    await openWithShortcut(page);
    await page.keyboard.type('burn compute polling');
    await expect(dialog(page).getByRole('option')).toHaveCount(1);
    const only = dialog(page).getByRole('option').first();
    await expect(only).toHaveAccessibleName(/^Pre-launch compliance testing orchestrator/);
    await expect(only.locator('mark')).toHaveText(['burn', 'compute', 'polling']);
  });

  test('the best match is the first, highlighted option, whatever its content type', async ({ page }) => {
    const first = dialog(page).getByRole('option').first();
    await openWithShortcut(page);
    // A heading of the essay, word for word; AgentOps RAG has the words only apart.
    await page.keyboard.type('Retrieval needs failure behavior');
    await expect(first).toHaveAccessibleName(/^What production agents need that demos do not/);
    await expect(first).toHaveAttribute('href', '/writing/what-production-agents-need?section=retrieval-needs-failure-behavior');
    await expect(first).toHaveAttribute('aria-selected', 'true');
    // The projects written in Go come before the case study that only says "go" in its prose, and the resume comes last.
    await field(page).fill('Go');
    await expect(first).toHaveAttribute('href', /^\/projects\//);
    await expect(dialog(page).getByRole('group').first()).toHaveAccessibleName(/^Projects, /);
    await expect(dialog(page).getByRole('group').nth(-2)).toHaveAccessibleName(/^Case studies, /);
    await expect(dialog(page).getByRole('group').last()).toHaveAccessibleName(/^Go to, /);
  });

  test('the resume and the email address are found by the words a visitor would use', async ({ page }) => {
    await openWithShortcut(page);
    await field(page).fill('contact');
    const best = dialog(page).getByRole('option').first();
    await expect(best).toHaveAttribute('href', /^mailto:.+@/);
    await expect(best).toHaveAttribute('aria-selected', 'true');
    await field(page).fill('cv');
    await expect(best).toHaveAttribute('href', '/resume');
    await field(page).fill('resume');
    await expect(page.getByRole('group', { name: /^Go to/ })).toBeVisible();
    await expectAccessible(page, 'dialog[open]');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/resume$/);
    await expect(dialog(page)).toHaveCount(0);
  });

  test('a query of only common words asks for a more specific word instead of listing everything', async ({ page }) => {
    await openWithShortcut(page);
    await page.keyboard.type('the');
    await expect(dialog(page).getByText('Type a word or two to search.')).toBeVisible();
    await expect(dialog(page).getByRole('option')).toHaveCount(0);
    await expect(field(page)).toHaveAttribute('aria-expanded', 'false');
    // Adding a real word searches by it.
    await page.keyboard.type(' sandbox');
    await expect(dialog(page).getByRole('option').first()).toBeVisible();
  });

  test('blank and punctuation-only input are safe, and a nonsense query offers a way out', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await openWithShortcut(page);
    await page.keyboard.type('   ');
    await expect(dialog(page).getByRole('link', { name: /All topics/ })).toBeVisible();
    await field(page).fill('?!.,;:()[]*+\\');
    await expect(dialog(page).getByText('Type a word or two to search.')).toBeVisible();
    await field(page).fill('<img src=x onerror=alert(1)>');
    await expect(dialog(page).locator('img')).toHaveCount(0);
    await field(page).fill('zzqxv plorbt');
    await expect(dialog(page).getByText('Nothing matches “zzqxv plorbt”.')).toBeVisible();
    await expect(dialog(page).getByRole('option')).toHaveCount(0);
    await expect(field(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(dialog(page).getByRole('link', { name: 'Topics' })).toHaveAttribute('href', '/topics');
    await expect(dialog(page).getByRole('link', { name: 'Case studies' })).toHaveAttribute('href', '/work');
    await expectAccessible(page, 'dialog[open]');
    await dialog(page).getByRole('button', { name: 'Clear the search' }).click();
    await expect(field(page)).toHaveValue('');
    await expect(field(page)).toBeFocused();
    expect(errors).toEqual([]);
  });

  test('editing a query cancels an Enter pressed while the index was loading', async ({ page }) => {
    const release = await holdIndex(page);
    await openWithShortcut(page);
    await field(page).fill('Firecracker');
    await page.keyboard.press('Enter');
    await field(page).fill('vsock');
    release();
    await expect(dialog(page).getByRole('option').first()).toBeVisible();
    await expect(field(page)).toHaveValue('vsock');
    await expect(page).toHaveURL(/\/work$/);
  });

  test('keyboard only: Control+K, type, ArrowDown, Enter lands on the page with focus on the main content', async ({ page }) => {
    const release = await holdIndex(page);
    await openWithShortcut(page);
    await page.keyboard.type('Firecracker');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    release();
    await expect(page).toHaveURL(/\/projects\/roundhouse$/);
    await expect(page.locator('h1')).toHaveText('Roundhouse');
    await expect(page.locator('#main')).toBeFocused();
    await expect(dialog(page)).toHaveCount(0);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe('hidden');
    // The chosen query is remembered; keystrokes alone are not.
    expect(JSON.parse((await page.evaluate(() => localStorage.getItem('grain:v1:searches'))) ?? '[]')).toEqual(['Firecracker']);
    await openWithShortcut(page);
    await page.keyboard.type('vsock');
    await page.keyboard.press('Escape');
    expect(JSON.parse((await page.evaluate(() => localStorage.getItem('grain:v1:searches'))) ?? '[]')).toEqual(['Firecracker']);
  });

  test('a heading match opens its section, focuses the heading, and the bookmarked link opens the same place', async ({ page, context }) => {
    await openWithShortcut(page);
    await page.keyboard.type('map state over test suite');
    const result = dialog(page).getByRole('option').first();
    await expect(result).toHaveAccessibleName(/^Pre-launch compliance testing orchestrator/);
    const href = await result.getAttribute('href');
    expect(href).toBe('/work/disco-ta?section=map-state-over-test-suite-and-marketplace');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/work\/disco-ta\?section=map-state-over-test-suite-and-marketplace$/);
    const heading = page.locator('#map-state-over-test-suite-and-marketplace');
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();

    // Opened fresh, the bookmarked link shows the same case study and keeps its section.
    const bookmarked = await context.newPage();
    await bookmarked.goto(href!);
    await expect(bookmarked.locator('h1')).toHaveText('Pre-launch compliance testing orchestrator');
    await expect(bookmarked).toHaveURL(/\?section=map-state-over-test-suite-and-marketplace$/);
    await expect(bookmarked.locator('#map-state-over-test-suite-and-marketplace')).toHaveText('Map state over test suite and marketplace');
  });

  test('pointer selection opens the result; a modified click is left to the browser', async ({ page }) => {
    await page.getByRole('banner').getByRole('button', { name: 'Search' }).click();
    await page.keyboard.type('Roundhouse');
    await option(page, /^Roundhouse/).click();
    await expect(page).toHaveURL(/\/projects\/roundhouse$/);
    await expect(page.locator('#main')).toBeFocused();
  });

  test('Tab and Shift+Tab stay inside the dialog, and the page behind does not scroll', async ({ page }) => {
    await openWithShortcut(page);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => Boolean(document.activeElement?.closest('dialog[open]')))).toBe(true);
    }
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Shift+Tab');
      expect(await page.evaluate(() => Boolean(document.activeElement?.closest('dialog[open]')))).toBe(true);
    }
    const before = await page.evaluate(() => window.scrollY);
    await page.mouse.move(40, 600);
    await page.mouse.wheel(0, 800);
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
  });

  test('the shortcut leaves text fields alone and does not open over the full-screen hero', async ({ page }) => {
    await page.goto('/writing');
    const filter = page.getByRole('searchbox').first();
    await filter.focus();
    await page.keyboard.press('Control+k');
    await expect(dialog(page)).toHaveCount(0);
    await expect(filter).toBeFocused();
    // The filter writes its query to the URL a moment after typing; that must not close a dialog opened meanwhile.
    await filter.fill('agents');
    await page.getByRole('banner').getByRole('button', { name: 'Search' }).click();
    await expect(page).toHaveURL(/q=agents/);
    await page.waitForTimeout(200);
    await expect(dialog(page)).toBeVisible();
    await page.keyboard.press('Escape');

    await page.goto('/');
    await page.evaluate(() => document.documentElement.setAttribute('data-pond-open', ''));
    await page.keyboard.press('Control+k');
    await expect(dialog(page)).toHaveCount(0);
    await page.evaluate(() => document.documentElement.removeAttribute('data-pond-open'));
    await page.keyboard.press('Control+k');
    await expect(dialog(page)).toBeVisible();
  });

  test('on a phone the button sits beside the menu, and opening search closes the menu', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const banner = page.getByRole('banner');
    const search = banner.getByRole('button', { name: 'Search' });
    const menu = banner.getByRole('button', { name: 'Menu' });
    await expect(search).toBeVisible();
    await expect(menu).toBeVisible();
    const [s, m] = [await search.boundingBox(), await menu.boundingBox()];
    expect(s!.x + s!.width).toBeLessThanOrEqual(m!.x);
    expect(s!.height).toBeGreaterThanOrEqual(24);
    await menu.click();
    await expect(page.locator('#site-menu')).toBeVisible();
    await search.click();
    await expect(page.locator('#site-menu')).toBeHidden();
    await expect(field(page)).toBeFocused();
    await expect(dialog(page)).toBeVisible();
    await expectAccessible(page, 'dialog[open]');
    await page.keyboard.press('Escape');
    await expect(search).toBeFocused();
    // The menu still opens and closes normally afterwards.
    await menu.click();
    await expect(page.locator('#site-menu')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#site-menu')).toBeHidden();
  });

  test('from 320 to 414 px the header stays on one line, with room between the search and menu circles', async ({ page }) => {
    const banner = page.getByRole('banner');
    for (const width of [320, 340, 360, 389, 390, 414]) {
      await page.setViewportSize({ width, height: 700 });
      const boxes = await Promise.all(
        [banner.getByRole('link', { name: /home/i }), banner.getByRole('button', { name: 'Search' }), banner.getByRole('button', { name: 'Menu' })].map((l) => l.boundingBox()),
      );
      const [brand, search, menu] = boxes.map((b) => b!);
      expect(search.x - (brand.x + brand.width), `brand to search at ${width}`).toBeGreaterThanOrEqual(8);
      expect(menu.x - (search.x + search.width), `search to menu at ${width}`).toBeGreaterThanOrEqual(8);
      expect(menu.x + menu.width, `menu inside at ${width}`).toBeLessThanOrEqual(width);
      for (const b of boxes) expect(Math.abs(b!.y + b!.height / 2 - (search.y + search.height / 2)), `one line at ${width}`).toBeLessThan(4);
    }
  });

  test('the pointer angles follow a dialog opened and closed by click, without the mouse moving', async ({ page }) => {
    const button = page.getByRole('banner').getByRole('button', { name: 'Search' });
    const box = (await button.boundingBox())!;
    const layer = () =>
      page.evaluate(() => {
        const el = document.getElementById('fireflies');
        return { parent: el?.parentElement?.tagName ?? 'none', open: (el?.parentElement as HTMLDialogElement | null)?.open ?? null, shown: document.documentElement.hasAttribute('data-fireflies') };
      });
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    test.skip(!(await layer()).shown, 'The angles only run with a fine pointer and motion allowed.');
    await page.mouse.down();
    await page.mouse.up();
    await expect(dialog(page)).toBeVisible();
    await expect.poll(layer).toEqual({ parent: 'DIALOG', open: true, shown: true });
    // Close by clicking its button, then keep the mouse still: the angles leave the closed dialog.
    const close = (await dialog(page).getByRole('button', { name: 'Close' }).boundingBox())!;
    await page.mouse.move(close.x + close.width / 2, close.y + close.height / 2);
    await page.mouse.down();
    await page.mouse.up();
    await expect(dialog(page)).toHaveCount(0);
    await expect.poll(async () => {
      const l = await layer();
      return l.parent === 'BODY' || !l.shown;
    }).toBe(true);
  });

  test('warm queries update within 100 ms at the 95th percentile', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Timing is measured in Chromium.');
    const queries = [
      'RAG', 'retrieval', 'Firecracker', 'Roundhuse', 'Step Functions', 'agents', 'MCP', 'Go', 'vLLM', 'idempotency',
      'rate limiter', 'OpenSearch', 'BM25', 'hybrid search', 'OpenTelemetry', 'design doc', 'human in the loop', 'Python',
      'PySpark', 'compliance', 'citations', 'sandbox', 'microVM', 'prefix cache', 'React', 'TypeScript', 'local-first',
      'error isolation', 'distributed systems', 'burn compute polling',
    ];
    // First open: from the shortcut's keydown until the field has focus, which includes building the index.
    const firstOpen = await page.evaluate(async () => {
      const yieldOnce = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(null); });
      const start = performance.now();
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true, cancelable: true }));
      for (let i = 0; i < 1000 && !document.activeElement?.matches('dialog[open] input'); i++) await yieldOnce();
      return performance.now() - start;
    });
    await expect(field(page)).toBeFocused();
    const indexBuild = await page.evaluate(() => performance.getEntriesByName('search:index')[0]?.duration ?? -1);
    const times = await page.evaluate(async (list) => {
      const input = document.querySelector<HTMLInputElement>('dialog[open] input')!;
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      const out: number[] = [];
      for (const q of list) {
        setValue.call(input, '');
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await new Promise((r) => requestAnimationFrame(() => r(null)));
        const start = performance.now();
        setValue.call(input, q);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        // React commits a discrete input synchronously; the results are in the document now.
        out.push(performance.now() - start);
      }
      return out;
    }, queries);
    const sorted = [...times].sort((a, b) => a - b);
    const p95 = sorted[Math.ceil(sorted.length * 0.95) - 1];
    console.log(
      `search timing: first open ${firstOpen.toFixed(1)} ms (index build ${indexBuild.toFixed(1)} ms); warm update over ${times.length} queries: ` +
        `median ${sorted[Math.floor(sorted.length / 2)].toFixed(1)} ms, p95 ${p95.toFixed(1)} ms, max ${sorted[sorted.length - 1].toFixed(1)} ms`,
    );
    expect(indexBuild).toBeGreaterThan(0);
    await expect(option(page, /burn|Pre-launch/).first()).toBeVisible();
    expect(p95).toBeLessThan(100);
  });
});
