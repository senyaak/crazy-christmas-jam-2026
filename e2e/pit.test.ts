import type { PitSnapshot } from '../src/scenes/PitScene';
import type { GameSnapshot } from '../src/testing/testHook';
import { expect, type Game, hasText, test } from './game';

function pitOf(state: GameSnapshot): PitSnapshot {
  if (state.pit === null) throw new Error('the pit is not on screen');
  return state.pit;
}

test('menu/pit:r1s1#dtp3y Elfos turns and the walls run up', async ({ game }) => {
  await game.open();
  const before = pitOf(await game.advance());
  const after = pitOf(await game.advance(1000));
  expect(after.elfos.angle).not.toBeCloseTo(before.elfos.angle, 0);
  // A picture shifted up by its offset: the offset grows
  expect(after.wallOffset).toBeGreaterThan(before.wallOffset + 50);
});

test('menu/pit:r1s2#k6grv Elfos stays between the walls', async ({ game }) => {
  await game.open();
  for (let second = 0; second < 60; second++) {
    const { elfos, gap } = pitOf(await game.advance(1000));
    expect(elfos.x).toBeGreaterThan(gap.left);
    expect(elfos.x).toBeLessThan(gap.right);
    expect(elfos.y).toBeGreaterThan(180);
    expect(elfos.y).toBeLessThan(300);
  }
});

test('menu/pit:r1s3#jz8pg Elfos flails', async ({ game }) => {
  await game.open();
  const frames = new Set<number>();
  for (let i = 0; i < 12; i++) frames.add(pitOf(await game.advance(75)).elfos.flail);
  expect(frames.size).toBe(8);
});

test('menu/pit:r2s1#y65ms the bottom of the pit is brighter than its top', async ({ game, page }) => {
  await game.open();
  const [top, bottom] = await page.evaluate(() => [window.gameTest.brightness(0, 30), window.gameTest.brightness(330, 30)]);
  expect(bottom).toBeGreaterThan(top + 30);
});

test('menu/pit:r1s4#n2dpz the eyes of Elfos wander, but not too much', async ({ game }) => {
  await game.open();
  const gazes: number[] = [];
  for (let i = 0; i < 200; i++) gazes.push(pitOf(await game.advance(50)).elfos.gaze);
  expect(new Set(gazes).size).toBeGreaterThanOrEqual(2);
  expect(gazes.filter((gaze, i) => i > 0 && gaze !== gazes[i - 1]).length).toBeLessThanOrEqual(20);
});

/** Runs the game until Elfos turns round at a wall. */
async function untilBump(game: Game): Promise<{ state: GameSnapshot; from: number; to: number }> {
  const xs = [pitOf(await game.advance(50)).elfos.x, pitOf(await game.advance(50)).elfos.x];
  for (let i = 0; i < 200; i++) {
    const state = await game.advance(50);
    const [a, b, c] = [xs[xs.length - 2], xs[xs.length - 1], pitOf(state).elfos.x];
    if (Math.sign(b - a) !== Math.sign(c - b)) return { state, from: b, to: c };
    xs.push(c);
  }
  throw new Error('Elfos did not touch a wall in ten seconds');
}

test('menu/pit:r3s1#m2qpw the walls push Elfos off', async ({ game }) => {
  await game.open();
  const middle = 320;
  const sides = new Set<string>();
  for (let i = 0; i < 2; i++) {
    const { from, to } = await untilBump(game);
    sides.add(from < middle ? 'left' : 'right');
    expect(Math.sign(to - from)).toBe(from < middle ? 1 : -1);
  }
  expect(sides).toEqual(new Set(['left', 'right']));
});

test('menu/pit:r3s2#nngk3 menu/pit:r3s3#d6dbr a bump makes sparks and a cloud, which goes away', async ({ game }) => {
  await game.open();
  expect(hasText(await game.advance(), 'Ouch!')).toBe(false);
  const { state } = await untilBump(game);
  expect(pitOf(state).sparks).toBeGreaterThan(0);
  expect(hasText(state, 'Ouch!')).toBe(true);
  expect(hasText(await game.advance(1000), 'Ouch!')).toBe(false);
});
