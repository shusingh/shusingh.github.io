import { expect, test, type Page } from './live';

import { expectAccessible } from './a11y';
import { entries } from './content';

/** Fails on serious or critical accessibility violations inside the given part of the page. */

const continueSection = (page: Page) => page.getByRole('region', { name: 'Continue exploring' });
const backLink = (page: Page) => page.locator('main article .layout-rail a').first();
const workTitles = (page: Page) => page.locator('main h2 a[href^="/work/"]');

test.describe('topics and related work', () => {
  test('a hiring manager goes from retrieval systems to ComplianceIQ and on to a related project', async ({ page }) => {
    await page.goto('/topics');
    await expect(page.getByRole('heading', { level: 1, name: 'Browse by topic' })).toBeVisible();
    await expect(page).toHaveTitle(/^Topics \|/);
    await expectAccessible(page);

    await page.getByRole('link', { name: 'Retrieval systems' }).click();
    await expect(page).toHaveURL(/\/topics\/retrieval-systems$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Retrieval systems' })).toBeVisible();
    await expect(page).toHaveTitle(/^Retrieval systems \|/);
    const caseStudies = page.getByRole('region', { name: 'Case studies' });
    await expect(caseStudies.getByRole('link', { name: /ComplianceIQ/ })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Projects' }).getByRole('link', { name: 'AgentOps RAG' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Essays' })).toBeVisible();
    await expectAccessible(page);

    await caseStudies.getByRole('link', { name: /ComplianceIQ/ }).click();
    await expect(page).toHaveURL(/\/work\/maverick-iq$/);
    // Reached from the topic, the way back leads to the topic.
    await expect(backLink(page)).toHaveText('Back to Retrieval systems');
    await expect(backLink(page)).toHaveAttribute('href', '/topics/retrieval-systems');

    const related = continueSection(page);
    await related.scrollIntoViewIfNeeded();
    const links = related.getByRole('list', { name: 'Related work' }).getByRole('link');
    await expect(links).toHaveCount(3);
    await expect(links.nth(0)).toHaveText('AgentOps RAG');
    await expect(links.nth(0)).toHaveAttribute('href', '/projects/agentops-rag');
    await expect(links.nth(1)).toHaveText('The hidden engineering behind citations in RAG systems');
    await expect(related.getByText('Project', { exact: true })).toBeVisible();
    await expect(related.getByText('Hybrid retrieval with refusal when citations do not hold up')).toBeVisible();
    // Topic links say they reach beyond this section.
    await expect(related.getByRole('link', { name: 'Explore Retrieval systems everywhere' })).toHaveAttribute('href', '/topics/retrieval-systems');
    // The pager's neighbour is not repeated.
    await expect(links.filter({ hasText: 'EU DSA compliance pipeline' })).toHaveCount(0);
    await expectAccessible(page, 'section[aria-label="Continue exploring"]');

    await links.nth(0).click();
    await expect(page).toHaveURL(/\/projects\/agentops-rag$/);
    await expect(page.getByRole('heading', { level: 1, name: 'AgentOps RAG' })).toBeVisible();
  });

  test('every detail page offers at most three valid related links and its topics', async ({ page }) => {
    test.setTimeout(180_000);
    const routes = new Set(entries.map((e) => e.route));
    for (const entry of entries) {
      await page.goto(entry.route);
      await page.locator('h1').first().waitFor();
      const section = continueSection(page);
      if (!(await section.count())) continue;
      const related = await section.locator('ul[aria-label="Related work"] a').evaluateAll((els) => els.map((e) => e.getAttribute('href') ?? ''));
      expect(related.length, entry.route).toBeLessThanOrEqual(3);
      expect(new Set(related).size, entry.route).toBe(related.length);
      for (const href of related) {
        expect(routes.has(href), `${entry.route} -> ${href}`).toBe(true);
        expect(href, entry.route).not.toBe(entry.route);
      }
      const topics = await section.locator('a[href^="/topics/"]').evaluateAll((els) => els.map((e) => e.getAttribute('href') ?? ''));
      for (const href of topics) expect(href).toMatch(/^\/topics\/[a-z0-9-]+$/);
    }
  });

  test('a related link navigates to its entry', async ({ page }) => {
    await page.goto('/writing/four-queues-one-gpu');
    const related = continueSection(page);
    const link = related.getByRole('link', { name: 'Switchyard' });
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(/\/projects\/switchyard$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Switchyard');
  });

  test('a topic link opens the collection everywhere', async ({ page }) => {
    await page.goto('/writing/four-queues-one-gpu');
    await continueSection(page).getByRole('link', { name: /^Explore AI infrastructure everywhere$/ }).click();
    await expect(page).toHaveURL(/\/topics\/ai-infrastructure$/);
    await expect(page.getByRole('heading', { level: 1, name: 'AI infrastructure' })).toBeVisible();
  });

  test('a collection narrows by type in the URL and handles an empty type', async ({ page }) => {
    await page.goto('/topics/retrieval-systems');
    await page.getByRole('group', { name: 'Show' }).getByRole('button', { name: /Essays/ }).click();
    await expect(page).toHaveURL(/\?type=writing$/);
    await expect(page.getByRole('region', { name: 'Essays' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Case studies' })).toHaveCount(0);
    await expect(page.getByText(/^3 of 8 entries$/)).toBeVisible();
    // With Everything chosen the chip carries the total, and the line is announced but not shown.
    await page.getByRole('group', { name: 'Show' }).getByRole('button', { name: /Everything/ }).click();
    const total = page.getByText('8 entries', { exact: true });
    await expect(total).toHaveAttribute('aria-live', 'polite');
    await expect(total).toHaveClass(/visually-hidden/);

    await page.goto('/topics/developer-tooling?type=work');
    await expect(page.getByText('This topic has no case studies yet.')).toBeVisible();
    await expectAccessible(page);
    await page.getByRole('link', { name: 'Show everything in this topic' }).click();
    await expect(page).toHaveURL(/\/topics\/developer-tooling$/);
    await expect(page.getByRole('region', { name: 'Projects' })).toBeVisible();
  });

  test('an unknown topic gets a helpful not-found page', async ({ page }) => {
    await page.goto('/topics/not-a-topic');
    await expect(page.getByRole('heading', { level: 1, name: 'No such topic' })).toBeVisible();
    await expect(page.getByText('There is no topic called “not-a-topic”.', { exact: false })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    await expect(page.getByRole('list', { name: 'Topics' }).getByRole('link')).toHaveCount(8);
    await expectAccessible(page);
    await page.getByRole('link', { name: 'Browse by topic' }).click();
    await expect(page).toHaveURL(/\/topics$/);
  });

  test('the index pages and the 404 page lead to the topics, and Writing to its feed', async ({ page }) => {
    for (const path of ['/work', '/projects', '/writing', '/no-such-page']) {
      await page.goto(path);
      await expect(page.getByRole('link', { name: 'Browse by topic' }), path).toHaveAttribute('href', '/topics');
    }
    await page.goto('/writing');
    const rss = page.getByRole('link', { name: 'RSS feed', exact: true });
    await expect(rss).toHaveAttribute('href', '/rss.xml');
    const feed = await page.request.get('/rss.xml');
    expect(feed.ok()).toBe(true);
    expect(await feed.text()).toContain('<rss');
  });
});

test.describe('case study search and filtering', () => {
  test('/work?tech=Python shows exactly ComplianceIQ and the EU DSA pipeline', async ({ page }) => {
    await page.goto('/work?tech=Python');
    await expect(workTitles(page)).toHaveText(['ComplianceIQ: an agentic AI platform for compliance', 'EU DSA compliance pipeline']);
    await expect(page.getByLabel('Technology')).toHaveValue('Python');
    // The rail says how many of the four show and in what order; the count is announced on its own.
    await expect(page.locator('.layout-rail').getByText('2 of 4 case studies, newest first', { exact: true })).toBeVisible();
    await expect(page.getByText('2 of 4 case studies', { exact: true })).toHaveAttribute('aria-live', 'polite');
    await expectAccessible(page);
  });

  test('unfiltered, the rail reads "4 case studies, newest first" with no separate count line', async ({ page }) => {
    await page.goto('/work');
    await expect(page.getByText('4 case studies, newest first', { exact: true })).toBeVisible();
    const live = page.getByText('4 case studies', { exact: true });
    await expect(live).toHaveAttribute('aria-live', 'polite');
    await expect(live).toHaveClass(/visually-hidden/);
    await page.getByRole('group', { name: 'Order' }).getByRole('button', { name: 'Oldest' }).click();
    await expect(page.getByText('4 case studies, oldest first', { exact: true })).toBeVisible();
  });

  test('with no results the chips stay in the keyboard order, inert, and the phone row passes axe', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/work?q=zzqx');
    await page.getByRole('button', { name: 'Filters', exact: true }).click();
    const chip = page.getByRole('group', { name: 'Domain' }).getByRole('button', { name: /Agentic AI/ });
    await expect(chip).toHaveAttribute('aria-disabled', 'true');
    await chip.focus();
    await expect(chip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/work\?q=zzqx$/);
    await expect(chip).toHaveAttribute('aria-pressed', 'false');
    await expectAccessible(page);
  });

  test('the stack links on a case study still filter the index', async ({ page }) => {
    await page.goto('/work/eu-dsa-pipeline');
    await page.locator('main dl').getByRole('link', { name: 'Python', exact: true }).click();
    await expect(page).toHaveURL(/\/work\?tech=Python$/);
    await expect(workTitles(page)).toHaveCount(2);
  });

  test('all four show by default with the lead row, and filters combine', async ({ page }) => {
    await page.goto('/work');
    await expect(workTitles(page)).toHaveCount(4);
    await expect(page.locator('main article').first()).toHaveClass(/lead/);

    await page.getByRole('group', { name: 'Domain' }).getByRole('button', { name: /Distributed systems/ }).click();
    await expect(page).toHaveURL(/domain=distributed-systems/);
    await expect(workTitles(page)).toHaveText(['EU DSA compliance pipeline', 'Pre-launch compliance testing orchestrator']);
    // Filtered, no row is promoted.
    await expect(page.locator('main article[class*="lead"]')).toHaveCount(0);

    await page.getByLabel('Technology').selectOption('Python');
    await expect(workTitles(page)).toHaveText(['EU DSA compliance pipeline']);
    await page.getByRole('group', { name: 'Order' }).getByRole('button', { name: 'Oldest' }).click();
    await expect(page).toHaveURL(/sort=oldest/);

    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page).toHaveURL(/\/work$/);
    await expect(workTitles(page)).toHaveCount(4);
    await expect(page.getByRole('searchbox', { name: 'Search case studies' })).toBeFocused();
  });

  test('search finds a phrase that only the case study body contains', async ({ page }) => {
    await page.goto('/work');
    const before = await page.evaluate(() => history.length);
    const box = page.getByRole('searchbox', { name: 'Search case studies' });
    // From the ComplianceIQ article: "Tool calls are gated by an explicit allow-list."
    await box.pressSequentially('explicit allow-list');
    await expect(workTitles(page)).toHaveText(['ComplianceIQ: an agentic AI platform for compliance']);
    await expect(page.locator('main mark').first()).toHaveText(/explicit/i);
    await expect(page).toHaveURL(/q=explicit\+allow-list/);
    // Typing replaces the entry instead of adding one per keystroke.
    expect(await page.evaluate(() => history.length)).toBe(before);
    await expect(page.getByRole('group', { name: 'Order' }).getByRole('button', { name: 'Relevance' })).toBeVisible();
    await expectAccessible(page);

    await box.fill('zzqx nothing');
    await expect(page.getByText('No case study matches “zzqx nothing”.')).toBeVisible();
    await expect(workTitles(page)).toHaveCount(0);
    await expectAccessible(page);
  });

  test('in forced colours a pressed chip is drawn in Highlight, also on hover', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('/work?domain=distributed-systems');
    test.skip(!(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)), 'This browser does not emulate forced colours.');
    const pressed = page.getByRole('group', { name: 'Domain' }).getByRole('button', { name: /Distributed systems/ });
    // The system colours as this browser resolves them, from a probe that opts out of forced colours.
    const system = await page.evaluate(() => {
      const probe = document.createElement('span');
      probe.style.cssText = 'forced-color-adjust: none; background: Highlight; color: HighlightText';
      document.body.append(probe);
      const s = getComputedStyle(probe);
      const out = { bg: s.backgroundColor, fg: s.color };
      probe.remove();
      return out;
    });
    const look = () => pressed.evaluate((el) => ({ bg: getComputedStyle(el).backgroundColor, fg: getComputedStyle(el).color }));
    expect(await look()).toEqual(system);
    await pressed.hover();
    expect(await look()).toEqual(system);
  });

  test.describe('on a touch screen', () => {
    test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

    test('each chip takes taps across 44 px of height', async ({ page }) => {
      await page.goto('/work');
      test.skip(!(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)), 'This browser does not report a coarse pointer for touch emulation.');
      await page.getByRole('button', { name: 'Filters', exact: true }).tap();
      const chip = page.getByRole('group', { name: 'Order' }).getByRole('button', { name: 'Oldest' });
      await chip.scrollIntoViewIfNeeded();
      const b = (await chip.boundingBox())!;
      for (const y of [b.y - 4.5, b.y + b.height + 4.5]) {
        const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('button')?.textContent, [b.x + b.width / 2, y]);
        expect(hit, `tap at ${y}`).toBe('Oldest');
      }
    });
  });

  test('invalid parameters are ignored', async ({ page }) => {
    await page.goto('/work?tech=Cobol&domain=%3Cscript%3E&sort=sideways');
    await expect(workTitles(page)).toHaveCount(4);
    await expect(page.locator('main article').first()).toHaveClass(/lead/);
    await page.goto('/projects?kind=bogus&tag=nope');
    await expect(page.getByText('19 projects', { exact: true })).toBeVisible();
    await page.goto('/writing?tag=%22%3E%3Cimg%3E');
    await expect(page.getByText('26 essays', { exact: true })).toBeVisible();
    await page.goto('/topics/retrieval-systems?type=bogus');
    await expect(page.getByText('8 entries', { exact: true })).toHaveClass(/visually-hidden/);
    await expect(page.getByRole('group', { name: 'Show' }).getByRole('button', { name: /Everything/ })).toHaveAttribute('aria-pressed', 'true');
  });
});

