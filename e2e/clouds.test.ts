import { CHASE, Climb, ClimbEvent, type Controls, ELFOS, OWL, STRUGGLE, THIN } from '../src/clouds/Climb';
import { BRANCH, CloudKind, GROUND, PUFF, SMALL } from '../src/clouds/sky';
import type { CloudsSnapshot } from '../src/scenes/CloudsScene';
import type { GameSnapshot } from '../src/testing/testHook';
import { climbUp, FRAMES_PER_SECOND } from './climber';
import { expect, type Game, test } from './game';

const STEP = 1 / FRAMES_PER_SECOND;
const STILL: Controls = { run: 0, jump: false, held: false };

function cloudsOf(state: GameSnapshot): CloudsSnapshot {
  if (state.clouds === null) throw new Error(`this is not the climb: ${state.scenes.join(', ')}`);
  return state.clouds;
}

/** Elfos stands on a cloud of this kind, and there are no pelicans. */
function standOn(kind: CloudKind): Climb {
  const climb = new Climb();
  climb.pelicans = [];
  for (let i = 0; i < 90; i++) climb.step(STEP, STILL);
  const cloud = climb.clouds.find((one) => one.kind === kind);
  if (cloud === undefined) throw new Error(`there is no cloud that is ${kind}`);
  climb.x = cloud.x;
  climb.y = cloud.y;
  climb.on = cloud.id;
  return climb;
}

/** Right before the beak of a pelican. */
function caught(): Climb {
  const climb = new Climb();
  const [, , pelican] = climb.pelicans;
  climb.x = pelican.x - 40;
  climb.y = pelican.y + 14;
  climb.onGround = false;
  expect(climb.step(STEP, STILL)).toContain(ClimbEvent.Caught);
  return climb;
}

test('wonderland/clouds:r1s1#xhty6 a cloud takes Elfos along', () => {
  const drifting = standOn(CloudKind.Drifting);
  const { x } = drifting;
  for (let i = 0; i < 40; i++) drifting.step(STEP, STILL);
  expect(Math.abs(drifting.x - x)).toBeGreaterThan(5);
  expect(drifting.onGround).toBe(true);

  const puff = standOn(CloudKind.Puff);
  const { y } = puff;
  for (let i = 0; i < 180; i++) puff.step(STEP, STILL);
  expect(puff.y).toBeLessThan(y - 80);
  expect(puff.onGround).toBe(true);
});

test('wonderland/clouds:r1s2#he3d3 a thin cloud shrinks and bursts under him, and a new one comes', () => {
  const climb = standOn(CloudKind.Thin);
  const { on } = climb;
  const events: ClimbEvent[] = [];
  const goOn = (seconds: number): void => {
    for (let i = 0; i < seconds * FRAMES_PER_SECOND; i++) events.push(...climb.step(STEP, STILL));
  };
  goOn(THIN.bears - 0.2);
  expect(climb.on).toBe(on);
  const small = climb.clouds.find(({ id }) => id === on);
  if (small === undefined) throw new Error('the cloud is gone');
  const { width } = small;
  // It does not recover without him
  climb.on = null;
  climb.onGround = false;
  climb.y = small.y - 200;
  climb.step(STEP, STILL);
  expect(small.width).toBe(width);
  climb.y = small.y;
  climb.on = small.id;
  climb.onGround = true;
  goOn(0.4);
  expect(events).toContain(ClimbEvent.Gone);
  expect(climb.onGround).toBe(false);
  climb.fetcher = null;
  for (let i = 0; i < (THIN.gone + 0.2) * FRAMES_PER_SECOND; i++) climb.step(STEP, STILL);
  expect(small).toMatchObject({ gone: 0, strain: 0 });
  expect(small.width).toBeGreaterThan(width);
});

test('wonderland/clouds:r1s3#r8nda whoever falls into the fog is fetched by a pelican', () => {
  const climb = standOn(CloudKind.Rising);
  climb.clouds = [];
  climb.on = null;
  climb.onGround = false;
  const events: ClimbEvent[] = [];
  for (let i = 0; i < 60 * 8 && !events.includes(ClimbEvent.Dropped); i++) {
    events.push(...climb.step(STEP, STILL));
    expect(climb.fetcher !== null).toBe(events.includes(ClimbEvent.Lost) && !events.includes(ClimbEvent.Dropped));
  }
  expect(events).toEqual(expect.arrayContaining([ClimbEvent.Lost, ClimbEvent.Dropped]));
  expect(climb).toMatchObject({ x: ELFOS.start, y: GROUND, onGround: true });
});

