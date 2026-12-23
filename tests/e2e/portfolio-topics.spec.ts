import { expect, test, type Page } from '@playwright/test';

import { expectAccessible } from './a11y';

/* The map of related work: /topics?view=map. */

const SWITCHYARD = '/topics?view=map&topic=distributed-systems&entry=projects:switchyard';
const map = (page: Page) => page.locator('[data-topic-map]');
const card = (page: Page, id: string) => map(page).locator(`[data-card="${id}"]`);
const spot = (page: Page, id: string) => map(page).locator(`[data-spot="${id}"]`);
const selected = (page: Page) => map(page).locator('[data-selected] [aria-current]');

/** Loads a map address and waits for its text to be laid out in the site's own faces. */
async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(map(page)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

test.describe('the map', () => {
  test.use({ viewport: { width: 1280, height: 820 } });

  test('leads from distributed systems to Switchyard to its essay, with a reason for each link', async ({ page }) => {
    await page.goto('/topics');
    await expect(page.getByRole('list', { name: 'Topics' }).getByRole('listitem')).toHaveCount(8);
    await expect(map(page)).toHaveCount(0);
    await page.getByRole('link', { name: 'See how the work connects' }).click();
    await expect(page).toHaveURL(/\/topics\?view=map$/);
    await expect(page).toHaveTitle(/^A map of related work \|/);
    await expect(map(page).getByRole('link', { name: 'Distributed systems', exact: true })).toHaveAttribute('aria-current', 'true');
    await expect(map(page).locator('[data-card]')).toHaveCount(6);
    await expect(map(page).getByText('6 of 9 shown.')).toBeVisible();
    await expect(map(page).getByRole('link', { name: 'See everything in Distributed systems' })).toHaveAttribute('href', '/topics/distributed-systems');

    await expect(card(page, 'projects:switchyard')).toContainText('Tagged Distributed Systems');
    await map(page).getByRole('link', { name: 'Switchyard', exact: true }).click();
    await expect(page).toHaveURL(SWITCHYARD);
    const essay = card(page, 'linked:writing:four-queues-one-gpu');
    await expect(essay).toContainText('Why the estimated_ttft policy lost on a shared GPU');
    await expect(essay).toContainText('Chosen by hand');
    await expect(card(page, 'linked:projects:distributed-rate-limiter')).toContainText('Matched, not chosen by hand');
    await expectAccessible(page, '[data-topic-map]');

    await essay.getByRole('link', { name: 'Read the essay Four queues, one GPU' }).click();
    await expect(page).toHaveURL(/\/writing\/four-queues-one-gpu$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Four queues, one GPU');
  });

  test('Back retraces each choice, with focus and scroll where they were', async ({ page }) => {
    await open(page, '/topics?view=map');
    await spot(page, 'projects:switchyard').scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollTo(0, 260));
    await spot(page, 'projects:switchyard').click();
    await expect(selected(page)).toHaveText('Switchyard');
    await expect(selected(page)).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(260);

    // The linked essay's card leaves the third column as the map moves to it; focus goes with the essay.
    await spot(page, 'linked:writing:four-queues-one-gpu').click();
    await expect(selected(page)).toHaveText('Four queues, one GPU');
    await expect(selected(page)).toBeFocused();
    await expect(card(page, 'linked:projects:switchyard')).toContainText('The router behind these benchmarks');

    await page.goBack();
    await expect(selected(page)).toHaveText('Switchyard');
    await expect(spot(page, 'linked:writing:four-queues-one-gpu')).toBeFocused();

    await spot(page, 'read:writing:four-queues-one-gpu').click();
    await expect(page).toHaveURL(/\/writing\/four-queues-one-gpu$/);
    await page.goBack();
    await expect(page).toHaveURL(SWITCHYARD);
    await expect(spot(page, 'read:writing:four-queues-one-gpu')).toBeFocused();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(260);

    await page.goBack();
    await expect(page).toHaveURL(/\/topics\?view=map$/);
    await expect(spot(page, 'projects:switchyard')).toBeFocused();
  });

  test('works from the keyboard, in the order the tree reads', async ({ page }) => {
    await open(page, '/topics?view=map');
    await spot(page, 'topic:distributed-systems').focus();
    await page.keyboard.press('Tab');
    await expect(spot(page, 'topic:ai-infrastructure')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(spot(page, 'topic:ai-infrastructure')).toHaveAttribute('aria-current', 'true');
    await expect(spot(page, 'topic:ai-infrastructure')).toBeFocused();
    await spot(page, 'projects:switchyard').focus();
    await page.keyboard.press('Enter');
    await expect(selected(page)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(spot(page, 'read:projects:switchyard')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(spot(page, 'linked:writing:four-queues-one-gpu')).toBeFocused();
    const ring = await spot(page, 'linked:writing:four-queues-one-gpu').evaluate((el) => getComputedStyle(el, '::after').outlineStyle);
    expect(ring).toBe('solid');
  });

  test('a shared or stale address opens a usable map', async ({ page }) => {
    await open(page, SWITCHYARD);
    await expect(selected(page)).toHaveText('Switchyard');
    await expect(page.locator('body')).toBeFocused();

    await open(page, '/topics?view=map&topic=gone&entry=work:gone');
    await expect(page.getByText('There is no topic called “gone”. There is no published piece called “work:gone”. Showing Distributed systems instead.')).toBeVisible();
    await expect(map(page).locator('[data-card]')).toHaveCount(6);

    await open(page, '/topics?view=map&entry=projects:chill-pixel');
    await expect(map(page).locator('[data-card]')).toHaveCount(1);
    await expect(map(page)).toContainText('Not filed under a topic');
    await expect(map(page)).toContainText('Nothing else is linked to this one yet.');

    await page.goto('/topics?view=graph');
    await expect(page.getByRole('list', { name: 'Topics' }).getByRole('listitem')).toHaveCount(8);
    await expect(map(page)).toHaveCount(0);
  });

  test('is fetched only when it is opened', async ({ page }) => {
    const scripts: string[] = [];
    page.on('request', (r) => scripts.push(r.url()));
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.goto('/topics', { waitUntil: 'networkidle' });
    expect(scripts.filter((u) => /TopicMap[^/]*\.js/.test(u))).toEqual([]);
    await page.getByRole('link', { name: 'See how the work connects' }).click();
    await expect(map(page)).toBeVisible();
    expect(scripts.filter((u) => /TopicMap[^/]*\.js/.test(u))).toHaveLength(1);
  });

  test('says so when its script cannot be fetched', async ({ page }) => {
    await page.route(/TopicMap[^/]*\.js/, (r) => r.abort());
    await page.goto('/topics?view=map');
    await expect(page.getByText('The map did not load.')).toBeVisible();
    await page.getByRole('link', { name: 'Back to the list of topics' }).click();
    await expect(page.getByRole('list', { name: 'Topics' })).toBeVisible();
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the directory is still there to read', async ({ page }) => {
    await page.goto('/topics/');
    await expect(page.getByRole('heading', { level: 2, name: 'Distributed systems' })).toBeVisible();
    await expect(page.getByText('orchestration, partial failure, retries')).toBeVisible();
  });
});

/** Text boxes on the map that overlap each other, or that a line runs through. */
const collisions = (page: Page) =>
  map(page).evaluate((root) => {
    const labels = Array.from(root.querySelectorAll<HTMLElement>('nav a, h2, h3, [data-card], [data-card] + div > p, :scope > p'))
      .filter((el) => el.getClientRects().length)
      .map((el) => {
        // A card is measured by its visible text: the lines end at the mark in its left padding.
        const parts = el.dataset.card ? Array.from(el.children).filter((c) => c.tagName !== 'svg') : [el];
        const boxes = parts.map((c) => c.getBoundingClientRect());
        const box = {
          left: Math.min(...boxes.map((r) => r.left)),
          right: Math.max(...boxes.map((r) => r.right)),
          top: Math.min(...boxes.map((r) => r.top)),
          bottom: Math.max(...boxes.map((r) => r.bottom)),
        };
        return { name: el.textContent ?? '', box };
      });
    const found: string[] = [];
    labels.forEach((a, i) => {
      for (const b of labels.slice(i + 1)) {
        if (a.box.left < b.box.right - 1 && b.box.left < a.box.right - 1 && a.box.top < b.box.bottom - 1 && b.box.top < a.box.bottom - 1) found.push(`${a.name} / ${b.name}`);
      }
    });
    const lines = Array.from(root.querySelectorAll<SVGPathElement>(':scope > svg path')).filter((p) => p.getClientRects().length);
    const at = root.getBoundingClientRect();
    for (const line of lines) {
      const length = line.getTotalLength();
      for (const { name, box } of labels) {
        for (let k = 0; k <= 60; k++) {
          const p = line.getPointAtLength((length * k) / 60);
          const [x, y] = [p.x + at.left, p.y + at.top];
          if (x > box.left && x < box.right && y > box.top && y < box.bottom) {
            found.push(`line through ${name}`);
            break;
          }
        }
      }
    }
    return { found, lines: lines.length };
  });

for (const width of [320, 375, 768, 901, 1024, 1280, 1440]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    test('no label overlaps another, no line crosses one, and nothing runs off the side', async ({ page }) => {
      for (const [query, wideLines] of [
        ['', 6],
        ['&topic=agentic-ai&entry=projects:agentops-rag', 12],
        ['&topic=observability&entry=work:eu-dsa-pipeline', 7],
        ['&topic=distributed-systems&entry=writing:error-isolation-batch-pipelines', 10],
      ] as const) {
        await open(page, `/topics?view=map${query}`);
        const wide = width > 900;
        await expect.poll(async () => (await collisions(page)).lines, query).toBe(wide ? wideLines : 0);
        expect((await collisions(page)).found, query).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), query).toBeLessThanOrEqual(0);
      }
      if (width === 375 || width === 1440) await expectAccessible(page);
    });
  });
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });
  test('nests the linked work under the selected entry and keeps the current topic in view', async ({ page }) => {
    await open(page, '/topics?view=map&topic=observability');
    await expect(spot(page, 'topic:observability')).toBeInViewport({ ratio: 1 });
    await spot(page, 'projects:agent-replay').click();
    await expect(selected(page)).toBeFocused();
    const top = async (id: string) => (await card(page, id).boundingBox())!.y;
    const order = [await top('projects:agent-replay'), await top('linked:writing:rendering-50k-agent-spans-at-60fps'), await top('writing:what-production-agents-need')];
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    for (const link of await map(page).locator('nav a, a[data-spot^="read:"]').all()) {
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
  });
});

