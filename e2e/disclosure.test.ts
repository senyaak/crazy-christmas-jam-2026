import { expect, hasText, test } from './game';

test('screens/disclosure:r1s1#m9yr2 screens/disclosure:r1s2#zmhk4 the game says first that AI has helped, and then the menu opens', async ({ game, page }) => {
  await page.goto('/');
  await page.waitForFunction(() => 'gameTest' in window);
  await page.evaluate(() => window.gameTest.ready);
  const first = await game.advance();
  expect(first.scenes).toEqual(['Disclosure']);
  for (const words of ['THIS GAME WAS MADE', 'WITH HELP OF AI: CLAUDE']) expect(hasText(first, words), words).toBe(true);
  expect(hasText(first, 'Press any key')).toBe(false);
  const written = await game.press('Enter');
  expect(written.scenes).toEqual(['Disclosure']);
  expect(hasText(written, 'Press any key')).toBe(true);
  await game.press('Enter');
  expect((await game.advance(1000)).scenes).toContain('Menu');
});

test('screens/disclosure:r1s3#a675k a game goes on without it', async ({ game }) => {
  await game.continueAt('landing', 6000);
  expect((await game.refresh()).scenes).toEqual(['Pause']);
});
