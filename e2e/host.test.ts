import type { TeaSnapshot } from '../src/scenes/PartyScene';
import { Duel, HeadPlace, HOST_HP, ShotKind } from '../src/tea/Duel';
import { Dish, TABLE_TOP } from '../src/tea/layout';
import { type Controls, FoeKind, TeaEvent } from '../src/tea/TeaParty';
import type { GameSnapshot } from '../src/testing/testHook';
import { fight } from './bots';
import { expect, type Game, hasText, test } from './game';

const STILL: Controls = { run: 0, up: false, down: false, hide: false, jump: false, use: false };
const middle = { realInRange: (min: number, max: number): number => (min + max) / 2 };
const KEYS = { [-1]: 'a', [1]: 'd' };
const FRAME = 100;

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
  return teaOf(await game.toActTwo('host', 9500));
}

test('wonderland/host:r1s1#r5cmj a poke, and the head falls off', async ({ game }) => {
  expect(teaOf(await game.toActTwo('host', 3000)).phase).toBe('opening');
  expect(teaOf(await game.advance(5500))).toMatchObject({ phase: 'playing', hp: 2, host: { hp: 4, head: 'on' } });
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

test('wonderland/host:r3s2#fjdd3 the fight can be won', async ({ game, page }) => {
  // A whole fight, move by move: with other tests beside it it takes nearly all the time that a test has
  test.slow();
  let tea = await toFight(game);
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
  expect(await page.evaluate(() => localStorage.getItem('elfos-in-wonderland/save'))).toContain('"checkpoint":"after-host"');
  expect((await game.advance(5000)).scenes).toEqual(['ToBeContinued']);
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