test.describe('the Angles pointer', () => {
  test.use({ viewport: { width: 1280, height: 820 }, reducedMotion: 'no-preference' });
  test('brackets a card, follows the space between columns and gives way to text', async ({ page }) => {
    await open(page, SWITCHYARD);
    const angles = page.locator('#fireflies');
    const span = () => angles.locator('path').evaluate((el) => Math.round((el as SVGPathElement).getBBox().width));
    const box = (await card(page, 'projects:switchyard').boundingBox())!;
    await page.mouse.move(box.x + box.width - 40, box.y + 20);
    await expect.poll(span).toBe(Math.round(box.width + 20));
    await page.mouse.move(box.x + box.width + 30, box.y + 60);
    await expect.poll(span).toBe(20);
    const read = (await spot(page, 'read:projects:switchyard').boundingBox())!;
    await page.mouse.move(read.x + 20, read.y + read.height / 2);
    await expect.poll(span).toBe(Math.round(read.width + 20));

    const sources = page.getByText('A piece joins a topic through its own tags');
    await sources.scrollIntoViewIfNeeded();
    const text = (await sources.boundingBox())!;
    await page.mouse.move(text.x + 30, text.y + 28);
    await expect(angles).toHaveCount(0);
    expect(await sources.evaluate((el) => getComputedStyle(el).cursor)).not.toBe('none');
  });

  test('stays away, and nothing moves, with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, SWITCHYARD);
    await spot(page, 'projects:switchyard').hover();
    await expect(page.locator('#fireflies')).toHaveCount(0);
    const running = await map(page).evaluate((el) => el.getAnimations({ subtree: true }).filter((a) => Number(a.effect?.getComputedTiming().duration) > 1).length);
    expect(running).toBe(0);
  });
});
