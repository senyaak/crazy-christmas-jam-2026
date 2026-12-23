import { expect, test } from './game';

test('menu/music:r1s1#hah72 menu/music:r1s2#q4yfn the circus music plays in a loop and goes on in the credits', async ({ game, page }) => {
  await game.open();
  await page.keyboard.press('a');
  await page.evaluate(() => window.gameTest.soundOn());
  const menu = await game.advance();
  expect(menu.music).toMatchObject({ playing: true, loop: true });
  const credits = await game.click('Credits');
  expect(credits.music.playing).toBe(true);
  expect(credits.music.seek).toBeGreaterThanOrEqual(menu.music.seek);
});

test('menu/music:r2s1#me5db the music is silent once the game has opened', async ({ game }) => {
  await game.open();
  await game.click('New game');
  const state = await game.advance(2500);
  expect(state.scenes).toEqual(['Play']);
  expect(state.music.playing).toBe(false);
});
