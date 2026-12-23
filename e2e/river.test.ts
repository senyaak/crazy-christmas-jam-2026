import type { RiverSnapshot } from '../src/scenes/RiverScene';
import type { GameSnapshot } from '../src/testing/testHook';
import { expect, type Game, hasText, test } from './game';

const STEP = 100;

function riverOf(state: GameSnapshot): RiverSnapshot {
  if (state.river === null) throw new Error(`this is not the river: ${state.scenes.join(', ')}`);
  return state.river;
}

async function toRiding(game: Game): Promise<RiverSnapshot> {
  return riverOf(await game.toActTwo('river').then(() => game.advance(2500)));
}

/** Steers with the keys to where it is told, step by step, for as long as it is told. */
async function steer(game: Game, to: (river: RiverSnapshot) => number, on: (river: RiverSnapshot) => boolean): Promise<GameSnapshot> {
  let held: 'a' | 'd' | null = null;
  let state = await game.advance();
  while (state.river !== null && state.river.phase === 'riding' && on(state.river)) {
    const off = to(state.river) - state.river.x;
    const key = Math.abs(off) < 14 ? null : off < 0 ? 'a' : 'd';
    if (key !== held) {
      if (held !== null) await game.page.keyboard.up(held);
      if (key !== null) await game.page.keyboard.down(key);
      held = key;
    }
    state = await game.advance(STEP);
  }
  if (held !== null) await game.page.keyboard.up(held);
  return state;
}

test('wonderland/river:r1s1#petj8 Elfos splashes about until the door comes by', async ({ game }) => {
  expect(riverOf(await game.toActTwo('river')).phase).toBe('floundering');
  expect(riverOf(await game.advance(2500)).phase).toBe('riding');
});

test('wonderland/river:r2s1#j7xr4 wonderland/river:r2s2#k2txc the keys and the mouse steer', async ({ game, page }) => {
  const start = await toRiding(game);
  await page.keyboard.down('d');
  const right = riverOf(await game.advance(1500));
  await page.keyboard.up('d');
  expect(right.x).toBeGreaterThan(start.x + 60);
  const edge = riverOf(await game.advance(0));
  expect(edge.x).toBeLessThanOrEqual(606);

  const canvas = await page.locator('canvas').boundingBox();
  if (canvas === null) throw new Error('there is no canvas');
  await page.mouse.move(canvas.x + canvas.width * 0.4, canvas.y + canvas.height * 0.6);
  await page.mouse.down();
  const left = riverOf(await game.advance(700));
  await page.mouse.up();
  expect(left.x).toBeLessThan(right.x - 60);
});

test('wonderland/river:r3s1#prfw2 wonderland/river:r3s2#xr2jz fires hurt, and in the end he drowns', async ({ game }) => {
  await toRiding(game);
  const hit = riverOf(await steer(game, ({ rock }) => rock, ({ hp }) => hp === 4));
  expect(hit).toMatchObject({ hp: 3 });
  expect(hit.speed).toBeLessThan(120);
  // Only far from the wave, or it would have him first
  const end = await steer(game, ({ rock, way, ahead }) => (ahead > 90 ? rock : way), () => true);
  expect(riverOf(end)).toMatchObject({ phase: 'drowning', hp: 0 });
  expect(hasText(await game.advance(9000), 'GAME OVER')).toBe(true);
  expect((await game.press('Space')).scenes).toEqual(['River']);
});

test('wonderland/river:r4s1#m8yx9 wonderland/river:r5s1#dmsd3 on the way through he is safe and gets faster, down to the end', async ({ game }) => {
  await toRiding(game);
  let fastest = 0;
  let hp = 4;
  let away = 0;
  await steer(game, ({ way }) => way, (river) => {
    fastest = Math.max(fastest, river.speed);
    ({ hp } = river);
    away = Math.max(away, river.ahead);
    return true;
  });
  expect(fastest).toBeGreaterThan(200);
  expect(away).toBeGreaterThan(180);
  // Every row can be passed unhurt; the hand of the test is not that steady
  expect(hp).toBeGreaterThanOrEqual(3);
  expect((await game.advance(2000)).scenes).toEqual(['ToBeContinued']);
  expect(await game.page.evaluate(() => localStorage.getItem('elfos-in-wonderland/save'))).toContain('"checkpoint":"end"');
});

test('wonderland/river:r4s2#gcx8y without the arrows the wave gets him', async ({ game }) => {
  await toRiding(game);
  let ahead = 0;
  let hp = 4;
  const end = await steer(game, ({ way, at, boost }) => (boost === null || boost.at - at > 75 ? way : boost.x + (boost.x < 320 ? 90 : -90)), (river) => {
    ({ ahead, hp } = river);
    return true;
  });
  expect(riverOf(end).phase).toBe('drowning');
  expect(ahead).toBeLessThan(40);
  expect(hp).toBeGreaterThan(0);
  expect(hasText(await game.advance(9000), 'GAME OVER')).toBe(true);
});
