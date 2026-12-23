import { expect, hasText, test } from './game';

test('menu/start:r1s1#g2sxx menu/start:r2s1#zc97p "New game" drops Elfos into the light and opens the game', async ({ game, page }) => {
  await game.open();
  const before = await game.advance();
  await game.click('New game');
  const falling = await game.advance(900);
  expect(falling.pit?.elfos.y).toBeGreaterThan((before.pit?.elfos.y ?? 0) + 30);
  await game.advance(250);
  expect(await page.evaluate(() => window.gameTest.brightness(0, 360))).toBeGreaterThan(180);

  const playing = await game.advance(1500);
  expect(playing.scenes).toEqual(['Play']);
  expect(hasText(playing, 'You are playing')).toBe(true);
});

test('menu/start:r1s2#m3c2h the items do not react during the fall', async ({ game, page }) => {
  await game.open();
  const credits = await game.locate('Credits');
  await game.click('New game');
  await page.mouse.click(credits.x, credits.y);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  expect((await game.advance(100)).scenes).toEqual(['Pit', 'Menu']);
  expect((await game.advance(2000)).scenes).toEqual(['Play']);
});

test('menu/start:r2s2#r563x Escape leads from the game to the menu', async ({ game }) => {
  await game.open();
  await game.click('New game');
  await game.advance(2500);
  expect((await game.press('Escape')).scenes).toEqual(['Pit', 'Menu']);
});
