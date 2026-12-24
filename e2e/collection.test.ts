import { expect, hasText, test } from './game';

test('menu/collection:r1s1#aex44 menu/collection:r2s1#w2s34 nothing is found yet, and Escape leads back to the menu', async ({ game }) => {
  await game.open();
  const state = await game.click('Collection');
  expect(state.scenes).toEqual(['Pit', 'Collection']);
  expect(state.texts.filter(({ text }) => text === '???')).toHaveLength(3);
  expect(hasText(state, 'DR-47')).toBe(false);
  expect((await game.press('Escape')).scenes).toEqual(['Pit', 'Menu']);
});

test('menu/collection:r1s2#m8ehh menu/collection:r2s2#pvkg3 what is found has a name, and the game waits behind the pause', async ({ game }) => {
  const before = (await game.continueAt('river', 4000, { found: ['shoe'] })).river;
  expect((await game.press('Escape')).scenes).toEqual(['Pause']);
  const state = await game.click('Collection');
  expect(state.scenes).toEqual(['Collection']);
  expect(hasText(state, "Alice's shoe")).toBe(true);
  expect(hasText(state, 'But she never lost it')).toBe(true);
  expect(state.texts.filter(({ text }) => text === '???')).toHaveLength(2);
  await game.advance(3000);
  expect((await game.click('Back')).scenes).toEqual(['Pause']);
  const after = (await game.click('Back to the game')).river;
  if (before === null || after === null) throw new Error('this is not the river');
  // In three seconds he would have come much further
  expect(after.at - before.at).toBeLessThan(40);

  // From the menu it leads to the menu again
  await game.toMenu();
  await game.click('Collection');
  expect((await game.press('Escape')).scenes).toEqual(['Pit', 'Menu']);
});
