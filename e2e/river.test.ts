import { BACK, Course, ObstacleKind, type Place, reachOf, RIVER_LENGTH, SIDES } from '../src/river/Course';
import { River } from '../src/river/River';
import type { RiverSnapshot } from '../src/scenes/RiverScene';
import type { GameSnapshot } from '../src/testing/testHook';
import { expect, type Game, hasText, test } from './game';

const STEP = 100;

function riverOf(state: GameSnapshot): RiverSnapshot {
  if (state.river === null) throw new Error(`this is not the river: ${state.scenes.join(', ')}`);
  return state.river;
}

async function toRiding(game: Game): Promise<RiverSnapshot> {
  return riverOf(await game.continueAt('river').then(() => game.advance(2500)));
}

/** Steers with the keys to where it is told, step by step, for as long as it is told. */
async function steer(game: Game, to: (river: RiverSnapshot) => number, on: (river: RiverSnapshot) => boolean): Promise<GameSnapshot> {
  let held: 'a' | 'd' | null = null;
  let state = await game.advance();
  while (state.river !== null && state.river.phase === 'riding' && on(state.river)) {
    const off = to(state.river) - state.river.x;
    const key = Math.abs(off) < 8 ? null : off < 0 ? 'a' : 'd';
    if (key !== held) {
      if (held !== null) await game.page.keyboard.up(held);
      if (key !== null) await game.page.keyboard.down(key);
      held = key;
    }
    state = await game.advance(key === null ? STEP * 2 : STEP);
  }
  if (held !== null) await game.page.keyboard.up(held);
  return state;
}

/** Along the lane, and a little aside for the ramps in it. */
function overRamps({ at, ramp }: RiverSnapshot, lane: number): number {
  return ramp !== null && ramp.at - at < 100 && Math.abs(ramp.x - lane) < 60 ? ramp.x : lane;
}

test('wonderland/river:r1s1#petj8 Elfos splashes about until the door comes by', async ({ game }) => {
  expect(riverOf(await game.continueAt('river')).phase).toBe('floundering');
  expect(riverOf(await game.advance(2500)).phase).toBe('riding');
});

test('wonderland/river:r2s1#j7xr4 wonderland/river:r2s2#k2txc the keys and the mouse steer', async ({ game, page }) => {
  const start = await toRiding(game);
  await page.keyboard.down('d');
  const right = riverOf(await game.advance(1500));
  await page.keyboard.up('d');
  expect(right.x).toBeGreaterThan(start.x + 60);
  const edge = riverOf(await game.advance(0));
  expect(edge.x).toBeLessThanOrEqual(622);

  const canvas = await page.locator('canvas').boundingBox();
  if (canvas === null) throw new Error('there is no canvas');
  await page.mouse.move(canvas.x + canvas.width * 0.4, canvas.y + canvas.height * 0.6);
  await page.mouse.down();
  const left = riverOf(await game.advance(700));
  await page.mouse.up();
  expect(left.x).toBeLessThan(right.x - 60);
});

test('wonderland/river:r2s3#s3wyx he goes ahead and falls back', async ({ game, page }) => {
  const start = await toRiding(game);
  await page.keyboard.down('w');
  const up = riverOf(await game.advance(1000));
  await page.keyboard.up('w');
  expect(up.y).toBeLessThan(start.y - 80);
  expect(up.ahead).toBeGreaterThan(start.ahead + 50);
  await page.keyboard.down('s');
  const down = riverOf(await game.advance(2200));
  await page.keyboard.up('s');
  expect(down.y).toBeGreaterThan(start.y + 20);
  expect(down.y).toBeLessThan(360);
});

test('wonderland/river:r3s1#prfw2 wonderland/river:r3s2#xr2jz rocks hurt, and in the end he drowns', async ({ game }) => {
  await toRiding(game);
  const hit = riverOf(await steer(game, ({ rock }) => rock, ({ hp }) => hp === 2));
  expect(hit).toMatchObject({ hp: 1 });
  expect(hit.speed).toBeLessThan(90);
  // Only far from the wave, or it would have him first
  const end = await steer(game, (river) => (river.ahead > 110 ? river.rock : overRamps(river, river.way)), () => true);
  expect(riverOf(end)).toMatchObject({ phase: 'drowning', hp: 0 });
  expect(hasText(await game.advance(9000), 'GAME OVER')).toBe(true);
  expect((await game.press('Space')).scenes).toEqual(['River']);
});