test.describe('the way back to a filtered list', () => {
  test('filters and scroll survive a round trip by the in-page link and by browser Back', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/writing?tag=agents');
    const essays = page.locator('main h2 a[href^="/writing/"], main h3 a[href^="/writing/"]');
    const target = essays.nth(4);
    await target.scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 200);
    await page.waitForTimeout(200);
    const y = await page.evaluate(() => window.scrollY);
    expect(y).toBeGreaterThan(300);
    const href = await target.getAttribute('href');
    // Dispatched clicks: Playwright's click() would first scroll the link into view and change the position under test.
    await target.dispatchEvent('click');
    await expect(page).toHaveURL(new RegExp(`${href}$`));

    // The in-page link returns to the filtered list where the reader left it.
    await expect(backLink(page)).toHaveText('All writing');
    await expect(backLink(page)).toHaveAttribute('href', '/writing?tag=agents');
    await backLink(page).click();
    await expect(page).toHaveURL(/\/writing\?tag=agents$/);
    await expect(page.getByRole('group', { name: 'Topic' }).getByRole('button', { pressed: true })).toContainText(/agents/i);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(y - 40);
    expect(await page.evaluate(() => window.scrollY)).toBeLessThan(y + 40);

    // Browser Back does the same.
    // Let Firefox deliver the restored position's scroll event before following the link again.
    await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    await essays.nth(4).dispatchEvent('click');
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await page.goBack();
    await expect(page).toHaveURL(/\/writing\?tag=agents$/);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(y - 40);
  });

  test('the last character typed is kept when the reader leaves at once', async ({ page }) => {
    await page.goto('/work');
    await page.getByRole('searchbox', { name: 'Search case studies' }).pressSequentially('pyspark');
    // No pause for the debounce: the click moves focus first, which writes the query.
    await page.getByRole('link', { name: 'EU DSA compliance pipeline' }).click();
    await expect(page).toHaveURL(/\/work\/eu-dsa-pipeline$/);
    await expect(backLink(page)).toHaveAttribute('href', '/work?q=pyspark');
    await page.goBack();
    await expect(page).toHaveURL(/\/work\?q=pyspark$/);
    await expect(page.getByRole('searchbox', { name: 'Search case studies' })).toHaveValue('pyspark');
  });

  test('on touch, a search tapped away from at once keeps every character', async ({ browser }) => {
    const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto('/work');
    const box = page.getByRole('searchbox', { name: 'Search case studies' });
    await box.tap();
    await box.pressSequentially('pyspark');
    // Open the mobile filter panel before choosing the sort order.
    await page.getByRole('button', { name: 'Filters', exact: true }).tap();
    await page.getByRole('group', { name: 'Order' }).getByRole('button', { name: 'Oldest' }).tap();
    await expect(page).toHaveURL(/\/work\?q=pyspark&sort=oldest$/);
    await expect(box).toHaveValue('pyspark');

    await box.tap();
    await box.press('End');
    await box.pressSequentially(' audit');
    await page.getByRole('link', { name: 'EU DSA compliance pipeline' }).tap();
    await expect(page).toHaveURL(/\/work\/eu-dsa-pipeline$/);
    await expect(backLink(page)).toHaveAttribute('href', '/work?q=pyspark+audit&sort=oldest');
    await context.close();
  });

  test('Back after a return by the in-page link restores the newer scroll position', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/writing');
    const essays = page.locator('main h3 a[href^="/writing/"]');
    await essays.nth(6).scrollIntoViewIfNeeded();
    const first = await page.evaluate(() => window.scrollY);
    await essays.nth(6).click();
    await backLink(page).click();
    await expect(page).toHaveURL(/\/writing$/);
    await expect.poll(async () => Math.abs((await page.evaluate(() => window.scrollY)) - first)).toBeLessThan(40);

    await essays.nth(16).scrollIntoViewIfNeeded();
    const second = await page.evaluate(() => window.scrollY);
    expect(second - first).toBeGreaterThan(400);
    await essays.nth(16).click();
    await page.goBack();
    await expect(page).toHaveURL(/\/writing$/);
    await page.waitForTimeout(200);
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - second)).toBeLessThan(40);
  });

  test('a later arrival in the same browser leads back to the last filtered list that holds the entry', async ({ page }) => {
    await page.goto('/work?tech=Python');
    await page.getByRole('link', { name: /ComplianceIQ/ }).click();
    await expect(backLink(page)).toHaveAttribute('href', '/work?tech=Python');
    // Full loads, as when the reader types an address or opens a bookmark later.
    await page.goto('/');
    await page.goto('/work/maverick-iq');
    await expect(backLink(page)).toHaveAttribute('href', '/work?tech=Python');
    // A case study the filter leaves out keeps the plain link.
    await page.goto('/work/zero-touch');
    await expect(backLink(page)).toHaveAttribute('href', '/work');
  });

  test('a new tab keeps the filtered list an essay was opened from', async ({ page, context }) => {
    await page.goto('/writing?tag=agents');
    const href = await page.locator('main h2 a[href^="/writing/"], main h3 a[href^="/writing/"]').first().getAttribute('href');
    await page.locator(`main a[href="${href}"]`).first().dispatchEvent('click');
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    const later = await context.newPage();
    await later.goto(href!);
    await expect(backLink(later)).toHaveAttribute('href', '/writing?tag=agents');
  });

  test('Enter writes the query to the URL at once', async ({ page }) => {
    await page.goto('/projects');
    const box = page.getByRole('searchbox', { name: 'Search projects' });
    await box.pressSequentially('firecracker');
    await box.press('Enter');
    await expect(page).toHaveURL(/\/projects\?q=firecracker$/, { timeout: 250 });
  });

  test('a direct arrival keeps the plain list link', async ({ page }) => {
    await page.goto('/work/maverick-iq');
    await expect(backLink(page)).toHaveText('All case studies');
    await expect(backLink(page)).toHaveAttribute('href', '/work');
  });

  test('arriving by way of another page leads back to the last list that holds the entry', async ({ page }) => {
    await page.goto('/work?tech=Python');
    await page.getByRole('link', { name: 'About', exact: true }).first().click();
    await expect(page).toHaveURL(/\/about$/);
    // The router changes the address before it renders the new page; wait for About itself, as a reader would.
    await expect(page.locator('#timeline')).toBeVisible();
    await page.goto('/work/maverick-iq');
    await expect(backLink(page)).toHaveAttribute('href', '/work?tech=Python');
  });

  test('moving on from entry to entry keeps the way back to the list', async ({ page }) => {
    await page.goto('/work?tech=Step%20Functions');
    await page.getByRole('link', { name: 'ZeroTouch / RISC Central UI' }).click();
    await expect(backLink(page)).toHaveAttribute('href', /^\/work\?tech=Step(%20|\+)Functions$/);
    await page.getByRole('navigation', { name: 'More case studies' }).getByRole('link', { name: /Pre-launch/ }).click();
    await expect(page).toHaveURL(/\/work\/disco-ta$/);
    await expect(backLink(page)).toHaveAttribute('href', /^\/work\?tech=Step(%20|\+)Functions$/);
  });
});
