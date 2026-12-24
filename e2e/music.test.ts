import { expect, test } from './game';

test('menu/music:r1s1#hah72 menu/music:r1s2#q4yfn the circus music plays in a loop and goes on in the collection', async ({ game }) => {
  await game.open();
  const menu = await game.unlockSound();
  expect(menu.music).toMatchObject({ playing: true, loop: true });
  const collection = await game.click('Collection');
  expect(collection.music.playing).toBe(true);
  expect(collection.music.seek).toBeGreaterThanOrEqual(menu.music.seek);
});

test('menu/music:r2s1#me5db the music is silent once the game has opened', async ({ game }) => {
  await game.open();
  await game.click('New game');
  const state = await game.advance(2500);
  expect(state.scenes).toEqual(['Story']);
  expect(state.music.playing).toBe(false);
});

test('menu/music:r1s3#m67gh the music comes in slowly, also in the collection', async ({ game }) => {
  await game.open();
  const start = await game.unlockSound();
  expect(start.music.volume).toBeLessThan(0.05);
  const soon = await game.advance(1000);
  expect(soon.music.volume).toBeGreaterThan(start.music.volume);
  expect(soon.music.volume).toBeLessThan(0.25);
  await game.click('Collection');
  expect((await game.advance(2000)).music.volume).toBeCloseTo(0.3);
});

test('menu/music:r2s1#me5db turning the music on during the fall does not keep it', async ({ game }) => {
  await game.open();
  await game.unlockSound();
  await game.clickSoundButton('music');
  await game.click('New game');
  await game.clickSoundButton('music');
  const state = await game.advance(2500);
  expect(state.scenes).toEqual(['Story']);
  expect(state.music.playing).toBe(false);
});
