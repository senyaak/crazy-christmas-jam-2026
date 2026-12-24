import { expect, hasText, test } from './game';

test('menu/collection:r1s1#aex44 menu/collection:r2s1#w2s34 nothing is found yet, and Escape leads back to the menu', async ({ game }) => {
  await game.open();
  const state = await game.click('Collection');
  expect(state.scenes).toEqual(['Pit', 'Collection']);
  expect(state.texts.filter(({ text }) => text === '???')).toHaveLength(7);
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
  expect(state.texts.filter(({ text }) => text === '???')).toHaveLength(6);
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

test('menu/collection:r3s1#gdd3r menu/collection:r3s2#kt946 wonderland/health:r3s3#pxs5h what is switched off is found, but not with him', async ({ game }) => {
  await game.continueAt('caterpillar', 5000, { found: ['dr47', 'shoe'] });
  await game.toMenu();
  const before = await game.click('Collection');
  expect(before.switches).toEqual([{ what: 'dr47', on: true }, { what: 'shoe', on: true }]);
  // With the keys: from "Back" round to the first row
  await game.press('ArrowDown');
  const after = await game.press('Enter');
  expect(after.switches).toEqual([{ what: 'dr47', on: false }, { what: 'shoe', on: true }]);
  expect(hasText(after, 'The assassin lock.')).toBe(true);

  // Without him nobody can be sent to attack, and Elfos has a cell less
  await game.press('Escape');
  await game.click('Continue');
  await game.advance(5000);
  await game.press('ArrowDown');
  await game.press('Enter');
  const talk = (await game.press('Enter')).caterpillar;
  if (talk === null) throw new Error('this is not the caterpillar');
  expect(talk.choices).toEqual(['Sigh...']);
  const { tea } = await game.continueAt('tea', 2500, { found: ['dr47', 'shoe'], off: ['dr47'] });
  expect(tea).toMatchObject({ hp: 2 });
});

test('menu/collection:r3s1#gdd3r the mouse switches off and on', async ({ game }) => {
  await game.continueAt('river', 2500, { found: ['dr47'] });
  await game.toMenu();
  await game.click('Collection');
  expect((await game.click('DR-47')).switches).toEqual([{ what: 'dr47', on: false }]);
  expect((await game.click('DR-47')).switches).toEqual([{ what: 'dr47', on: true }]);
});

test('menu/collection:r3s3#mn8xw nothing can be switched off in the pause', async ({ game }) => {
  await game.continueAt('river', 4000, { found: ['dr47'] });
  await game.press('Escape');
  expect((await game.click('Collection')).switches).toEqual([]);
});

test('menu/collection:r1s3#c45my menu/collection:r4s1#dmz6z menu/collection:r4s2#s6yrp the achievements are on a tab of their own', async ({ game }) => {
  await game.continueAt('river', 2500, { found: ['dr47'], achievements: ['finished'] });
  await game.toMenu();
  expect(hasText(await game.click('Collection'), 'It was only a dream')).toBe(false);
  const state = await game.click('Achievements');
  expect(hasText(state, 'It was only a dream')).toBe(true);
  expect(hasText(state, 'DR-47')).toBe(false);
  // The two others are there without their names
  expect(state.texts.filter(({ text }) => text === '???')).toHaveLength(2);
  expect(state.switches).toEqual([]);

  const back = await game.press('ArrowLeft');
  expect(hasText(back, 'It was only a dream')).toBe(false);
  expect(hasText(back, 'DR-47')).toBe(true);
  expect(hasText(await game.press('ArrowRight'), 'It was only a dream')).toBe(true);
  expect((await game.press('Escape')).scenes).toEqual(['Pit', 'Menu']);
});
