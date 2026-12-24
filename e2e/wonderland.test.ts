import type { DoorSnapshot } from '../src/scenes/DoorScene';
import type { LandingSnapshot } from '../src/scenes/LandingScene';
import type { GameSnapshot } from '../src/testing/testHook';
import { expect, type Game, hasText, items, test } from './game';

function landingOf(state: GameSnapshot): LandingSnapshot {
  if (state.landing === null) throw new Error(`this is not the landing: ${state.scenes.join(', ')}`);
  return state.landing;
}

function doorOf(state: GameSnapshot): DoorSnapshot {
  if (state.door === null) throw new Error(`this is not the door: ${state.scenes.join(', ')}`);
  return state.door;
}

async function enter(game: Game, code: string): Promise<GameSnapshot> {
  let state = await game.advance();
  for (const digit of code) state = await game.press(digit);
  return state;
}

async function saved(game: Game): Promise<unknown> {
  return game.page.evaluate(() => JSON.parse(String(localStorage.getItem('elfos-in-wonderland/save'))));
}

test('wonderland/landing:r1s1#b4gwh Elfos falls, lies, sits and stands up', async ({ game }) => {
  await game.open();
  await game.page.evaluate(() => localStorage.setItem('elfos-in-wonderland/save', JSON.stringify({ startedAt: 1, checkpoint: 'landing' })));
  await game.reload();
  await game.click('Continue');
  const phases: string[] = [];
  for (let i = 0; i < 60; i++) {
    const { landing } = await game.advance(100);
    if (landing !== null && phases.at(-1) !== landing.phase) phases.push(landing.phase);
  }
  expect(phases).toEqual(['falling', 'lying', 'sitting', 'walking']);
});

test('wonderland/landing:r2s1#cte88 wonderland/landing:r2s2#xnp95 wonderland/landing:r3s1#ydf8k Elfos walks along the path and into its depth, to the door', async ({ game, page }) => {
  await game.continueAt('landing');
  const start = landingOf(await game.advance(2000));
  await page.keyboard.down('w');
  const far = landingOf(await game.advance(3000));
  await page.keyboard.up('w');
  expect(far).toEqual({ phase: 'walking', x: start.x, y: 196 });
  await page.keyboard.down('d');
  expect(landingOf(await game.advance(1000)).x).toBeGreaterThan(start.x + 100);
  const door = await game.advance(7500);
  await page.keyboard.up('d');
  expect(door.scenes).toEqual(['Door']);
});

test('wonderland/landing:r2s3#m5g2t a held mouse button leads Elfos', async ({ game, page }) => {
  await game.continueAt('landing');
  const before = landingOf(await game.advance(2000)).x;
  const canvas = await page.locator('canvas').boundingBox();
  if (canvas === null) throw new Error('there is no canvas');
  await page.mouse.move(canvas.x + canvas.width * 0.8, canvas.y + canvas.height * 0.8);
  await page.mouse.down();
  const after = landingOf(await game.advance(1000)).x;
  await page.mouse.up();
  expect(after).toBeGreaterThan(before + 100);
});

test('wonderland/landing:r3s2#vmx52 Escape leads to the menu', async ({ game }) => {
  await game.continueAt('landing');
  expect((await game.toMenu()).scenes).toEqual(['Pit', 'Menu']);
});

test('wonderland/door:r1s1#b4ax6 wonderland/door:r1s2#qdm3r wonderland/door:r1s3#d4r9v the door speaks, and answers what Elfos says', async ({ game }) => {
  await game.continueAt('door');
  const [first] = doorOf(await game.advance()).choices;
  expect(hasText(await game.press('Enter'), first)).toBe(true);
  const answer = doorOf(await game.press('Enter'));
  expect(answer.passage).not.toBe('Start');
  // The choices come once it has spoken
  expect(hasText(await game.advance(), `> ${answer.choices[0]}`)).toBe(false);
  expect(hasText(await game.press('Enter'), `> ${answer.choices[0]}`)).toBe(true);
});

test('wonderland/door:r1s4#x7vxj a click chooses a line', async ({ game }) => {
  await game.continueAt('door');
  const { choices } = doorOf(await game.press('Enter'));
  expect(doorOf(await game.click(`  ${choices[1]}`)).passage).not.toBe('Start');
});

test('wonderland/door:r1s5#aj5t8 the talk goes on in another language', async ({ game }) => {
  await game.continueAt('door');
  await game.press('Enter');
  const english = doorOf(await game.press('Enter'));
  const russian = doorOf(await game.clickFlag('ru'));
  expect(russian.passage).toBe(english.passage);
  expect(russian.choices).toHaveLength(english.choices.length);
  expect(russian.choices).not.toEqual(english.choices);
});

test('wonderland/door:r2s1#wkm8e wonderland/door:r2s2#jb45x wonderland/door:r4s3#sytv3 slaps open the door, and DR-47 stays', async ({ game }) => {
  await game.continueAt('door');
  expect(doorOf(await game.press('Space'))).toMatchObject({ phase: 'talking', passage: 'Slap 1', slaps: 1 });
  await game.advance(600);
  await game.press('Space');
  await game.advance(600);
  expect(doorOf(await game.press('Space'))).toMatchObject({ phase: 'unlocked', slaps: 3, joined: false });
  await game.press('Enter');
  expect(doorOf(await game.press('Enter')).phase).toBe('opening');
  expect((await game.advance(6000)).scenes).toEqual(['River']);
  expect(await saved(game)).toMatchObject({ checkpoint: 'river', found: ['antlers'] });
});