test('wonderland/clouds:r1s3#r8nda whoever falls off the branch of the oak is brought back to it', () => {
  const climb = new Climb(5);
  climb.beginOnBranch();
  climb.clouds = [];
  climb.pelicans = [];
  const events: ClimbEvent[] = [];
  for (let i = 0; i < 60 * 12 && !events.includes(ClimbEvent.Dropped); i++) events.push(...climb.step(STEP, { ...STILL, run: events.includes(ClimbEvent.Lost) ? 0 : -1 }));
  expect(events).toContain(ClimbEvent.Dropped);
  expect(climb).toMatchObject({ y: BRANCH.y, onGround: true });
});

test('wonderland/clouds:r2s1#k56sn a pelican flies towards him in waves, and carries him back above the beginning', () => {
  const free = new Climb();
  const [before] = structuredClone(free.pelicans);
  const heights: number[] = [];
  for (let i = 0; i < 120; i++) {
    free.step(STEP, STILL);
    heights.push(free.pelicans[0].y);
  }
  expect(free.pelicans[0].x).toBeLessThan(before.x - 100);
  expect(Math.max(...heights) - Math.min(...heights)).toBeCloseTo(18, 0);

  const climb = caught();
  const events: ClimbEvent[] = [];
  const { y } = climb;
  for (let i = 0; i < 60 * 15 && climb.isCaught; i++) {
    events.push(...climb.step(STEP, STILL));
    expect(Math.abs(climb.y - y)).toBeLessThan(20);
  }
  expect(events).toContain(ClimbEvent.Dropped);
  for (let i = 0; i < 60 * 5 && !climb.onGround; i++) climb.step(STEP, STILL);
  // On the ground, or on a puff of smoke, which drifts by there
  expect(climb.onGround).toBe(true);
  expect(climb.y).toBeGreaterThan(PUFF.to);
  expect(Math.abs(climb.x - ELFOS.start)).toBeLessThan(40);
});

test('wonderland/clouds:r2s2#kdjd8 whoever struggles gets out of the beak high up', () => {
  const climb = caught();
  const before = climb.x;
  let presses = 0;
  // Five presses a second
  for (let i = 0; i < 60 * 6 && climb.isCaught; i++) {
    const jump = i % 12 === 0;
    presses += Number(jump);
    climb.step(STEP, { ...STILL, jump });
  }
  expect(climb.isCaught).toBe(false);
  expect(presses).toBeGreaterThanOrEqual(STRUGGLE.presses);
  expect(climb.x).toBeGreaterThan(before - 700);
  expect(climb.safe).toBeGreaterThan(1);
});

test('wonderland/clouds:r1s4#kq6qn the mouse leads him', async ({ game, page }) => {
  const before = cloudsOf(await game.continueAt('clouds', 4000));
  const canvas = await page.locator('canvas').boundingBox();
  if (canvas === null) throw new Error('there is no canvas');
  await page.mouse.move(canvas.x + canvas.width * 0.9, canvas.y + canvas.height * 0.4);
  await page.mouse.down();
  const after = cloudsOf(await game.advance(250));
  await page.mouse.up();
  expect(after.x).toBeGreaterThan(before.x + 20);
  expect(after.y).toBeLessThan(before.y - 30);
});

test('wonderland/clouds:r2s3#j4xks only his eyes are seen in the pouch of the pelican', async ({ game }) => {
  let state = cloudsOf(await game.continueAt('clouds', 3500));
  expect(state.seen).toEqual({ elfos: true, pouch: 0, eyes: false });
  // Over the edge, into the fog
  await game.page.keyboard.down('d');
  for (let i = 0; i < 200 && state.seen.elfos; i++) state = cloudsOf(await game.advance(50));
  await game.page.keyboard.up('d');
  state = cloudsOf(await game.advance(500));
  expect(state.seen).toMatchObject({ elfos: false, eyes: true });
  expect(state.seen.pouch).toBeGreaterThan(0.9);

  for (let i = 0; i < 300 && !state.seen.elfos; i++) state = cloudsOf(await game.advance(50));
  state = cloudsOf(await game.advance(1000));
  expect(state.seen).toMatchObject({ elfos: true, eyes: false });
  expect(state.seen.pouch).toBeLessThan(0.01);
});

