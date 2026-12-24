import type { Page } from '@playwright/test';
import type { GameSnapshot } from '../src/testing/testHook';
import type { RaceSnapshot } from '../src/scenes/RaceScene';
import { expect, type Game, hasText, test } from './game';

function raceOf(state: GameSnapshot): RaceSnapshot {
  if (state.race === null) throw new Error(`there is no race: ${state.scenes.join(', ')}`);
  return state.race;
}

/** Runs the race until somebody asks: the player's own reindeer, or another. */
async function untilAsked(game: Game, own: boolean): Promise<{ race: RaceSnapshot; question: NonNullable<RaceSnapshot['question']> }> {
  for (let i = 0; i < 400; i++) {
    const race = raceOf(await game.advance(100));
    if (race.question !== null && (race.question.racer === race.own) === own) return { race, question: race.question };
  }
  throw new Error('nobody asked');
}

/** Runs the race to its end with a player of the given skill, and returns the state after it. */
async function play(page: Page, skill: { answers: boolean; cheers: boolean }): Promise<GameSnapshot> {
  return page.evaluate(({ answers, cheers }) => {
    // The keyboard of a script, not of the browser: a race takes hundreds of presses
    const press = (code: string, keyCode: number): void => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code, keyCode, bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code, keyCode, bubbles: true }));
    };
    for (let i = 0; i < 600; i++) {
      const state = window.gameTest.advance(150);
      if (state.race === null || state.race.phase !== 'running') return state;
      const { question, own } = state.race;
      if (answers && question !== null) {
        const left = (question.helps === 'left') === (question.racer === own);
        if (left) press('KeyA', 65);
        else press('KeyD', 68);
      }
      if (cheers) press('Space', 32);
    }
    throw new Error('the race does not end');
  }, skill);
}

test('races/race:r1s1#z5bks nothing runs before the player is ready', async ({ game }) => {
  await game.open();
  await game.toBooth();
  await game.press('Space');
  expect(raceOf(await game.advance(2000)).progress).toEqual([0, 0, 0, 0]);
  await game.press('Space');
  for (const progress of raceOf(await game.advance(1000)).progress) expect(progress).toBeGreaterThan(100);
});

for (const [code, own, helps, faster] of [
  ['races/race:r2s1#mrwe9', true, true, true],
  ['races/race:r2s2#e2w4c', true, false, false],
  ['races/race:r2s3#t9d9a', false, false, false],
  ['races/race:r2s4#egr8p', false, true, true],
] as const) {
  test(`${code} ${helps ? 'helping' : 'misleading'} ${own ? 'the own' : 'another'} reindeer makes it ${faster ? 'faster' : 'slower'}`, async ({ game }) => {
    await game.open();
    await game.toRace(2);
    const { race, question } = await untilAsked(game, own);
    await game.press((question.helps === 'left') === helps ? 'a' : 'd');
    const after = raceOf(await game.advance(0));
    expect(after.question).toBeNull();
    const change = after.spirit[question.racer] - race.spirit[question.racer];
    if (faster) expect(change).toBeGreaterThan(15);
    else expect(change).toBeLessThan(-15);
  });
}

test('races/race:r2s5#vd37k an own reindeer that gets no answer slows down', async ({ game }) => {
  await game.open();
  await game.toRace();
  const { race } = await untilAsked(game, true);
  const waited = raceOf(await game.advance(race.question === null ? 0 : race.question.left + 20));
  expect(waited.question).toBeNull();
  expect(waited.spirit[0]).toBeLessThan(-10);
});

test('races/race:r2s9#q989n the players of the other reindeer make them faster and slower, and never that of the player', async ({ game }) => {
  await game.open();
  await game.toRace();
  let before = raceOf(await game.advance(0)).spirit;
  const signs = new Set<string>();
  // Nobody shouts for the player in this test
  for (let i = 0; i < 300 && signs.size < 2; i++) {
    const state = await game.advance(100);
    const { spirit, onHomeStretch, own } = raceOf(state);
    if (onHomeStretch) break;
    expect(spirit[own] - before[own]).toBeLessThan(5);
    spirit.forEach((now, racer) => {
      const change = now - before[racer];
      if (racer === own || Math.abs(change) < 5) return;
      const sign = change > 0 ? '>>>' : '...';
      expect(hasText(state, sign)).toBe(true);
      signs.add(sign);
    });
    before = spirit;
  }
  expect([...signs].sort()).toEqual(['...', '>>>']);
});

