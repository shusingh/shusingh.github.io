import { expect, test, type Locator, type Page } from '@playwright/test';

import { expectAccessible } from './a11y';

import { caseOverviews } from '../../src/data/overviews';
import type { Walkthrough } from '../../src/data/types';
import { projectWalkthroughs } from '../../src/data/walkthroughs-projects';
import { workWalkthroughs } from '../../src/data/walkthroughs-work';

/*
 * The architecture walkthroughs: every step of every scenario stepped through with the keyboard, its highlight
 * and section link checked against the dataset, the focused view opened and closed, and the states checked with axe.
 */

const all: Walkthrough[] = [...workWalkthroughs, ...projectWalkthroughs];
const routeOf = (w: Walkthrough) => `/${w.id.replace(':', '/')}`;

const section = (page: Page) => page.locator('section[aria-label="How it works"]');

async function openInline(page: Page, w: Walkthrough) {
  await page.goto(routeOf(w));
  const root = section(page);
  await expect(root).toBeVisible();
  await expect(root.getByRole('heading', { name: 'How it works' })).toBeVisible();
  await expect(root.getByText(w.summary)).toBeVisible();
  const toggle = root.getByRole('button', { name: 'Step through it' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(root.getByRole('button', { name: 'Hide the walkthrough' })).toHaveAttribute('aria-expanded', 'true');
  return root.locator('[data-variant="inline"]');
}

/** Opens the walkthrough the way a reader would at this width: in place on wide screens, in the focused view on narrow ones. */
async function openAny(page: Page, w: Walkthrough, width: number) {
  if (width >= 720) return openInline(page, w);
  await page.goto(routeOf(w));
  await section(page).getByRole('button', { name: 'Step through it' }).click();
  return page.getByRole('dialog', { name: w.title }).locator('[data-variant="focused"]');
}

/** Labels of schematic parts that spill out of their box, which is what a word too long for its box does. */
const spilledLabels = (view: Locator) =>
  view
    .locator('[data-node-id]')
    .evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map((e) => e.textContent));

const ids = (locator: Locator, attr: string) => locator.evaluateAll((els, a) => els.map((e) => e.getAttribute(a)!).sort(), attr);

/** Checks the view shows step `k` of scenario `s` exactly as the data defines it. */
async function expectStep(page: Page, view: Locator, w: Walkthrough, s: number, k: number) {
  const scenario = w.scenarios[s];
  const step = scenario.steps[k];
  const panel = view.locator('[data-step]');
  await expect(panel).toHaveAttribute('data-scenario', scenario.id);
  await expect(panel).toHaveAttribute('data-step', String(k));
  const single = scenario.steps.length === 1;
  // A one-step scenario has no counter, no stepper and no list of steps: they would only repeat the step.
  if (single) await expect(panel.getByText(/^Step \d+ of/)).toHaveCount(0);
  else await expect(panel.getByText(`Step ${k + 1} of ${scenario.steps.length}`)).toBeVisible();
  await expect(panel.getByRole('heading', { level: 3 })).toHaveText(step.title);
  await expect(panel.getByText(step.text, { exact: true })).toBeVisible();
  await expect(panel.getByText(step.basis === 'described' ? 'Described in the article' : 'Simplified explanation', { exact: true })).toBeVisible();
  expect(await ids(view.locator('[data-node-id][data-emphasis="active"]'), 'data-node-id')).toEqual([...step.nodes].sort());
  expect(await ids(view.locator('[data-edge-id][data-active]'), 'data-edge-id')).toEqual([...step.edges].sort());
  const link = panel.locator('a[href*="?section="]');
  await expect(link).toHaveAttribute('href', `${routeOf(w)}?section=${step.source}`);
  expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(24);
  await expect(page.locator(`[id="${step.source}"]`)).toHaveCount(1);
  // The text view holds the same sequence, with this step marked current, in a disclosure that starts closed.
  const steps = view.locator('details', { hasText: 'The steps in order' });
  if (single) {
    await expect(steps).toHaveCount(0);
    await expect(view.locator('ol')).toHaveCount(0);
    for (const name of ['Previous', 'Next', 'Restart']) await expect(view.getByRole('button', { name, exact: true })).toHaveCount(0);
    return;
  }
  const items = steps.locator('ol > li');
  await expect(items).toHaveCount(scenario.steps.length);
  await expect(items.nth(k)).toHaveAttribute('aria-current', 'step');
  await expect(view.locator('ol > li[aria-current]')).toHaveCount(1);
}

for (const w of all) {
  test.describe(w.id, () => {
    test('steps through every scenario with the keyboard', async ({ page }) => {
      const view = await openInline(page, w);
      const next = view.getByRole('button', { name: 'Next', exact: true });
      const restart = view.getByRole('button', { name: 'Restart', exact: true });
      for (let s = 0; s < w.scenarios.length; s++) {
        if (w.scenarios.length > 1) {
          const chip = view.locator(`[data-scenario-id="${w.scenarios[s].id}"]`);
          await expect(chip).toContainText(w.scenarios[s].label);
          if (w.scenarios[s].kind === 'failure') await expect(chip).toContainText('Failure path');
          await chip.focus();
          await page.keyboard.press('Enter');
          await expect(chip).toHaveAttribute('aria-pressed', 'true');
        }
        await expectStep(page, view, w, s, 0);
        const total = w.scenarios[s].steps.length;
        if (total === 1) continue;
        await expect(view.getByRole('button', { name: 'Previous', exact: true })).toHaveAttribute('aria-disabled', 'true');
        for (let k = 1; k < total; k++) {
          await next.focus();
          await page.keyboard.press('Enter');
          await expectStep(page, view, w, s, k);
        }
        // Next at the last step stays put and keeps focus.
        await expect(next).toHaveAttribute('aria-disabled', 'true');
        await next.focus();
        await page.keyboard.press('Enter');
        await expect(next).toBeFocused();
        await expectStep(page, view, w, s, total - 1);
        const previous = view.getByRole('button', { name: 'Previous', exact: true });
        await previous.focus();
        await page.keyboard.press('Enter');
        await expectStep(page, view, w, s, total - 2);
        await next.focus();
        await page.keyboard.press('Enter');
        await restart.focus();
        await page.keyboard.press('Space');
        await expectStep(page, view, w, s, 0);
      }
    });

    test('selects a part with the keyboard and shows what it does', async ({ page }) => {
      const view = await openInline(page, w);
      const node = w.nodes[0];
      const button = view.locator(`[data-node-id="${node.id}"]`);
      await expect(button).toHaveRole('button');
      // Each part's box relative to the schematic, so scrolling the page to the focused part does not count.
      const boxes = () =>
        view.locator('[data-node-id]').evaluateAll((els) =>
          els.map((e) => {
            const r = e.getBoundingClientRect();
            const c = e.parentElement!.getBoundingClientRect();
            return [r.left - c.left, r.top - c.top, r.width, r.height].map((v) => v.toFixed(1)).join(' ');
          }),
        );
      await page.evaluate(() => document.fonts.ready);
      await page.locator('main > div').evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)));
      const before = await boxes();
      await button.focus();
      await page.keyboard.press('Enter');
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      // Selecting moves nothing.
      expect(await boxes()).toEqual(before);
      await expect(view.getByText(node.responsibility, { exact: true })).toBeVisible();
      const neighbours = w.edges.filter((e) => e.from === node.id || e.to === node.id);
      expect(await ids(view.locator('[data-edge-id][data-active]'), 'data-edge-id')).toEqual(neighbours.map((e) => e.id).sort());
      await page.keyboard.press('Space');
      await expect(button).toHaveAttribute('aria-pressed', 'false');
      // "Back to the step" returns focus to the part it closes the details of.
      await page.keyboard.press('Enter');
      await view.getByRole('button', { name: 'Back to the step' }).click();
      await expect(button).toHaveAttribute('aria-pressed', 'false');
      await expect(button).toBeFocused();
      await expect(view.getByText(node.responsibility, { exact: true })).toHaveCount(0);
      // The steps in order and what the article does not cover, each in a disclosure that starts closed.
      const steps = view.locator('details', { hasText: 'The steps in order' });
      await expect(steps).not.toHaveAttribute('open');
      await expect(steps.locator('ol')).toBeHidden();
      await steps.locator('summary').click();
      await expect(steps.locator('ol > li').first()).toBeVisible();
      await expect(steps.getByText('the article states this behaviour.')).toBeVisible();
      const omissions = view.locator('details', { hasText: 'Not covered in the article' });
      await expect(omissions).not.toHaveAttribute('open');
      await omissions.locator('summary').click();
      for (const o of w.omissions) await expect(omissions.getByText(o, { exact: true })).toBeVisible();
      // Nodes are reached in reading order: column by column, top to bottom.
      const order = [...w.nodes].sort((a, b) => a.col - b.col || a.row - b.row).map((n) => n.id);
      expect(await view.locator('[data-node-id]').evaluateAll((els) => els.map((e) => e.getAttribute('data-node-id')))).toEqual(order);
      await expectAccessible(page, 'section[aria-label="How it works"]');
    });

    test('opens and closes the focused view', async ({ page }) => {
      await page.goto(routeOf(w));
      const root = section(page);
      await expectAccessible(page, 'section[aria-label="How it works"]');
      const opener = root.getByRole('button', { name: 'Open focused view' });
      await opener.click();
      const dialog = page.getByRole('dialog', { name: w.title });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused();
      const view = dialog.locator('[data-variant="focused"]');
      await expectStep(page, view, w, 0, 0);
      await view.getByRole('button', { name: 'Next', exact: true }).click();
      await expectStep(page, view, w, 0, 1);
      await expectAccessible(page, 'dialog');
      await view.locator(`[data-node-id="${w.nodes[1].id}"]`).click();
      await expect(view.getByText(w.nodes[1].responsibility, { exact: true })).toBeVisible();
      await expectAccessible(page, 'dialog');
      await view.getByRole('button', { name: 'Back to the step' }).click();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(opener).toBeFocused();
      // The inline view picks up the step the focused view left at.
      await root.getByRole('button', { name: 'Step through it' }).click();
      await expectStep(page, root.locator('[data-variant="inline"]'), w, 0, 1);
      await opener.click();
      await expect(dialog).toBeVisible();
      await dialog.getByRole('button', { name: 'Close' }).click();
      await expect(dialog).toBeHidden();
      await expect(opener).toBeFocused();
    });

    test('opens in the focused view on a 390 px screen, drawn top to bottom', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(routeOf(w));
      const root = section(page);
      // The plate stays collapsed: one button, which opens the focused view rather than expanding in place.
      await expect(root.getByRole('button')).toHaveCount(1);
      const step = root.getByRole('button', { name: 'Step through it' });
      await expect(step).toHaveAttribute('aria-haspopup', 'dialog');
      await expect(step).not.toHaveAttribute('aria-expanded');
      await step.click();
      const dialog = page.getByRole('dialog', { name: w.title });
      await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused();
      const view = dialog.locator('[data-variant="focused"]');
      await expect(view.locator('[data-orientation]')).toHaveAttribute('data-orientation', 'down');
      await expectStep(page, view, w, 0, 0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      // The dialog scrolls by itself, so it must not scroll sideways either.
      expect(await dialog.evaluate((d) => d.scrollWidth - d.clientWidth)).toBeLessThanOrEqual(0);
      expect(await spilledLabels(view)).toEqual([]);
      // Whatever still scrolls sideways says so: a labelled region with a fade at the end that has more.
      const scroller = view.locator('[data-orientation]').locator('..');
      if (await scroller.evaluate((el) => el.scrollWidth > el.clientWidth + 1)) {
        await expect(view.getByRole('region', { name: `Schematic: ${w.title}` })).toBeVisible();
        await expect(scroller.locator('..')).toHaveAttribute('data-more-after', '');
      }
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(step).toBeFocused();
    });
  });
}