test('wonderland/door:r2s4#c9z6z DR-47 remembers every slap', async ({ game }) => {
  const note = 'DR-47 will remember that.';
  expect(hasText(await game.continueAt('door'), note)).toBe(false);
  await game.press('Space');
  const slapped = await game.advance(600);
  expect(hasText(slapped, note)).toBe(true);
  expect(hasText(await game.advance(4000), note)).toBe(false);
  await game.press('Space');
  expect(hasText(await game.advance(600), note)).toBe(true);
});

test('wonderland/door:r2s3#geyx8 wonderland/door:r3s2#e5v6n a click beside the keys slaps the door, one on a key enters its digit', async ({ game, page }) => {
  await game.continueAt('door');
  expect(doorOf(await game.click('5'))).toMatchObject({ typed: '5', slaps: 0 });
  const canvas = await page.locator('canvas').boundingBox();
  if (canvas === null) throw new Error('there is no canvas');
  await page.mouse.click(canvas.x + (canvas.width * 503) / 640, canvas.y + (canvas.height * 224) / 360);
  expect(doorOf(await game.advance()).slaps).toBe(1);
});

test('wonderland/door:r3s1#tz8c9 a wrong code costs one cell of the health', async ({ game }) => {
  await game.continueAt('door');
  expect(doorOf(await enter(game, '1111'))).toMatchObject({ passage: 'Shock 1', hp: 1 });
  await game.advance(1200);
  expect(doorOf(await enter(game, '1112'))).toMatchObject({ passage: 'Shock 2', hp: 0 });
});

test('wonderland/health:r1s1#a7nfj the health comes when Elfos can walk', async ({ game }) => {
  let state = await game.continueAt('landing');
  for (let i = 0; i < 60 && landingOf(state).phase !== 'walking'; i++) {
    expect(hasText(state, 'HP')).toBe(false);
    state = await game.advance();
  }
  expect(hasText(state, 'HP')).toBe(true);
});

/** Two wrong codes. */
async function die(game: Game): Promise<GameSnapshot> {
  await game.continueAt('door');
  await enter(game, '1111');
  await game.advance(1200);
  expect(doorOf(await enter(game, '1112'))).toMatchObject({ phase: 'dead', hp: 0 });
  return game.advance(2500);
}

test('wonderland/health:r2s1#h3dsc wonderland/health:r2s2#hq2pw without health the game is over, and starts anew before the door', async ({ game }) => {
  expect((await die(game)).scenes).toEqual(['GameOver']);
  // Not before he has spilt his juice
  expect((await game.press('Space')).scenes).toEqual(['GameOver']);
  expect(hasText(await game.advance(4000), 'GAME OVER')).toBe(true);
  const again = await game.press('Space');
  expect(again.scenes).toEqual(['Door']);
  expect(doorOf(again)).toMatchObject({ phase: 'talking', hp: 2 });
});

test('wonderland/health:r2s3#dg4wx Escape leads from the game over to the menu', async ({ game }) => {
  await die(game);
  const menu = await game.press('Escape');
  expect(menu.scenes).toEqual(['Pit', 'Menu']);
  expect(items(menu)).toContain('Continue');
});

async function takeAlong(game: Game, code: string): Promise<void> {
  await game.continueAt('door');
  expect(doorOf(await enter(game, code))).toMatchObject({ phase: 'unlocked', passage: 'Factory Reset', joined: true });
  await game.press('Enter');
  await game.press('Enter');
  expect(hasText(await game.advance(2000), 'Collectable found')).toBe(true);
  expect((await game.advance(6000)).scenes).toEqual(['River']);
  expect(await saved(game)).toMatchObject({ checkpoint: 'river', found: ['antlers', 'dr47'] });
}

test('wonderland/door:r4s1#a3vgq the code of the owner takes DR-47 along', async ({ game }) => {
  await takeAlong(game, '0000');
});

test('wonderland/door:r4s2#f4vvk so does 1234', async ({ game }) => {
  await takeAlong(game, '1234');
});

test('save:r2s3#tta88 "Continue" goes on at the door', async ({ game }) => {
  expect((await game.continueAt('door')).scenes).toEqual(['Door']);
});

test('menu/stages:r1s3#fsnc8 the list has the stages he has come to', async ({ game }) => {
  await game.continueAt('river');
  await game.toMenu();
  const { texts } = await game.click('Stages');
  const stages = texts.map(({ text }) => text).filter((text) => /\d\. /.test(text));
  expect(stages).toHaveLength(3);
});

test('menu/stages:r2s3#x646z a stage begins with the way to its game', async ({ game }) => {
  await game.continueAt('door');
  await game.toMenu();
  await game.click('Stages');
  await game.click('3. The river');
  expect((await game.advance(2500)).scenes).toEqual(['Landing']);
});