/** Presses the keys as they were pressed in the rules alone; ends in front of the last frame. */
async function replay(game: Game, pressed: readonly Controls[]): Promise<GameSnapshot> {
  const { keyboard } = game.page;
  let state = await game.advance(0);
  let run = 0;
  let held = false;
  let waiting = 0;
  const catchUp = async (): Promise<void> => {
    if (waiting > 0) state = await game.advance((waiting - 0.5) * STEP * 1000);
    waiting = 0;
  };
  for (const controls of pressed) {
    if (controls.run !== run || controls.jump || controls.held !== held) {
      await catchUp();
      if (controls.run !== run) {
        if (run !== 0) await keyboard.up(run < 0 ? 'a' : 'd');
        if (controls.run !== 0) await keyboard.down(controls.run < 0 ? 'a' : 'd');
        run = controls.run;
      }
      if (held && (controls.jump || !controls.held)) await keyboard.up('w');
      if (controls.jump || (controls.held && !held)) await keyboard.down('w');
      held = controls.held;
    }
    waiting += 1;
  }
  await catchUp();
  if (run !== 0) await keyboard.up(run < 0 ? 'a' : 'd');
  return state;
}

test('wonderland/clouds:r3s1#ee3nv there is a way to the hollow in the oak', async ({ game, page }) => {
  // The whole climb, jump by jump
  test.slow();
  const { time } = cloudsOf(await game.continueAt('clouds', 3500));
  const climb = new Climb();
  while (climb.time < time - STEP / 2) climb.step(STEP, STILL);
  const pressed = climbUp(climb, 150);
  expect(climb).toMatchObject({ over: true, y: BRANCH.y });
  expect(cloudsOf(await replay(game, pressed))).toMatchObject({ phase: 'arrived', y: BRANCH.y });
  expect(await page.evaluate(() => localStorage.getItem('elfos-in-wonderland/save'))).toContain('"checkpoint":"hollow"');
  expect((await game.advance(3000)).scenes).toEqual(['Hollow']);
});

test('wonderland/clouds:r1s5#qkg55 the low way alone leads to the oak, too', () => {
  const climb = new Climb();
  climb.clouds = climb.clouds.filter(({ width, x }) => width >= SMALL || x < 1000);
  climbUp(climb, 150);
  expect(climb).toMatchObject({ over: true });
});

test('wonderland/clouds:r1s6#nm9kw so does the high way over the small clouds', () => {
  const climb = new Climb();
  // Of the big ones only those before the ways part, and where they meet
  climb.clouds = climb.clouds.filter(({ width, x }) => width < SMALL || x < 1000 || (x > 2750 && x < 2900) || x > 4250);
  climbUp(climb, 150);
  expect(climb).toMatchObject({ over: true });
});

test('wonderland/clouds:r4s1#t9m3e on the branch the owl takes two cells, and then two more, but never the last one', () => {
  const climb = new Climb(5);
  climb.beginOnBranch();
  const wait = (seconds: number): number => {
    for (let i = 0; i < seconds * FRAMES_PER_SECOND; i++) climb.step(STEP, STILL);
    return climb.hp;
  };
  expect(wait(OWL.first - 0.2)).toBe(5);
  expect(wait(0.4)).toBe(3);
  expect(wait(OWL.every)).toBe(1);
  expect(wait(OWL.every * 2)).toBe(1);
  expect(climb.over).toBe(false);
});

test('wonderland/clouds:r3s2#xzbd9 wonderland/clouds:r3s3#t7mcy near the hollow the owl strikes first, leaves him one cell, and then he runs', () => {
  for (const [hp, left] of [[5, 3], [2, 1], [1, 1]]) {
    const climb = new Climb(hp);
    climb.beginOnBranch();
    climb.x = BRANCH.goal - CHASE.near + 1;
    expect(climb.step(STEP, STILL)).toContain(ClimbEvent.OwlComes);
    const { x } = climb;
    const right: Controls = { run: 1, jump: true, held: true };
    let events = climb.step(STEP, right);
    while (!events.includes(ClimbEvent.OwlStrikes)) {
      expect(climb.x).toBe(x);
      events = climb.step(STEP, right);
    }
    expect(climb.hp).toBe(left);
    while (!climb.over) events = climb.step(STEP, STILL);
    expect(events).toEqual([ClimbEvent.Oak]);
    expect(climb.hp).toBe(left);
  }
});

test('wonderland/clouds:r4s2#ee8rm the edges of the picture get red before the owl strikes', async ({ game }) => {
  const begun = cloudsOf(await game.continueAt('oak'));
  expect(begun).toMatchObject({ y: BRANCH.y, hp: 2 });
  let red = 0;
  for (let i = 0; i < 20; i++) red = Math.max(red, cloudsOf(await game.advance(60 + i)).danger, cloudsOf(await game.advance(200)).danger);
  expect(red).toBeGreaterThan(0.4);
  expect(cloudsOf(await game.advance(2500)).hp).toBe(1);
});
