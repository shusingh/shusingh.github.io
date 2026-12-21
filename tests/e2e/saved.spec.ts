import { expect, test, type Page } from '@playwright/test';

import { expectAccessible } from './a11y';

// Saved items and the opt-in reading history: saving from an entry page, the /saved page, clearing with Undo,
// cross-tab updates, and honest behaviour when storage is blocked, corrupted or full.

const essay = { route: '/writing/four-queues-one-gpu', title: 'Four queues, one GPU', id: 'writing:four-queues-one-gpu' };
const other = { route: '/writing/delete-more-features', title: 'Delete more features', id: 'writing:delete-more-features' };
const project = { route: '/projects/roundhouse', title: 'Roundhouse', id: 'projects:roundhouse' };

const LOCAL = 'Saved in this browser.';
const SESSION = 'Saved until you close this tab, because this browser blocks long-term storage.';
const MEMORY = 'Not saved after you leave this page, because this browser blocks storage.';

// The toggle's label follows its state: "Save", then "Saved" once pressed.
const saveButton = (page: Page) => page.getByRole('button', { name: /^Saved?$/ });
// Entries in a section of /saved: list items with a heading (the empty state's discovery links have none).
const entriesIn = (page: Page, region: string) =>
  page.getByRole('region', { name: region }).getByRole('listitem').filter({ has: page.getByRole('heading') });
const savedList = (page: Page) => entriesIn(page, 'Saved items');
const historyList = (page: Page) => entriesIn(page, 'Recently read');
const historySwitch = (page: Page) => page.getByRole('switch', { name: 'Keep a list of what I read' });

const stored = (page: Page, name: string) => page.evaluate((key) => localStorage.getItem(key), `grain:v1:${name}`);

async function openEntry(page: Page, route: string) {
  await page.goto(route);
  await page.locator('h1').first().waitFor();
}

/** Goes to /saved within the page (no reload), the way a visitor does: from the search dialog's Saved link. */
async function openSavedFromSearch(page: Page) {
  await page.getByRole('banner').getByRole('button', { name: 'Search' }).click();
  await page.getByRole('dialog').getByRole('link', { name: /^Saved/ }).click();
  await expect(page).toHaveURL(/\/saved$/);
}

