import type { TeaSnapshot } from '../src/scenes/PartyScene';
import { Duel, GLARE, HeadPlace, HOST_HP, ShotKind } from '../src/tea/Duel';
import { Dish, TABLE_TOP } from '../src/tea/layout';
import { type Controls, FoeKind, RUN, TeaEvent } from '../src/tea/TeaParty';
import type { GameSnapshot } from '../src/testing/testHook';
import { fight } from './bots';
import { expect, type Game, hasText, test } from './game';

const STILL: Controls = { run: 0, up: false, down: false, hide: false, jump: false, use: false };
const middle = { realInRange: (min: number, max: number): number => (min + max) / 2 };
const KEYS = { [-1]: 'a', [1]: 'd' };
const FRAME = 50;

function teaOf(state: GameSnapshot): TeaSnapshot {
  if (state.tea === null) throw new Error(`this is not the fight: ${state.scenes.join(', ')}`);
  return state.tea;
}

/** Goes on, with nobody hurt, until the event comes. */
function until(duel: Duel, wanted: TeaEvent, seconds = 30): void {
  for (let i = 0; i < seconds * 60; i++) {
    duel.hp = 4;
    if (duel.step(1 / 60, STILL).includes(wanted)) return;
  }
  throw new Error(`no ${wanted} in ${seconds} s`);
}

function goOn(duel: Duel, on: () => boolean): void {
  for (let i = 0; i < 60 * 30 && on(); i++) {
    duel.hp = 4;
    duel.step(1 / 60, STILL);
  }
}

const headLies = (duel: Duel): boolean => duel.lying.some(({ dish }) => dish === Dish.Head);

function throwHead(duel: Duel): TeaEvent[] {
  duel.x = 340;
  duel.y = TABLE_TOP;
  duel.facing = 1;
  duel.carries = { id: 900, dish: Dish.Head, x: 0, y: 0 };
  duel.foes = [];
  duel.head = HeadPlace.Off;
  const events = duel.step(1 / 60, { ...STILL, use: true });
  for (let i = 0; i < 100; i++) events.push(...duel.step(1 / 60, STILL));
  return events;
}

async function toFight(game: Game): Promise<TeaSnapshot> {
  return teaOf(await game.continueAt('host', 9500));
}

test('wonderland/host:r1s1#r5cmj wonderland/host:r1s2#sac3s a poke, and the head falls off, and the hat for good', async ({ game }) => {
  expect(teaOf(await game.continueAt('host', 3000))).toMatchObject({ phase: 'opening', host: { hat: true } });
  expect(teaOf(await game.advance(5500))).toMatchObject({ phase: 'playing', hp: 2, host: { hat: false, hp: 4, head: 'on' } });
});

test('wonderland/host:r2s1#f3xkk a mug breaks', () => {
  const duel = new Duel(middle, { full: 4, grows: false });
  until(duel, TeaEvent.Mug);
  duel.x = 60;
  until(duel, TeaEvent.Break, 2);
  expect(duel.shots).toEqual([]);
});

test('wonderland/host:r2s2#nyd3y wonderland/host:r2s3#k72r6 the head rolls, lies, and goes home', () => {
  const duel = new Duel(middle, { full: 4, grows: false });
  until(duel, TeaEvent.HeadOff);
  expect(duel.head).toBe(HeadPlace.Off);
  goOn(duel, () => !duel.shots.some(({ kind, rolling }) => kind === ShotKind.Head && rolling));
  expect(headLies(duel)).toBe(false);
  goOn(duel, () => !headLies(duel));
  expect(headLies(duel)).toBe(true);
  goOn(duel, () => duel.head !== HeadPlace.On);
  expect(duel.head).toBe(HeadPlace.On);
  expect(headLies(duel)).toBe(false);
});

test('wonderland/host:r2s4#aa4tj without health the fight starts anew', async ({ game }) => {
  await toFight(game);
  let state = await game.advance();
  for (let i = 0; i < 300 && teaOf(state).phase === 'playing'; i++) state = await game.advance(500);
  expect(teaOf(state)).toMatchObject({ phase: 'dying', hp: 0 });
  expect(hasText(await game.advance(7000), 'GAME OVER')).toBe(true);
  expect((await game.press('Space')).scenes).toEqual(['Host']);
});

test('wonderland/host:r3s1#rz23e his own head hurts him, and nothing else', () => {
  const duel = new Duel(middle, { full: 4, grows: false });
  expect(throwHead(duel)).toContain(TeaEvent.HostHit);
  expect(duel.hostHp).toBe(HOST_HP - 1);
  expect(duel.head).toBe(HeadPlace.On);
});