test('races/race:r2s7#jbza2 the longer the answer takes, the less it does', async ({ game }) => {
  await game.open();
  await game.toRace();
  const { question } = await untilAsked(game, true);
  await game.advance(question.left - 300);
  const after = raceOf(await game.press(question.helps === 'left' ? 'a' : 'd'));
  expect(after.spirit[0]).toBeGreaterThan(0);
  expect(after.spirit[0]).toBeLessThan(15);
});

test('races/race:r2s8#zv73c nobody asks before the last answer has been heard', async ({ game }) => {
  await game.open();
  await game.toRace(2);
  const { question } = await untilAsked(game, true);
  // At once: the reindeer is still speaking, and Elfos after it
  await game.press(question.helps === 'left' ? 'a' : 'd');
  const { talking } = raceOf(await game.advance(50));
  expect(talking).toBeGreaterThan(1500);
  for (let heard = 0; heard + 100 < talking; heard += 100) expect(raceOf(await game.advance(100)).question).toBeNull();
});

test('races/race:r1s3#zr5y5 the reindeer pass each other by themselves', async ({ game }) => {
  await game.open();
  await game.toRace();
  const leaders = new Set<number>();
  for (let i = 0; i < 100; i++) {
    const { progress } = raceOf(await game.advance(200));
    leaders.add(progress.indexOf(Math.max(...progress)));
  }
  expect(leaders.size).toBeGreaterThan(1);
});

test('races/race:r2s6#jgb7n a click on an answer shouts it', async ({ game }) => {
  await game.open();
  await game.toRace();
  const { question } = await untilAsked(game, true);
  const answers = (await game.advance(0)).texts.filter((text) => text.y > 285 && text.y < 320 && text.text.length > 1);
  expect(answers).toHaveLength(2);
  const after = raceOf(await game.click(answers[question.helps === 'left' ? 0 : 1].text));
  expect(after.question).toBeNull();
});

/** Runs the race to the home stretch without a word. */
async function toHomeStretch(game: Game): Promise<RaceSnapshot> {
  await game.toRace();
  for (let i = 0; i < 400; i++) {
    const race = raceOf(await game.advance(100));
    if (race.onHomeStretch) return race;
  }
  throw new Error('the home stretch never came');
}

test('races/race:r3s1#wqn53 races/race:r3s2#sbm2b races/race:r3s4#rnh38 on the home stretch each press of Space fills the bar, holding it does not', async ({ game, page }) => {
  await game.open();
  const empty = await toHomeStretch(game);
  expect(empty).toMatchObject({ cheer: 0, question: null });
  const pressed = await game.press('Space');
  const once = raceOf(pressed).cheer;
  expect(once).toBeGreaterThan(0);
  expect(hasText(pressed, 'YES! YES!')).toBe(true);
  await page.keyboard.down('Space');
  for (let i = 0; i < 5; i++) await page.keyboard.down('Space');
  // One more press, not six
  expect(raceOf(await game.advance()).cheer).toBeLessThan(once * 2.5);
  await page.keyboard.up('Space');
});

test('races/race:r3s3#jesg2 races/race:r3s6#mn4fs the bar is the speed, and has to be kept up', async ({ game }) => {
  await game.open();
  await toHomeStretch(game);
  /** Runs a second, with a press in every so many steps of 100 ms, and says how far the reindeer has come. */
  const second = async (every: number): Promise<{ ran: number; cheer: number }> => {
    const before = raceOf(await game.advance(0));
    let after = before;
    for (let i = 1; i <= 10; i++) {
      // A press takes a frame of its own
      if (i % every === 0) await game.press('Space');
      after = raceOf(await game.advance(i % every === 0 ? 1000 / 12 : 100));
    }
    return { ran: after.progress[after.own] - before.progress[before.own], cheer: after.cheer };
  };
  await second(1);
  const fast = await second(1);
  expect(fast.cheer).toBeGreaterThan(0.85);
  await second(100);
  const slow = await second(100);
  expect(slow.cheer).toBeLessThan(0.3);
  expect(slow.cheer).toBeGreaterThan(0);
  expect(fast.ran - slow.ran).toBeGreaterThan(10);
});

