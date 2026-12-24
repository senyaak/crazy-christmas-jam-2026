import { expect, items, test } from './game';

const KEY = 'elfos-in-wonderland/save';

test('save:r1s1#yb9mb a new game leaves a save for the next visit', async ({ game }) => {
  await game.open();
  await game.click('New game');
  await game.reload();
  expect(items(await game.advance())).toContain('Continue');
});

test('save:r2s1#xaa46 "Continue" keeps the save', async ({ game, page }) => {
  await game.open();
  await page.evaluate((key) => localStorage.setItem(key, '{"startedAt":12345}'), KEY);
  await game.reload();
  await game.click('Continue');
  expect((await game.advance(2500)).scenes).toEqual(['Booth']);
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe('{"startedAt":12345}');
});

test('save:r2s2#n7rpr "Continue" goes on in the cellar', async ({ game }) => {
  await game.toCellar();
  await game.reload();
  await game.click('Continue');
  expect((await game.advance(2500)).scenes).toEqual(['Cellar']);
});

test('save:r3s1#exnb2 a damaged save is reported and counts as none', async ({ game, page }) => {
  await game.open();
  await page.evaluate((key) => localStorage.setItem(key, '{broken'), KEY);
  game.expectFailure = true;
  await game.reload();
  expect(items(await game.advance())).toEqual(['New game', 'Collection', 'Credits', 'Exit']);
  await expect(page.locator('#failure')).toContainText('reading the save');
});

test('save:r2s4#r4tde "Continue" goes on in the river', async ({ game }) => {
  expect((await game.toActTwo('river')).scenes).toEqual(['River']);
});

test('save:r2s5#vn6j3 when all has been played "Continue" is the climb again', async ({ game }) => {
  await game.open();
  await game.page.evaluate(() => localStorage.setItem('elfos-in-wonderland/save', JSON.stringify({ startedAt: 1, checkpoint: 'after-clouds', chaptersDone: 1, dr47: true })));
  await game.reload();
  expect(items(await game.advance())).toEqual(['New game', 'Continue', 'Acts', 'Collection', 'Credits', 'Exit']);
  await game.click('Continue');
  expect((await game.advance(2500)).scenes).toEqual(['Clouds']);
});

test('save:r2s6#wxe7t whoever had won the fight when there was no more goes on with the caterpillar', async ({ game }) => {
  await game.open();
  await game.page.evaluate(() => localStorage.setItem('elfos-in-wonderland/save', JSON.stringify({ startedAt: 1, checkpoint: 'after-host', chaptersDone: 1, dr47: true })));
  await game.reload();
  await game.click('Continue');
  expect((await game.advance(2500)).scenes).toEqual(['Caterpillar']);
});
