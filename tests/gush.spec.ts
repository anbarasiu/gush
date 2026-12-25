import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { PROMPT_COUNT } from './prompt-count';

const TEXT = 'The rain came late this year,\nand every window in the house kept a small river of its own to remember it by, long after.\nI wrote your name in one.';
const editor = (page: Page) => page.getByLabel('Your writing');
const prompt = (page: Page) => page.locator('#prompt');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (e) => { throw e; });
  await page.goto('/');
  await expect(prompt(page)).not.toBeEmpty();
});

test('opens ready to write', async ({ page }) => {
  await expect(editor(page)).toBeFocused();
  await expect(button(page, 'Make a card')).toBeDisabled();
});

test('changing the prompt never touches the writing', async ({ page }) => {
  await editor(page).fill(TEXT);
  const before = await prompt(page).innerText();
  await button(page, 'Another prompt').click();
  await expect(prompt(page)).not.toHaveText(before, { ignoreCase: true });
  await page.locator('label', { hasText: 'Word' }).click();
  await expect(page.locator('#gloss')).not.toBeEmpty();
  await expect(editor(page)).toHaveValue(TEXT);
});

test('no prompt repeats until all have been seen', async ({ page }) => {
  await page.locator('label', { hasText: 'Word' }).click();
  const seen = new Set([await prompt(page).innerText()]);
  for (let i = 1; i < PROMPT_COUNT; i++) {
    await button(page, 'Another prompt').click();
    seen.add(await prompt(page).innerText());
  }
  expect(seen.size).toBe(PROMPT_COUNT);
});

test('a draft and its prompt survive a reload', async ({ page }) => {
  await editor(page).fill(TEXT);
  const before = await prompt(page).textContent();
  await page.reload();
  await expect(editor(page)).toHaveValue(TEXT);
  await expect(prompt(page)).toHaveText(before!);
});

test('delete, undo and reopen', async ({ page }) => {
  await editor(page).fill('First piece');
  await button(page, 'New piece').click();
  await expect(editor(page)).toHaveValue('');
  await editor(page).fill('Second piece');
  await button(page, 'Your pieces').click();
  await expect(page.locator('#pieces')).toHaveCSS('opacity', '1');
  const box = (await page.locator('#pieces').boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await button(page, 'Delete Second piece').click();
  await expect(page.locator('#list li')).toHaveCount(1);
  await button(page, 'Undo').click();
  await expect(page.locator('#list li')).toHaveCount(2);
  await expect(editor(page)).toHaveValue('Second piece');
  await page.locator('#list .open', { hasText: 'First piece' }).click();
  await expect(editor(page)).toHaveValue('First piece');
  await expect(editor(page)).toBeFocused();
});

test('pieces written in two tabs are both kept', async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto('/');
  await expect(prompt(other)).not.toBeEmpty();
  await editor(page).fill('From tab one');
  await editor(other).fill('From tab two');
  await editor(page).fill('From tab one, again');
  await button(page, 'Your pieces').click();
  await expect(page.locator('#list li')).toHaveCount(2);
});

test('downloads a tall card that fits its preview', async ({ page }) => {
  await editor(page).fill(TEXT);
  await button(page, 'Make a card').click();
  await page.locator('#card label', { hasText: 'Story' }).click();
  const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'Download').click()]);
  const png = readFileSync(await file.path());
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1920]);
  const view = (await page.locator('.view').boundingBox())!;
  const card = (await page.locator('canvas').boundingBox())!;
  expect(card.height).toBeLessThanOrEqual(view.height + 1);
  expect(card.width / card.height).toBeCloseTo(9 / 16, 2);
  // Everything in the panel is reachable without scrolling it.
  expect(await page.locator('#card').evaluate((d) => d.scrollHeight - d.clientHeight)).toBeLessThanOrEqual(1);
  await page.keyboard.press('Escape');
  await expect(editor(page)).toHaveValue(TEXT);
});

test('a card can use only the selected lines, and warns when cut short', async ({ page }) => {
  await editor(page).fill(TEXT);
  await editor(page).evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(0, 29));
  await button(page, 'Make a card').click();
  await expect(page.locator('#note')).toContainText('selected');
  await page.keyboard.press('Escape');
  await editor(page).fill('word '.repeat(900));
  await button(page, 'Make a card').click();
  await expect(page.locator('#note')).toContainText('too long');
});

test('fits the screen', async ({ page }) => {
  await editor(page).fill(TEXT);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight)).toBe(true);
  const rows = await page.locator('.pick > *').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(Math.abs(rows[0] - rows[1])).toBeLessThan(4);
});

test('words typed before the script loads are kept', async ({ context }) => {
  const page = await context.newPage();
  let release = () => {};
  const held = new Promise<void>((r) => { release = r; });
  await page.route('**/_astro/*.js', async (route) => { await held; await route.continue(); });
  await page.goto('/', { waitUntil: 'commit' });
  await editor(page).fill('Early words');
  release();
  await expect(prompt(page)).not.toBeEmpty();
  await expect(editor(page)).toHaveValue('Early words');
});

test('still works when the browser blocks storage', async ({ context }) => {
  const page = await context.newPage();
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }));
  await page.goto('/');
  await expect(prompt(page)).not.toBeEmpty();
  await editor(page).fill('Still here');
  await expect(page.locator('#status')).toContainText('Not saved');
});

test('works offline after one visit, card included', async ({ page, context }) => {
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(prompt(page)).not.toBeEmpty();
  await editor(page).fill(TEXT);
  await button(page, 'Make a card').click();
  await expect(button(page, 'Download')).toBeEnabled();
  await page.goto('/contribute/');
  await expect(page.getByRole('heading', { name: 'Make Gush better' })).toBeVisible();
});

test('opening a panel animates, and reduced motion turns that off', async ({ page }) => {
  await editor(page).fill(TEXT);
  const zoom = () => page.evaluate(() => new DOMMatrix(getComputedStyle(document.body, '::before').transform).a);
  expect(await zoom()).toBeCloseTo(1.125, 3);
  await button(page, 'Your pieces').click();
  await expect.poll(zoom).toBeCloseTo(1.0825, 3);
  await expect(page.locator('#app')).toHaveCSS('opacity', '0');
  await expect(page.locator('#pieces')).toHaveCSS('opacity', '1');
  await page.keyboard.press('Escape');
  await expect(page.locator('#app')).toHaveCSS('opacity', '1');
  await expect.poll(zoom).toBeCloseTo(1.125, 3);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await page.evaluate(() => [getComputedStyle(document.getElementById('app')!).transitionProperty, document.getAnimations().length])).toEqual(['none', 0]);
});