test.describe('saved items', () => {
  test('save an essay, find it on /saved, remove it and undo', async ({ page }) => {
    await openEntry(page, essay.route);
    const toggle = saveButton(page);
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expectAccessible(page, '[data-save-toggle]');

    await expect(toggle).toHaveText('Save');
    // The row offers no separate way to the saved list; search and /saved itself do.
    await expect(page.getByRole('link', { name: 'View saved' })).toHaveCount(0);

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(toggle).toHaveText('Saved');
    // Stored for good, so there is no note about how long the save lasts.
    await expect(toggle).not.toHaveAttribute('aria-describedby');
    await expectAccessible(page, '[data-save-toggle]');
    // Saving, unsaving and saving again leaves one record.
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    const items = JSON.parse((await stored(page, 'saved')) ?? '[]');
    expect(items.map((i: { id: string }) => i.id)).toEqual([essay.id]);

    await openSavedFromSearch(page);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    await expect(page.getByText(LOCAL)).toBeVisible();
    await expect(page.getByText('Saved items stay on this device and are not shared across browsers or devices.')).toBeVisible();
    await expect(savedList(page)).toHaveCount(1);
    await expect(savedList(page).first()).toContainText('Essay');
    await expect(savedList(page).getByRole('link', { name: essay.title })).toHaveAttribute('href', essay.route);
    await expectAccessible(page, 'main');

    await page.getByRole('button', { name: `Remove ${essay.title} from saved` }).click();
    await expect(savedList(page)).toHaveCount(0);
    await expect(page.getByRole('status').filter({ hasText: `Removed ${essay.title}.` })).toBeVisible();
    const undo = page.getByRole('button', { name: 'Undo' });
    await expect(undo).toBeFocused();
    // The empty state leads back to discovery.
    const discover = page.getByRole('navigation', { name: 'Find something to read' });
    for (const name of ['Work', 'Projects', 'Writing', 'Topics']) await expect(discover.getByRole('link', { name })).toBeVisible();
    await expectAccessible(page, 'main');

    // Undo puts the item back, returns focus to it and says so.
    await undo.click();
    await expect(savedList(page)).toHaveCount(1);
    await expect(undo).toHaveCount(0);
    await expect(page.getByRole('button', { name: `Remove ${essay.title} from saved` })).toBeFocused();
    await expect(page.getByRole('region', { name: 'Saved items' }).getByRole('status')).toHaveText(`Restored ${essay.title}.`);
    await expectAccessible(page, 'main');

    // The state matches on the entry page, and nothing private went into the address.
    await page.getByRole('link', { name: essay.title }).click();
    await expect(saveButton(page)).toHaveAttribute('aria-pressed', 'true');
    const address = new URL(page.url());
    expect(address.search + address.hash).toBe('');
  });

  test('works from the keyboard, with one Undo per section', async ({ page }) => {
    await openEntry(page, essay.route);
    await saveButton(page).focus();
    await page.keyboard.press('Space');
    await expect(saveButton(page)).toHaveAttribute('aria-pressed', 'true');

    await page.goto('/saved');
    await historySwitch(page).focus();
    await page.keyboard.press('Space');
    await expect(historySwitch(page)).toBeChecked();
    await openEntry(page, project.route);
    await page.goto('/saved');

    await page.getByRole('button', { name: `Remove ${essay.title} from saved` }).focus();
    await page.keyboard.press('Enter');
    await expect(savedList(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Clear recently read' }).focus();
    await page.keyboard.press('Enter');
    await expect(historyList(page)).toHaveCount(0);

    // Two offers at once: each Undo is described by what it reverses.
    const undos = page.getByRole('button', { name: 'Undo' });
    await expect(undos).toHaveCount(2);
    await expect(undos.nth(0)).toHaveAccessibleDescription(`Removed ${essay.title}.`);
    await expect(undos.nth(1)).toHaveAccessibleDescription('Recently read cleared. Saved items are unchanged.');
    await expect(undos.nth(1)).toBeFocused();
    await expectAccessible(page, 'main');

    await page.keyboard.press('Enter');
    await expect(historyList(page)).toHaveCount(1);
    await expect(page.getByRole('heading', { name: 'Recently read' })).toBeFocused();
    await expect(savedList(page)).toHaveCount(0);
    await expect(page.getByRole('region', { name: 'Recently read' }).getByRole('status')).toHaveText('Recently read restored.');
    await undos.first().focus();
    await page.keyboard.press('Enter');
    await expect(savedList(page)).toHaveCount(1);
    await expect(page.getByRole('button', { name: `Remove ${essay.title} from saved` })).toBeFocused();
  });

  test('two tabs stay in step', async ({ context }) => {
    const entryTab = await context.newPage();
    const savedTab = await context.newPage();
    await openEntry(entryTab, project.route);
    await savedTab.goto('/saved');
    await expect(savedList(savedTab)).toHaveCount(0);

    await saveButton(entryTab).click();
    await expect(savedList(savedTab)).toHaveCount(1);
    await expect(savedList(savedTab).first()).toContainText('Project');

    await savedTab.getByRole('button', { name: `Remove ${project.title} from saved` }).click();
    await expect(saveButton(entryTab)).toHaveAttribute('aria-pressed', 'false');
  });
});

test.describe('reading history', () => {
  test('is off by default, records in order when on, and clears without touching bookmarks', async ({ page }) => {
    // Off: opening an entry records nothing.
    await openEntry(page, other.route);
    await saveButton(page).click();
    expect(await stored(page, 'history')).toBeNull();

    await page.goto('/saved');
    await expect(historySwitch(page)).not.toBeChecked();
    await expect(historyList(page)).toHaveCount(0);
    await historySwitch(page).check();
    await expectAccessible(page, 'main');

    await openEntry(page, essay.route);
    await openEntry(page, project.route);
    await openEntry(page, essay.route);
    await page.goto('/saved');
    await expect(historySwitch(page)).toBeChecked();
    await expect(historyList(page)).toHaveCount(2);
    await expect(historyList(page).nth(0)).toContainText(essay.title);
    await expect(historyList(page).nth(1)).toContainText(project.title);
    await expectAccessible(page, 'main');

    await page.getByRole('button', { name: 'Clear recently read' }).click();
    await expect(historyList(page)).toHaveCount(0);
    await expect(page.getByRole('status').filter({ hasText: 'Recently read cleared.' })).toBeVisible();
    await expect(savedList(page)).toHaveCount(1);
    await expect(savedList(page).first()).toContainText(other.title);
    await expectAccessible(page, 'main');

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(historyList(page)).toHaveCount(2);

    // Off again: visits stop being recorded, and the earlier list stays until cleared.
    await historySwitch(page).uncheck();
    await openEntry(page, other.route);
    await page.goto('/saved');
    await expect(historyList(page)).toHaveCount(2);
    await expect(historyList(page).nth(0)).toContainText(essay.title);
  });
});

test.describe('other stored data', () => {
  test('recent searches and reading positions clear separately, with counts and Undo', async ({ page }) => {
    await page.addInitScript(() => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('grain:v1:searches', JSON.stringify(['retrieval', 'gpu']));
      const at = { section: '', within: 0, progress: 0.4, at: 1 };
      localStorage.setItem('grain:v1:positions', JSON.stringify({ 'writing:four-queues-one-gpu': at, 'projects:roundhouse': at }));
      localStorage.setItem('grain:v1:saved', JSON.stringify([{ id: 'work:maverick-iq', at: 1 }]));
    });
    await page.goto('/saved');
    await expect(page.getByText('2 recent searches')).toBeVisible();
    await expect(page.getByText('Reading positions in 2 entries')).toBeVisible();

    await page.getByRole('button', { name: 'Clear recent searches' }).click();
    await expect(page.getByText('No recent searches')).toBeVisible();
    await expect(page.getByText('Reading positions in 2 entries')).toBeVisible();
    await expect(savedList(page)).toHaveCount(1);
    await expectAccessible(page, 'main');
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByText('2 recent searches')).toBeVisible();

    await page.getByRole('button', { name: 'Clear reading positions' }).click();
    await expect(page.getByText('No reading positions')).toBeVisible();
    await expect(page.getByText('2 recent searches')).toBeVisible();
    expect(await stored(page, 'positions')).toBeNull();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByText('Reading positions in 2 entries')).toBeVisible();
  });
});

