import { expect, hasText, items, test } from './game';

test('credits:r1s1#qp9bf credits:r1s2#rby5m credits:r2s1#t5ktv the credits name the AI, the meatbag and the people', async ({ game }) => {
  await game.open();
  const state = await game.click('Credits');
  for (const part of ['made by an AI', 'Claude', 'Meatbag', 'Senyaak', 'FLUX.2 klein', 'Gamemaster Audio', 'Press Start 2P']) {
    expect(hasText(state, part), part).toBe(true);
  }
});

test('credits:r3s1#fg6v5 "Back" leads to the menu', async ({ game }) => {
  await game.open();
  await game.click('Credits');
  expect(items(await game.click('Back'))).toContain('New game');
});

test('credits:r3s2#fs6xa Escape leads to the menu', async ({ game }) => {
  await game.open();
  await game.click('Credits');
  expect(items(await game.press('Escape'))).toContain('New game');
});