test.describe('specific paths', () => {
  test('Roundhouse goes create, admission, pool or snapshot, microVM, guest agent, teardown', async ({ page }) => {
    const w = all.find((x) => x.id === 'projects:roundhouse')!;
    const view = await openInline(page, w);
    const next = view.getByRole('button', { name: 'Next', exact: true });
    const first = new Map<string, number>();
    const titles: string[] = [];
    for (let k = 0; k < w.scenarios[0].steps.length; k++) {
      for (const id of await ids(view.locator('[data-node-id][data-emphasis="active"]'), 'data-node-id')) if (!first.has(id)) first.set(id, k);
      titles[k] = (await view.locator('[data-step] h3').textContent()) ?? '';
      if (k < w.scenarios[0].steps.length - 1) await next.click();
    }
    // The step at which each part first takes part in the path.
    const at = (id: string) => first.get(id) ?? Infinity;
    expect(at('agents')).toBe(0);
    expect(at('api')).toBe(0);
    expect(at('admission')).toBe(0);
    expect(at('admission')).toBeLessThan(at('pool'));
    expect(at('pool')).toBeLessThan(at('templates'));
    expect(at('templates')).toBeLessThan(at('vmm'));
    expect(at('vmm')).toBeLessThan(at('guest'));
    expect(titles[1]).toBe('Claim from the warm pool');
    expect(titles[2]).toBe('Otherwise, restore a template');
    expect(titles.at(-1)).toBe('Teardown');
    await expect(view.locator('[data-node-id="vmm"]')).toHaveAttribute('data-emphasis', 'active');
  });

  test('ComplianceIQ keeps grounded answers apart from approved actions', async ({ page }) => {
    const w = all.find((x) => x.id === 'work:maverick-iq')!;
    const view = await openInline(page, w);
    const actionPath = ['approval', 'gateway', 'downstream'];
    const answerPath = ['grounding', 'answer'];
    for (const scenario of w.scenarios) {
      await view.locator(`[data-scenario-id="${scenario.id}"]`).click();
      const used = new Set<string>();
      for (let k = 0; k < scenario.steps.length; k++) {
        for (const id of await ids(view.locator('[data-node-id][data-emphasis="active"]'), 'data-node-id')) used.add(id);
        if (k < scenario.steps.length - 1) await view.getByRole('button', { name: 'Next', exact: true }).click();
      }
      if (scenario.id === 'act') {
        for (const id of actionPath) expect(used.has(id), id).toBe(true);
        for (const id of answerPath) expect(used.has(id), id).toBe(false);
      } else {
        for (const id of answerPath) expect(used.has(id), `${scenario.id} ${id}`).toBe(true);
        for (const id of actionPath) expect(used.has(id), `${scenario.id} ${id}`).toBe(false);
      }
    }
  });

  test('a step link leads to its section, from the focused view too', async ({ page }) => {
    const w = all.find((x) => x.id === 'projects:roundhouse')!;
    const view = await openInline(page, w);
    await view.getByRole('button', { name: 'Next', exact: true }).click();
    await view.getByRole('button', { name: 'Next', exact: true }).click();
    const source = w.scenarios[0].steps[2].source;
    await view.locator('[data-step] a').click();
    await expect(page).toHaveURL(new RegExp(`\\?section=${source}$`));
    const heading = page.locator(`[id="${source}"]`);
    await expect(heading).toBeInViewport();
    await expect(heading).toBeFocused();

    await section(page).getByRole('button', { name: 'Open focused view' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('[data-step] a').click();
    await expect(dialog).toBeHidden();
    await expect(heading).toBeInViewport();
    await expect(heading).toBeFocused();
  });

  test('gives the focused view 44 px touch targets for Close and the section link', async ({ browser, browserName }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium emulates a coarse pointer.');
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await page.goto(routeOf(all[0]));
    expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
    await section(page).getByRole('button', { name: 'Step through it' }).click();
    const dialog = page.getByRole('dialog');
    const close = dialog.getByRole('button', { name: 'Close' });
    expect((await close.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    // The section link keeps its look but takes a 44 px tall touch.
    const hit = await dialog.locator('[data-step] a[href*="?section="]').evaluate((a) => parseFloat(getComputedStyle(a, '::after').height));
    expect(hit).toBeGreaterThanOrEqual(44);
    await context.close();
  });

  test('shows one filled button at a time', async ({ page }) => {
    // No colour transitions, and the pointer away from the buttons, so the computed fills are the resting ones.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const view = await openInline(page, all[0]);
    await page.mouse.move(0, 0);
    const fill = (l: Locator) => l.evaluate((el) => getComputedStyle(el).backgroundColor);
    const hide = section(page).getByRole('button', { name: 'Hide the walkthrough' });
    const next = view.getByRole('button', { name: 'Next', exact: true });
    // The resting style, not the hover wash left by the click that opened the walkthrough.
    await page.mouse.move(0, 0);
    await expect.poll(() => fill(hide)).toBe('rgba(0, 0, 0, 0)');
    expect(await fill(next)).not.toBe('rgba(0, 0, 0, 0)');
  });

  test('a one-step scenario is a single step, without a stepper', async ({ page }) => {
    const w = all.find((x) => x.id === 'projects:roundhouse')!;
    const s = w.scenarios.findIndex((x) => x.steps.length === 1);
    expect(s).toBeGreaterThan(-1);
    const view = await openInline(page, w);
    await view.locator(`[data-scenario-id="${w.scenarios[s].id}"]`).click();
    await expectStep(page, view, w, s, 0);
    await expect(view.getByText('The steps in order')).toHaveCount(0);
    await expectAccessible(page, 'section[aria-label="How it works"]');
  });

  test('keeps the current step in view of a schematic that scrolls sideways', async ({ page }) => {
    await page.setViewportSize({ width: 720, height: 900 });
    const w = all.find((x) => x.id === 'projects:roundhouse')!;
    const view = await openInline(page, w);
    const scroller = view.locator('[data-orientation]').locator('..');
    expect(await scroller.evaluate((el) => el.scrollWidth > el.clientWidth + 1)).toBe(true);
    await expect(scroller.locator('..')).toHaveAttribute('data-more-after', '');
    const next = view.getByRole('button', { name: 'Next', exact: true });
    for (let k = 1; k < w.scenarios[0].steps.length; k++) {
      await next.dispatchEvent('click');
      await expect(view.locator('[data-step]')).toHaveAttribute('data-step', String(k));
      // Wait for the box to settle, then every part in this step lies inside its visible width.
      await expect
        .poll(() =>
          scroller.evaluate((el) => {
            const box = el.getBoundingClientRect();
            return [...el.querySelectorAll('[data-emphasis="active"]')].every((n) => {
              const r = n.getBoundingClientRect();
              return r.left >= box.left - 1 && r.right <= box.right + 1;
            });
          }),
        )
        .toBe(true);
    }
    await expect(scroller.locator('..')).toHaveAttribute('data-more-before', '');
  });

  test('shows the schematic and the current step together in the focused view at 1440 by 900', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const w of all) {
      await page.goto(routeOf(w));
      await section(page).getByRole('button', { name: 'Open focused view' }).click();
      const dialog = page.getByRole('dialog', { name: w.title });
      const view = dialog.locator('[data-variant="focused"]');
      for (const part of [view.locator('[data-orientation]'), view.getByRole('button', { name: 'Next', exact: true }), view.locator('[data-step] h3 + p')]) {
        const box = (await part.boundingBox())!;
        expect(box.y, w.id).toBeGreaterThanOrEqual(0);
        expect(box.y + box.height, w.id).toBeLessThanOrEqual(900);
      }
      expect(await dialog.evaluate((d) => d.scrollTop)).toBe(0);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    }
  });

  for (const width of [1440, 1024, 720, 390, 320]) {
    test(`keeps every schematic label on whole words at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const w of all) {
        const view = await openAny(page, w, width);
        await expect(view.locator('[data-node-id]').first()).toBeVisible();
        expect(await spilledLabels(view), w.id).toEqual([]);
        if (width >= 720) {
          // The focused view's larger labels, too.
          await section(page).getByRole('button', { name: 'Open focused view' }).click();
          expect(await spilledLabels(page.getByRole('dialog').locator('[data-variant="focused"]')), `${w.id} focused`).toEqual([]);
        }
      }
    });
  }

  test('belongs to the full case study, not its overview', async ({ page }) => {
    for (const o of caseOverviews) {
      const route = `/${o.id.replace(':', '/')}`;
      await page.goto(`${route}?view=overview`);
      // The overview is the section that stands in for the article body.
      await expect(page.locator('section[data-article-body]')).toBeVisible();
      await expect(section(page)).toHaveCount(0);
      await page.goto(route);
      await expect(section(page)).toHaveCount(all.some((w) => w.id === o.id) ? 1 : 0);
    }
  });

  test('prints a static version with the legend and every scenario in order', async ({ page }) => {
    const w = all.find((x) => x.id === 'work:disco-ta')!;
    await page.goto(routeOf(w));
    await page.emulateMedia({ media: 'print' });
    const root = section(page);
    await expect(root.getByRole('button', { name: 'Step through it' })).toBeHidden();
    for (const scenario of w.scenarios) {
      await expect(root.getByRole('heading', { name: scenario.label })).toBeVisible();
      for (const step of scenario.steps) await expect(root.getByText(step.text, { exact: true })).toBeVisible();
    }
    await expect(root.getByText('Direction of a call or data')).toBeVisible();
    await expect(root.getByText('the article states this behaviour.')).toBeVisible();
    await expect(root.getByText(w.omissions[0])).toBeVisible();
  });

  test('fits every printed schematic label inside its box at paper width', async ({ page }) => {
    // About the printable width of an A4 page with the site's 15 mm margins.
    await page.setViewportSize({ width: 680, height: 1000 });
    await page.emulateMedia({ media: 'print' });
    for (const w of all) {
      await page.goto(routeOf(w));
      const nodes = section(page).locator('[data-kind]');
      await expect(nodes.first()).toBeVisible();
      const spills = await nodes.evaluateAll((els) =>
        els.filter((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent),
      );
      expect(spills, w.id).toEqual([]);
    }
    await expectAccessible(page, 'section[aria-label="How it works"]');
  });

  test('has no walkthrough where the data has none, and animates nothing under reduced motion', async ({ page }) => {
    await page.goto('/projects/jotdown');
    await page.locator('h1').first().waitFor();
    await expect(section(page)).toHaveCount(0);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const view = await openInline(page, all[0]);
    const duration = await view.locator('[data-node-id]').first().evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(duration.split(',').every((d) => parseFloat(d) < 0.01)).toBe(true);
  });
});