test('wonderland/host:r3s2#fjdd3 wonderland/host:r3s3#h3x8g wonderland/host:r3s4#yzn6v the fight can be won', async ({ game, page }) => {
  // A whole fight, move by move: with other tests beside it it takes nearly all the time that a test has
  test.slow();
  // With all that can be found: the hand of the test is not as steady as that of a player
  let tea = teaOf(await game.continueAt('host', 9500, { found: ['antlers', 'dr47', 'shoe', 'acorn'] }));
  let held: 'a' | 'd' | null = null;
  while (tea.phase === 'playing') {
    const { run, jump, use } = fight(tea);
    const key = run === 0 ? null : (KEYS[run] === 'a' ? 'a' : 'd');
    if (key !== held) {
      if (held !== null) await page.keyboard.up(held);
      if (key !== null) await page.keyboard.down(key);
      held = key;
    }
    if (jump) await page.keyboard.press('w');
    if (use) await page.keyboard.press('Space');
    tea = teaOf(await game.advance(FRAME));
  }
  if (held !== null) await page.keyboard.up(held);
  expect(tea).toMatchObject({ phase: 'won', host: { hp: 0 } });
  expect(await page.evaluate(() => localStorage.getItem('elfos-in-wonderland/save'))).toContain('"checkpoint":"caterpillar"');
  expect(hasText(await game.advance(4000), 'the master')).toBe(false);
  expect(hasText(await game.advance(1500), 'the skills of the master')).toBe(true);
  expect((await game.advance(8000)).scenes).toEqual(['Caterpillar']);
});

test('wonderland/host:r4s1#sm2y7 squirrels and bees come', () => {
  const duel = new Duel(middle, { full: 4, grows: false });
  const came = new Set<FoeKind>();
  goOn(duel, () => {
    for (const { kind } of duel.foes) came.add(kind);
    return came.size < 2;
  });
  expect(came).toEqual(new Set([FoeKind.Squirrel, FoeKind.Bee]));
});

/** Of every two numbers he picks this part of the way from one to the other. */
const picks = (part: number): { realInRange: (min: number, max: number) => number } => ({ realInRange: (min, max) => min + (max - min) * part });

/** The way of the head from the neck until it lies on the table. */
function headWay(part: number): { x: number; y: number }[] {
  const duel = new Duel(picks(part), { full: 4, grows: false });
  until(duel, TeaEvent.HeadOff);
  const way: { x: number; y: number }[] = [];
  goOn(duel, () => {
    way.push(...duel.shots.filter(({ kind }) => kind === ShotKind.Head).map(({ x, y }) => ({ x, y })));
    return !headLies(duel);
  });
  return way;
}

test('wonderland/host:r2s10#k382d the head boils before he throws it, is hot until it lies, and cools down', async ({ game }) => {
  let tea = teaOf(await game.continueAt('host', 9500, { found: ['antlers', 'dr47', 'shoe', 'acorn'] }));
  const hostOf = (): NonNullable<TeaSnapshot['host']> => {
    if (tea.host === null) throw new Error('there is no host');
    return tea.host;
  };
  const on = async (while_: () => boolean): Promise<void> => {
    for (let i = 0; i < 200 && while_(); i++) tea = teaOf(await game.advance(50));
    expect(while_()).toBe(false);
  };
  expect(hostOf()).toMatchObject({ boiling: 0, heat: 0 });
  await on(() => hostOf().boiling < 0.9);
  await on(() => hostOf().heat === 0);
  expect(hostOf()).toMatchObject({ heat: 1, boiling: 0 });
  await on(() => hostOf().shots.some(({ kind }) => kind === 'head'));
  await on(() => hostOf().heat > 0);
});

test('wonderland/host:r2s5#dzhp8 he throws his head high', () => {
  const way = headWay(0.7);
  expect(Math.min(...way.map(({ y }) => y))).toBeLessThan(120);
});

test('wonderland/host:r2s9#g8ezz after the throw his head rolls a little or far, and hurts as long as it rolls', () => {
  const far = [0.55, 0.75, 0.95].map((part) => {
    const xs = headWay(part).map(({ x }) => x);
    return Math.max(...xs) - Math.min(...xs);
  });
  expect(new Set(far.map(Math.round)).size).toBe(3);

  const duel = new Duel(middle, { full: 4, grows: false });
  duel.x = 100;
  // Slow, and nearly at its end
  duel.shots = [{ id: 960, kind: ShotKind.Head, x: 160, y: TABLE_TOP, vx: -110, vy: 0, rolling: true, rolls: { speed: 110, drag: 130 }, glares: false }];
  const events: TeaEvent[] = [];
  for (let i = 0; i < 60; i++) events.push(...duel.step(1 / 60, STILL));
  expect(events).toContain(TeaEvent.Hurt);
});