test('races/race:r3s7#gzg6t the bar of the others fills slowly and stays full', async ({ game }) => {
  await game.open();
  let before = (await toHomeStretch(game)).fans;
  const second = raceOf(await game.advance(1000)).fans;
  expect(second).toBeGreaterThan(before);
  expect(second).toBeLessThan(0.4);
  before = second;
  while (before < 1) {
    const race = raceOf(await game.advance(200));
    if (race.phase !== 'running') return;
    // Another one may take the lead, and with it the bar that is shown
    expect(race.fans).toBeGreaterThan(before - 0.3);
    before = race.fans;
  }
  expect(raceOf(await game.advance(200)).fans).toBe(1);
});

test('races/race:r3s5#j96h8 before the home stretch Space does nothing', async ({ game }) => {
  await game.open();
  await game.toRace();
  expect(raceOf(await game.press('Space'))).toMatchObject({ phase: 'running', onHomeStretch: false, cheer: 0 });
});

test('races/race:r4s1#t2a3w races/race:r5s1#q3aws races/race:r5s3#kv56e tavern/story:r1s1#b5k5f a player who answers right and cheers wins, and the story goes on', async ({ game, page }) => {
  await game.open();
  await game.toRace(3);
  const end = await play(page, { answers: true, cheers: true });
  expect(end.race).toMatchObject({ phase: 'over', winner: 2 });
  expect(hasText(end, 'Number 3 wins!')).toBe(true);
  expect(hasText(end, 'Your bet is in the money!')).toBe(true);
  // The key that was mashed at the finish must not skip the result
  expect((await game.press('Space')).scenes).toEqual(['Race']);
  await game.advance(2100);
  expect((await game.press('Space')).story).toEqual({ story: 'won', frame: 1 });
});

test('races/race:r4s2#k64g8 tavern/story:r1s2#pbk9z a player who only watches loses, and the story goes on the other way', async ({ game, page }) => {
  await game.open();
  await game.toRace(3);
  const end = await play(page, { answers: false, cheers: false });
  expect(raceOf(end).winner).not.toBe(2);
  expect(hasText(end, 'There goes the pay...')).toBe(true);
  await game.advance(2100);
  expect((await game.press('Space')).story).toEqual({ story: 'lost', frame: 1 });
});

test('races/race:r5s2#jb9zn Escape leads to the menu', async ({ game }) => {
  await game.open();
  await game.toRace();
  const menu = await game.toMenu();
  expect(menu.scenes).toEqual(['Pit', 'Menu']);
  expect(menu.audible).not.toContain('crowd');
});

test('races/race:r1s2#kyxa7 the race has rock of its own, and a crowd', async ({ game }) => {
  await game.open();
  const { audible } = await game.toRace();
  expect(audible).toEqual(expect.arrayContaining(['race-music', 'crowd', 'gallop']));
  expect(audible).not.toContain('lobby-music');
});

test('sound:r8s4#d4bf3 a reindeer complains in its own voice', async ({ game }) => {
  await game.open();
  await game.unlockSound();
  await game.toRace(2);
  // The sound runs in real time and not by the clock of the test: what was said before may still be heard, so only what is new counts
  let before: string[] = [];
  for (let i = 0; i < 400; i++) {
    const state = await game.advance(100);
    const complaints = state.audible.filter((key) => key.startsWith('deer-'));
    const { question } = raceOf(state);
    if (question === null) {
      before = complaints;
      continue;
    }
    const said = complaints.filter((key) => !before.includes(key));
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(new RegExp(`^deer-(tired|why|lost)-${question.racer + 1}-en$`));
    return;
  }
  throw new Error('nobody asked');
});
