import { expect, type Game, hasText, items, test } from './game';

/** Lets the credits go to their end, and returns all that was to be read, and how long it took. A line must be seen for longer than a step. */
async function read(game: Game, step: number): Promise<{ words: Set<string>; ms: number }> {
  const words = new Set<string>();
  let before = -1;
  for (let ms = step; ms < 90_000; ms += step) {
    const state = await game.advance(step);
    for (const { text } of state.texts) words.add(text);
    // The end: the last line stands still
    const last = state.texts.find(({ text }) => text === 'Made by Senyaak');
    if (last !== undefined && last.y === before) return { words, ms };
    before = last === undefined ? -1 : last.y;
  }
  throw new Error('the credits do not end');
}

test('credits:r1s1#qp9bf credits:r1s2#rby5m credits:r1s3#gnx3v credits:r2s1#t5ktv the credits name the AI, the meatbag and the people', async ({ game }) => {
  await game.open();
  const first = await game.click('Credits');
  const alone = first.texts.filter(({ y }) => y > 0 && y < 360).map(({ text }) => text);
  expect(alone).toEqual(['Credits']);
  const next = await game.advance(8000);
  for (const part of ['made by an AI', 'Claude', 'meatbag', 'Senyaak']) expect(hasText(next, part), part).toBe(true);
  const all = [...(await read(game, 4000)).words].join('\n');
  for (const part of ['FLUX.2 klein', 'Qwen3-TTS', 'ACE-Step', 'Gamemaster Audio', 'Press Start 2P']) expect(all).toContain(part);
  expect(hasText(await game.advance(2000), 'Made by Senyaak')).toBe(true);
});

test('credits:r1s4#tvjm2 Space makes the credits faster', async ({ game, page }) => {
  await game.open();
  await game.click('Credits');
  await page.keyboard.down('Space');
  expect((await read(game, 700)).ms).toBeLessThan(15_000);
  await page.keyboard.up('Space');
});

test('credits:r4s1#fnwy2 the credits follow the end of the game', async ({ game, page }) => {
  await game.open();
  await page.keyboard.type('elfos');
  await game.advance(300);
  await game.click('Epilogue');
  await game.advance(1500);
  await game.skip();
  expect(hasText(await game.advance(1500), 'The end')).toBe(true);
  // A press on the way does not leave
  expect((await game.press('Space')).scenes).toEqual(['ToBeContinued']);
  await page.keyboard.down('Space');
  expect([...(await read(game, 700)).words].join()).toContain('made by an AI');
  await page.keyboard.up('Space');
  await game.advance(500);
  expect(items(await game.press('Space'))).toContain('New game');
});

test('credits:r3s1#fg6v5 "Back" leads to the menu', async ({ game }) => {
  await game.open();
  await game.click('Credits');
  await game.advance(3000);
  expect(items(await game.click('Back'))).toContain('New game');
});

test('credits:r3s2#fs6xa Escape leads to the menu', async ({ game }) => {
  await game.open();
  await game.click('Credits');
  expect(items(await game.press('Escape'))).toContain('New game');
});

test('credits:r4s1#fnwy2 the click that ends the credits presses nothing in the menu', async ({ game, page }) => {
  await game.continueAt('river', 2500, { found: ['shoe'] });
  await game.toMenu();
  await game.click('Credits');
  await page.keyboard.down('Space');
  await read(game, 700);
  await page.keyboard.up('Space');
  await game.advance(500);
  const canvas = await page.locator('canvas').boundingBox();
  if (canvas === null) throw new Error('there is no canvas');
  // Where "New game" is in the menu
  await page.mouse.move(canvas.x + canvas.width / 2, canvas.y + (canvas.height * 124) / 360);
  await page.mouse.down();
  await game.advance(200);
  await page.mouse.up();
  const state = await game.advance(300);
  expect(state.scenes).toEqual(['Pit', 'Menu']);
  expect(items(state)).toContain('Continue');
});