test('wonderland/host:r2s6#z39s7 or it rolls to the edge and stops on its way back', () => {
  const stops = [0.05, 0.25, 0.45].map((part) => {
    const way = headWay(part);
    expect(Math.min(...way.map(({ y }) => y))).toBeGreaterThan(200);
    expect(Math.min(...way.map(({ x }) => x))).toBeLessThan(26);
    return way[way.length - 1].x;
  });
  expect(stops[0]).toBeGreaterThan(40);
  expect(stops[1]).toBeGreaterThan(stops[0] + 20);
  expect(stops[2]).toBeGreaterThan(stops[1] + 20);
});

test('wonderland/host:r4s2#m6h8j a head knocks down squirrels and bees, and goes on', () => {
  const duel = new Duel(middle, { full: 4, grows: false });
  duel.x = 200;
  duel.foes = [FoeKind.Squirrel, FoeKind.Bee].map((kind, i) => ({ id: 910 + i, kind, x: 270 + i * 20, y: TABLE_TOP - i * 40, vx: 0, vy: 0, awake: false, wait: 9, diving: false }));
  duel.shots = [{ id: 920, kind: ShotKind.Head, x: 340, y: TABLE_TOP, vx: -200, vy: 0, rolling: true, rolls: { speed: 200, drag: 50 }, glares: false }];
  const hits: TeaEvent[] = [];
  goOn(duel, () => {
    hits.push(...(duel.shots.length > 0 && duel.foes.some(({ kind }) => kind === FoeKind.Squirrel) ? [] : [TeaEvent.Hit]));
    return hits.length === 0;
  });
  expect(duel.shots).toHaveLength(1);

  const thrower = new Duel(middle, { full: 4, grows: false });
  thrower.x = 200;
  thrower.carries = { id: 930, dish: Dish.Head, x: 0, y: 0 };
  thrower.head = HeadPlace.Off;
  thrower.facing = 1;
  thrower.foes = [{ id: 931, kind: FoeKind.Squirrel, x: 250, y: TABLE_TOP, vx: 0, vy: 0, awake: false, wait: 9, diving: false }];
  const events = thrower.step(1 / 60, { ...STILL, use: true });
  for (let i = 0; i < 25 && thrower.foes.length > 0; i++) events.push(...thrower.step(1 / 60, STILL));
  expect(thrower.foes).toEqual([]);
  expect(thrower.flying).toHaveLength(1);
});

/** Elfos stands on the left, and a glare comes from the right at the height of his chest. */
function glared(): Duel {
  const duel = new Duel(middle, { full: 4, grows: false });
  duel.x = 120;
  duel.glares = [{ id: 940, x: 330, y: TABLE_TOP - GLARE.aims, vx: -GLARE.speed, vy: 0, left: GLARE.seconds }];
  return duel;
}

test('wonderland/host:r2s7#dd9bn a glare comes out of the eye of the head and flies after him', () => {
  const duel = new Duel(middle, { full: 4, grows: false });
  until(duel, TeaEvent.Glare);
  expect(duel.glares).toHaveLength(1);
  expect(GLARE.speed).toBeGreaterThan(RUN);
  expect(GLARE.speed).toBeLessThan(RUN * 1.25);

  const chased = glared();
  const events: TeaEvent[] = [];
  for (let i = 0; i < 60 * 3 && chased.glares.length > 0; i++) events.push(...chased.step(1 / 60, STILL));
  expect(events).toContain(TeaEvent.Hurt);
  expect(chased.hp).toBe(3);
});

test('wonderland/host:r2s8#mxcg9 whoever jumps over a glare is rid of it for the moment', () => {
  const jumper = glared();
  while (jumper.glares.some(({ x }) => x > jumper.x + 55)) jumper.step(1 / 60, STILL);
  jumper.step(1 / 60, { ...STILL, run: 1, jump: true });
  while (jumper.glares.some(({ x }) => x > jumper.x - 30)) jumper.step(1 / 60, { ...STILL, run: 1 });
  expect(jumper.hp).toBe(4);
});