test('wonderland/river:r4s1#m8yx9 wonderland/river:r5s1#dmsd3 on the way through he is safe and gets faster, down to the end', async ({ game }) => {
  await toRiding(game);
  let fastest = 0;
  let hp = 2;
  let away = 0;
  await steer(game, (river) => overRamps(river, river.way), (river) => {
    fastest = Math.max(fastest, river.speed);
    ({ hp } = river);
    away = Math.max(away, river.ahead);
    return true;
  });
  expect(fastest).toBeGreaterThan(180);
  expect(away).toBeGreaterThan(130);
  // Every row can be passed unhurt; the hand of the test is not that steady
  expect(hp).toBeGreaterThanOrEqual(1);
  expect((await game.advance(2000)).scenes).toEqual(['Beach']);
  expect(await game.page.evaluate(() => localStorage.getItem('elfos-in-wonderland/save'))).toContain('"checkpoint":"beach"');
});

test('wonderland/river:r4s2#gcx8y without the ramps the wave gets him', async ({ game }) => {
  await toRiding(game);
  let ahead = 0;
  let hp = 2;
  const end = await steer(game, ({ way, at, ramp }) => (ramp === null || ramp.at - at > 100 ? way : ramp.x + (ramp.x < 320 ? 45 : -45)), (river) => {
    ({ ahead, hp } = river);
    return true;
  });
  expect(riverOf(end).phase).toBe('drowning');
  expect(ahead).toBeLessThan(40);
  expect(hp).toBeGreaterThan(0);
  expect(hasText(await game.advance(9000), 'GAME OVER')).toBe(true);
});

test('wonderland/river:r6s1#pjta7 DR-47 speaks from the pocket', async ({ game }) => {
  const state = await game.continueAt('river', 3300, { found: ['antlers', 'dr47'] });
  expect(hasText(state, 'Conclusion: I like it.')).toBe(true);
  expect(hasText(await game.advance(5000), 'Conclusion')).toBe(false);
});

test('wonderland/river:r6s2#y78e9 the wave takes DR-47 off the door', async ({ game }) => {
  expect(hasText(await game.continueAt('river', 3300), 'Conclusion')).toBe(false);
  await toRiding(game);
  expect(hasText(await game.advance(1200), 'Mistress!!!')).toBe(true);
  expect(hasText(await game.advance(4000), 'Mistress!!!')).toBe(false);
});

test('wonderland/river:r7s1#j23e6 wonderland/river:r7s2#y2s5y the shoe of Alice is kept, and is there again', async ({ game }) => {
  const { shoe } = await toRiding(game);
  if (shoe === null) throw new Error('there is no shoe');
  const state = await steer(game, (river) => overRamps(river, river.detour), (river) => river.shoe !== null);
  expect(riverOf(state).shoe).toBeNull();
  expect(hasText(await game.advance(300), 'Collectable found')).toBe(true);
  expect(await game.page.evaluate(() => localStorage.getItem('elfos-in-wonderland/save'))).toContain('"found":["antlers","shoe"]');

  expect(riverOf(await game.continueAt('river', 3000, { found: ['antlers', 'shoe'] })).shoe).not.toBeNull();
});

test('wonderland/river:r7s3#qth5j the shoe gives a cell back, and a new one the first time', () => {
  for (const { grows, before, after } of [{ grows: false, before: 2, after: 3 }, { grows: false, before: 4, after: 4 }, { grows: true, before: 4, after: 5 }]) {
    const river = new River(randomFrom(1), { full: 4, grows });
    river.course.obstacles.length = 0;
    river.course.ramps.length = 0;
    Object.assign(river.course.shoe, { at: 100, x: river.x });
    river.hp = before;
    while (river.at < 200) river.step(1 / 60, 0, 0);
    expect(river.course.shoe.taken).toBe(true);
    expect(river.hp).toBe(after);
  }
});