test.describe('storage problems', () => {
  test('blocked storage: the site still browses, saving lasts the visit, and the wording says so', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      for (const name of ['localStorage', 'sessionStorage']) {
        Object.defineProperty(window, name, {
          configurable: true,
          get() {
            throw new DOMException('Storage is blocked', 'SecurityError');
          },
        });
      }
    });
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Writing' }).click();
    await page.getByRole('link', { name: essay.title }).first().click();
    await expect(page.locator('h1').first()).toHaveText(essay.title);

    // Before saving, the toggle is already described by how long a save lasts here; once saved, the note shows.
    await expect(saveButton(page)).toHaveAccessibleDescription(MEMORY);
    await expect(page.locator('[data-save-toggle]').getByText(MEMORY)).toBeHidden();
    await saveButton(page).click();
    await expect(saveButton(page)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-save-toggle]').getByText(MEMORY)).toBeVisible();
    await expectAccessible(page, '[data-save-toggle]');
    await openSavedFromSearch(page);
    await expect(page.getByText(MEMORY)).toBeVisible();
    await expect(savedList(page)).toHaveCount(1);
    await expectAccessible(page, 'main');
    expect(errors).toEqual([]);
  });

  test('local storage blocked: falls back to this tab and says so', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() {
          throw new DOMException('Storage is blocked', 'SecurityError');
        },
      });
    });
    await openEntry(page, essay.route);
    await expect(saveButton(page)).toHaveAccessibleDescription(SESSION);
    await saveButton(page).click();
    await expect(page.locator('[data-save-toggle]').getByText(SESSION)).toBeVisible();
    await page.goto('/saved');
    await expect(page.getByText(SESSION)).toBeVisible();
    await expect(savedList(page)).toHaveCount(1);
  });

  test('a full store keeps working for the visit and stops promising persistence', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      const setItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key: string, value: string) {
        if (key === 'grain:v1:saved') throw new DOMException('Full', 'QuotaExceededError');
        return setItem.call(this, key, value);
      };
    });
    await openEntry(page, essay.route);
    await saveButton(page).click();
    await expect(saveButton(page)).toHaveAttribute('aria-pressed', 'true');
    // The failed write is noticed, and the toggle says the save lasts only this visit.
    await expect(page.locator('[data-save-toggle]').getByText(MEMORY)).toBeVisible();
    await openSavedFromSearch(page);
    await expect(savedList(page)).toHaveCount(1);
    await expect(page.getByText(MEMORY)).toBeVisible();
    await expect(page.getByText('They are not shared across browsers or devices.', { exact: false })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('corrupted and stale data is discarded, not trusted', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('grain:v1:saved', '{not json');
      localStorage.setItem('grain:v1:history-on', '"yes"');
      localStorage.setItem(
        'grain:v1:history',
        JSON.stringify([{ id: 'writing:no-such-essay', at: 3 }, { id: 'projects:roundhouse', at: 2 }, 'junk', { id: 'work:maverick-iq' }]),
      );
      localStorage.setItem('grain:v1:searches', JSON.stringify({ not: 'a list' }));
    });
    await page.goto('/saved');
    await expect(page.getByText('Nothing saved yet.', { exact: false })).toBeVisible();
    await expect(historySwitch(page)).not.toBeChecked();
    await expect(historyList(page)).toHaveCount(1);
    await expect(historyList(page).first()).toContainText(project.title);
    await expect(page.getByText('No recent searches')).toBeVisible();

    // Saving over corrupted data writes a clean record.
    await openEntry(page, essay.route);
    await saveButton(page).click();
    expect(JSON.parse((await stored(page, 'saved')) ?? 'null')).toEqual([{ id: essay.id, at: expect.any(Number) }]);
    expect(errors).toEqual([]);
  });
});
