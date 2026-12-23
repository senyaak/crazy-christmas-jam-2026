import type { GameSnapshot } from '../src/testing/testHook';
import { expect, type Game, soundButton, test } from './game';

/** Lets the game be heard, as the first key press of a player does. */
async function unlockSound(game: Game): Promise<GameSnapshot> {
  await game.page.keyboard.press('a');
  await game.page.evaluate(() => window.gameTest.soundOn());
  return game.advance();
}

test('sound:r1s1#j9fwe sound:r1s2#j2kk6 the music button works on the music alone', async ({ game }) => {
  await game.open();
  expect((await unlockSound(game)).music).toMatchObject({ playing: true, mute: false });

  const off = await game.clickSoundButton('music');
  expect(off.music.mute).toBe(true);
  expect(soundButton(off, 'effects').on).toBe(true);
  expect((await game.clickSoundButton('music')).music).toMatchObject({ playing: true, mute: false });
});

test('sound:r2s1#aak4f without effects a bump is silent', async ({ game }) => {
  await game.open();
  await unlockSound(game);
  const off = await game.clickSoundButton('effects');
  expect(off.music.mute).toBe(false);
  // Long enough for a bump into each wall
  expect((await game.advance(10_000)).effects).toBe(off.effects);
});

test('sound:r2s2#em8wk with effects a bump is heard', async ({ game }) => {
  await game.open();
  const before = await unlockSound(game);
  expect((await game.advance(10_000)).effects).toBeGreaterThan(before.effects);
});

test('sound:r3s1#h3wqq a button shows whether its sound is on', async ({ game }) => {
  await game.open();
  for (const kind of ['music', 'effects'] as const) {
    const on = soundButton(await game.advance(), kind).picture;
    expect(soundButton(await game.clickSoundButton(kind), kind).picture).not.toBe(on);
    expect(soundButton(await game.clickSoundButton(kind), kind).picture).toBe(on);
  }
});

test('sound:r4s1#y52jj the choice is remembered', async ({ game }) => {
  await game.open();
  const first = await game.advance();
  expect(first.soundButtons.map((button) => button.on)).toEqual([true, true]);
  await game.clickSoundButton('music');
  await game.reload();
  const state = await game.advance();
  expect(state.music.mute).toBe(true);
  expect(soundButton(state, 'music').on).toBe(false);
  expect(soundButton(state, 'effects').on).toBe(true);
});

test('sound:r5s1#sp2fr the buttons are on every screen', async ({ game }) => {
  await game.open();
  expect((await game.advance()).soundButtons).toHaveLength(2);
  const credits = await game.click('Credits');
  expect(credits.scenes).toContain('Credits');
  expect((await game.clickSoundButton('music')).music.mute).toBe(true);
  await game.press('Escape');
  await game.click('New game');
  const playing = await game.advance(2500);
  expect(playing.scenes).toEqual(['Play']);
  expect(soundButton(await game.clickSoundButton('music'), 'music').on).toBe(true);
});
