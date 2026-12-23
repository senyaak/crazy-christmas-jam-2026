import type { PitSnapshot } from '../src/scenes/PitScene';
import type { GameSnapshot } from '../src/testing/testHook';
import { expect, test } from './game';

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
  const frames = new Set<string>();
  for (let i = 0; i < 12; i++) frames.add(String(pitOf(await game.advance(75)).elfos.frame));
  expect(frames.size).toBe(8);
});

test('menu/pit:r2s1#y65ms the bottom of the pit is brighter than its top', async ({ game, page }) => {
  await game.open();
  const [top, bottom] = await page.evaluate(() => [window.gameTest.brightness(0, 30), window.gameTest.brightness(330, 30)]);
  expect(bottom).toBeGreaterThan(top + 30);
});
