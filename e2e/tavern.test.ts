import type { CellarSnapshot } from '../src/scenes/CellarScene';
import type { GameSnapshot } from '../src/testing/testHook';
import { expect, hasText, items, test } from './game';

function cellarOf(state: GameSnapshot): CellarSnapshot {
  if (state.cellar === null) throw new Error(`this is not the cellar: ${state.scenes.join(', ')}`);
  return state.cellar;
}

test('tavern/story:r2s1#hcwc5 the owner speaks last, then the cellar opens', async ({ game }) => {
  await game.open();
  await game.toRace();
  // Nobody shouts: the race takes a while
  for (let i = 0; i < 80; i++) {
    const { race } = await game.advance(1000);
    if (race !== null && race.phase === 'over') break;
  }
  await game.advance(2100);
  await game.press('Space');
  for (let i = 0; i < 4; i++) await game.press('Space');
  const boss = await game.advance(700);
  expect(boss.story).toEqual({ story: 'lost', frame: 5 });
  expect(hasText(boss, 'penny')).toBe(true);
  await game.press('Space');
  expect((await game.advance(1000)).scenes).toEqual(['Cellar']);
});

test('tavern/cellar:r1s1#zjzm7 no pea waits before the player is ready', async ({ game }) => {
  const open = await game.toCellar();
  expect(open.audible).toContain('cellar-en');
  expect(cellarOf(await game.advance(6000))).toMatchObject({ phase: 'howTo', sorted: 0 });
  expect(cellarOf(await game.press('Space')).phase).toBe('sorting');
});

test('tavern/cellar:r1s2#sby6y tavern/cellar:r1s3#ts2w5 tavern/cellar:r1s4#q8kbg a right pea counts, a wrong and a late one take one away', async ({ game }) => {
  await game.toCellar();
  let state = await game.press('Space');
  for (let i = 1; i <= 3; i++) {
    state = await game.press(cellarOf(state).pea === 'good' ? 'a' : 'd');
    expect(cellarOf(state).sorted).toBe(i);
  }
  state = await game.press(cellarOf(state).pea === 'good' ? 'd' : 'a');
  expect(cellarOf(state).sorted).toBe(2);
  expect(cellarOf(await game.advance(3000)).sorted).toBe(1);
});

test('tavern/cellar:r1s5#vd3c9 a click on a half of the screen sorts', async ({ game, page }) => {
  await game.toCellar();
  const state = await game.press('Space');
  const canvas = await page.locator('canvas').boundingBox();
  if (canvas === null) throw new Error('there is no canvas');
  await page.mouse.click(canvas.x + canvas.width * (cellarOf(state).pea === 'good' ? 0.2 : 0.8), canvas.y + canvas.height * 0.6);
  expect(cellarOf(await game.advance()).sorted).toBe(1);
});

test('tavern/cellar:r2s1#ykyd2 tavern/cellar:r2s3#a5zjf after the last pea one rolls away, and Elfos waits for the player', async ({ game }) => {
  await game.toCellar();
  await game.press('Space');
  const rolling = await game.sortAll();
  expect(cellarOf(rolling)).toMatchObject({ phase: 'rolling', sorted: 24 });
  expect(rolling.audible).toContain('pea-en');
  const chase = cellarOf(await game.advance(4000));
  expect(chase.phase).toBe('chase');
  expect(cellarOf(await game.advance(3000))).toEqual(chase);
});

test('tavern/cellar:r2s4#tzt25 a held mouse button leads Elfos', async ({ game, page }) => {
  const before = cellarOf(await game.toChase()).elfosX;
  const canvas = await page.locator('canvas').boundingBox();
  if (canvas === null) throw new Error('there is no canvas');
  await page.mouse.move(canvas.x + canvas.width * 0.8, canvas.y + canvas.height * 0.7);
  await page.mouse.down();
  const after = cellarOf(await game.advance(1000)).elfosX;
  await page.mouse.up();
  expect(after).toBeGreaterThan(before + 50);
});

test('tavern/cellar:r3s1#nhz2r Escape leads from the cellar to the menu', async ({ game }) => {
  await game.toCellar();
  expect((await game.toMenu()).scenes).toEqual(['Pit', 'Menu']);
});

test('tavern/cellar:r2s2#e3jep tavern/end:r1s1#vagc4 tavern/end:r1s3#psyf9 menu/stages:r1s1#v9p5k Elfos falls into the pit of the menu', async ({ game }) => {
  const end = await game.toFall();
  expect(end.scenes).toEqual(['Pit', 'Fall']);
  expect(hasText(end, 'CLEAR!')).toBe(true);
  const menu = await game.toMenu();
  expect(menu.scenes).toEqual(['Pit', 'Menu']);
  expect(items(menu)).toEqual(['New game', 'Continue', 'Stages', 'Collection', 'Credits', 'Reset all saves', 'Exit']);
  await game.click('Continue');
  expect((await game.advance(2500)).scenes).toEqual(['Landing']);
});

test('tavern/end:r1s2#h4kvq after the fall he comes to the bottom of the pit', async ({ game }) => {
  await game.toFall();
  await game.press('Space');
  expect((await game.advance(2500)).scenes).toEqual(['Landing']);
});

test('menu/stages:r1s2#t6wre menu/stages:r2s1#vxx57 menu/stages:r2s2#e7vtb a stage can be played again', async ({ game }) => {
  await game.toFall();
  await game.toMenu();
  await game.click('Stages');
  expect((await game.press('Escape')).scenes).toEqual(['Pit', 'Menu']);
  await game.click('Stages');
  await game.click('1. The races');
  expect((await game.advance(2500)).story).toEqual({ story: 'intro', frame: 1 });
  await game.reload();
  expect(items(await game.advance())).toEqual(['New game', 'Continue', 'Stages', 'Collection', 'Credits', 'Reset all saves', 'Exit']);
});