/** Numbers that look random, and are the same in every run. */
function randomFrom(seed: number): { realInRange: (min: number, max: number) => number } {
  let state = seed;
  return {
    realInRange: (min, max) => {
      state = (state * 48271) % 2147483647;
      return min + ((max - min) * state) / 2147483647;
    },
  };
}

/** Goes ahead in small steps with all places where the door can be unhurt; it knows nothing of the lane. */
function canPass({ obstacles }: Course): boolean {
  const step = 4;
  let places = new Set([320]);
  for (let at = 0; at < RIVER_LENGTH && places.size > 0; at += step) {
    const near = obstacles.filter((obstacle) => Math.abs(obstacle.at - at) < reachOf(obstacle.kind).at);
    // With the ramps he gets aside not quite as fast as ahead
    const aside = (at / step) % 4 === 0 ? [0] : [-step, 0, step];
    const next = [...places].flatMap((x) => aside.map((by) => x + by));
    places = new Set(next.filter((x) => x >= SIDES.left && x <= SIDES.right && !near.some((obstacle) => Math.abs(obstacle.x - x) < reachOf(obstacle.kind).x)));
  }
  return places.size > 0;
}

test('wonderland/river:r3s3#zy9b6 every ride is another one, and can be ridden', () => {
  const courses = Array.from({ length: 200 }, (_, i) => new Course(randomFrom(i + 1)));
  expect(new Set(courses.map(({ obstacles }) => JSON.stringify(obstacles))).size).toBe(courses.length);
  expect(courses.filter((course) => !canPass(course))).toEqual([]);
  for (const { shoe, ramps } of courses) {
    expect(ramps.some(({ at, x }) => at === shoe.at && Math.abs(x - shoe.x) > 180)).toBe(true);
  }
});

test('wonderland/river:r3s4#hjm44 narrow paths pass the ramps by', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const course = new Course(randomFrom(seed));
    expect(course.paths).toHaveLength(2);
    // The ramp behind the shoe is for whoever comes back from it
    const ramps = course.ramps.filter(({ at }) => at !== course.shoe.at + BACK);
    course.paths.forEach((_, path) => {
      const from = (place: Place): number => Math.abs(course.pathAt(path, place.at) - place.x);
      expect(Math.min(...ramps.map(from))).toBeGreaterThan(40);
      const hit = course.obstacles.filter(({ at, x, kind }) => {
        const reach = reachOf(kind);
        return [-reach.at, 0, reach.at].some((by) => Math.abs(course.pathAt(path, at + by) - x) <= reach.x);
      });
      expect(hit).toEqual([]);
    });
  }
});

/** How far a reef gets from the straight line between its ends. */
function bendOf(reef: readonly Place[]): number {
  const [a, b] = [reef[0], reef[reef.length - 1]];
  const length = Math.hypot(b.at - a.at, b.x - a.x);
  return Math.max(...reef.map(({ at, x }) => Math.abs((b.x - a.x) * (at - a.at) - (b.at - a.at) * (x - a.x)) / length));
}

test('wonderland/river:r3s5#mfe5s there are reefs, and never two dodos in one picture', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const { obstacles, reefs } = new Course(randomFrom(seed));
    expect(reefs.length).toBeGreaterThan(5);
    expect(Math.min(...reefs.map(bendOf))).toBeGreaterThan(2);
    const dodos = obstacles.filter(({ kind }) => kind === ObstacleKind.Dodo);
    expect(dodos.length).toBeGreaterThan(0);
    for (let i = 1; i < dodos.length; i++) expect(dodos[i].at - dodos[i - 1].at).toBeGreaterThan(360);
  }
});

test('wonderland/river:r4s3#b5p8f from a ramp the door flies over a rock', () => {
  for (const withRamp of [true, false]) {
    const river = new River(randomFrom(1), { full: 4, grows: false });
    const { ramps, obstacles } = river.course;
    ramps.splice(0, ramps.length, ...(withRamp ? [{ at: 100, x: river.x, taken: false }] : []));
    obstacles.splice(0, obstacles.length, { at: 180, x: river.x, kind: ObstacleKind.Rock });
    while (river.at < 400) river.step(1 / 60, 0, 0);
    expect(river.hp).toBe(withRamp ? 4 : 3);
  }
});
