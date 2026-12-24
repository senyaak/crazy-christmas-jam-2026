import type { GameSnapshot } from '../src/testing/testHook';
import { expect, hasText, soundButton, test } from './game';

test('sound:r1s1#j9fwe sound:r1s2#j2kk6 the music button works on the music alone', async ({ game }) => {
  await game.open();
  expect((await game.unlockSound()).music).toMatchObject({ playing: true, mute: false });

  const off = await game.clickSoundButton('music');
  expect(off.music.mute).toBe(true);
  expect(soundButton(off, 'effects').on).toBe(true);
  await game.advance(3000);
  const on = await game.clickSoundButton('music');
  expect(on.music).toMatchObject({ playing: true, mute: false });
  expect(on.music.volume).toBeLessThan(0.05);
  expect((await game.advance(3000)).music.volume).toBeCloseTo(0.3);
});

test('sound:r2s1#aak4f without effects a bump is silent', async ({ game }) => {
  await game.open();
  await game.unlockSound();
  const off = await game.clickSoundButton('effects');
  expect(off.music.mute).toBe(false);
  // Long enough for a bump into each wall
  expect((await game.advance(10_000)).effects).toBe(off.effects);
});

test('sound:r2s2#em8wk with effects a bump is heard', async ({ game }) => {
  await game.open();
  const before = await game.unlockSound();
  expect((await game.advance(10_000)).effects).toBeGreaterThan(before.effects);
});

test('sound:r3s1#h3wqq a button shows whether its sound is on', async ({ game }) => {
  await game.open();
  for (const kind of ['music', 'effects', 'voices'] as const) {
    const on = soundButton(await game.advance(), kind).picture;
    expect(soundButton(await game.clickSoundButton(kind), kind).picture).not.toBe(on);
    expect(soundButton(await game.clickSoundButton(kind), kind).picture).toBe(on);
  }
});

test('sound:r4s1#y52jj the choice is remembered', async ({ game }) => {
  await game.open();
  const first = await game.advance();
  expect(first.soundButtons.map((button) => button.on)).toEqual([true, true, true]);
  await game.clickSoundButton('music');
  await game.reload();
  const state = await game.advance();
  expect(state.music.mute).toBe(true);
  expect(soundButton(state, 'music').on).toBe(false);
  expect(soundButton(state, 'effects').on).toBe(true);
});

test('sound:r5s1#sp2fr the buttons are in the menu and in the pause, and nowhere else', async ({ game }) => {
  await game.open();
  const shown = ({ soundButtons, flags }: GameSnapshot): boolean[] => [...soundButtons, ...flags].map(({ visible }) => visible);
  expect(shown(await game.advance())).toEqual(Array(6).fill(true));
  const credits = await game.click('Credits');
  expect(credits.scenes).toContain('Credits');
  expect(shown(credits)).toEqual(Array(6).fill(false));
  await game.press('Escape');
  await game.click('New game');
  const playing = await game.advance(2500);
  expect(playing.scenes).toEqual(['Story']);
  expect(shown(playing)).toEqual(Array(6).fill(false));
  expect(shown(await game.press('Escape'))).toEqual(Array(6).fill(true));
});

test('sound:r6s1#a5gws with all off nothing is heard anywhere', async ({ game }) => {
  await game.open();
  expect((await game.unlockSound()).audible).not.toEqual([]);
  await game.clickSoundButton('music');
  await game.clickSoundButton('effects');
  await game.clickSoundButton('voices');

  const listen = async (ms: number): Promise<void> => {
    for (let t = 0; t < ms; t += 250) expect((await game.advance(250)).audible).toEqual([]);
  };
  await listen(6000);
  await game.click('Credits');
  await listen(6000);
  await game.press('Escape');
  await game.click('New game');
  await listen(4000);
  expect((await game.advance()).scenes).toEqual(['Story']);
  await game.skip();
  await listen(1000);
  await game.press('Space');
  expect((await game.press('Space')).scenes).toEqual(['Race']);
  await listen(3000);
});

test('sound:r8s6#k8xep turning the voices off silences Santa alone, and turning them on brings him back', async ({ game }) => {
  await game.open();
  await game.click('New game');
  await game.advance(2000);
  expect((await game.advance()).audible).toContain('intro-1-en');
  const off = await game.clickSoundButton('voices');
  expect(off.audible).not.toContain('intro-1-en');
  expect(soundButton(off, 'effects').on).toBe(true);
  expect((await game.clickSoundButton('voices')).audible).toContain('intro-1-en');
});

test('sound:r7s1#ze8va sound:r7s2#ht469 the volume is half at first, can be set, and is remembered', async ({ game }) => {
  await game.open();
  expect((await game.advance()).volume).toBeCloseTo(0.5);
  expect((await game.clickVolume(2)).volume).toBeCloseTo(0.2);
  expect((await game.press('ArrowRight')).volume).toBeCloseTo(0.3);
  await game.reload();
  expect((await game.advance()).volume).toBeCloseTo(0.3);
  for (let i = 0; i < 4; i++) await game.press('ArrowLeft');
  expect((await game.advance()).volume).toBe(0);
});

test('sound:r8s1#a9yp3 sound:r8s2#g2tz7 Elfos asks the door, the door answers, and the next words cut it short', async ({ game }) => {
  await game.continueAt('door');
  await game.unlockSound();
  // The first press ends the words that are being written
  await game.press('Enter');
  const asked = await game.press('Enter');
  expect(asked.audible).toContain('elf-who-en');
  let state = asked;
  for (let i = 0; i < 40 && !state.audible.includes('door-who-en'); i++) state = await game.advance(100);
  expect(state.audible).toContain('door-who-en');
  await game.press('Space');
  const slapped = await game.advance(100);
  expect(slapped.audible).toContain('door-slap-1-en');
  expect(slapped.audible).not.toContain('door-who-en');
});

test('sound:r8s5#t9vdy Santa tells what the caterpillar does before she answers', async ({ game }) => {
  await game.continueAt('caterpillar', 5000);
  await game.unlockSound();
  await game.press('ArrowDown');
  await game.press('Enter');
  let state = await game.press('Enter');
  const heard = new Set<string>();
  for (let i = 0; i < 120 && !heard.has('cat-batman-en'); i++) {
    for (const key of state.audible) heard.add(key);
    state = await game.advance(100);
  }
  const said = [...heard].filter((key) => key.startsWith('cat-') || key.startsWith('elf-'));
  expect(said.slice(-3)).toEqual(['elf-batman-en', 'cat-pipe-en', 'cat-batman-en']);
});

test('sound:r9s1#mc9hz "AI" stands at the button for the voices', async ({ game }) => {
  expect(hasText(await game.continueAt('river', 4000), 'AI')).toBe(false);
  expect(hasText(await game.press('Escape'), 'AI')).toBe(true);
  expect(hasText(await game.click('Quit to the menu'), 'AI')).toBe(true);
});
