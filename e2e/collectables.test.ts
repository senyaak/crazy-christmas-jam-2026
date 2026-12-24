import { Outcome, Sorting } from '../src/cellar/Sorting';
import { START_HP } from '../src/health';
import type { CellarSnapshot } from '../src/scenes/CellarScene';
import type { RaceSnapshot } from '../src/scenes/RaceScene';
import type { GameSnapshot } from '../src/testing/testHook';
import { expect, type Game, hasText, test } from './game';

function raceOf({ race, scenes }: GameSnapshot): RaceSnapshot {
  if (race === null) throw new Error(`this is not the race: ${scenes.join(', ')}`);
  return race;
}

function cellarOf({ cellar, scenes }: GameSnapshot): CellarSnapshot {
  if (cellar === null) throw new Error(`this is not the cellar: ${scenes.join(', ')}`);
  return cellar;
}

const KEY = 'elfos-in-wonderland/save';

async function found(game: Game): Promise<unknown> {
  return game.page.evaluate((key) => (JSON.parse(String(localStorage.getItem(key))) as { found: unknown }).found, KEY);
}

/** The silhouette, and the picture for whoever has found it before. */
async function showsIcon(game: Game, stage: 'door' | 'river' | 'tea' | 'burrow' | 'cards', what: 'dr47' | 'shoe' | 'acorn' | 'marbles' | 'crown'): Promise<void> {
  expect((await game.continueAt(stage)).collectable).toBe('missing');
  expect((await game.continueAt(stage, 2500, { found: [what] })).collectable).toBe('found');
}

test('wonderland/collectables:r1s1#gdf3f the door shows whether DR-47 is found', async ({ game }) => {
  await showsIcon(game, 'door', 'dr47');
});

test('wonderland/collectables:r1s1#gdf3f the river shows whether the shoe is found', async ({ game }) => {
  await showsIcon(game, 'river', 'shoe');
});

test('wonderland/collectables:r1s1#gdf3f the tea party shows whether the acorn is found, and the fight has no icon', async ({ game }) => {
  await showsIcon(game, 'tea', 'acorn');
  expect((await game.continueAt('host')).collectable).toBe(null);
});

test('wonderland/collectables:r1s1#gdf3f the oak shows whether the eyes of the cat are found', async ({ game }) => {
  await showsIcon(game, 'burrow', 'marbles');
});

test('wonderland/collectables:r1s1#gdf3f the cards show whether the crown is found', async ({ game }) => {
  await showsIcon(game, 'cards', 'crown');
});

test('wonderland/collectables:r3s1#gta2w the winner of the race gets the golden antlers, the loser does not', async ({ game }) => {
  await game.open();
  await game.toRace();
  let state = await game.advance(100);
  expect(state.collectable).toBe('missing');
  for (let i = 0; i < 900 && raceOf(state).winner === null; i++) {
    const { question, own } = raceOf(state);
    if (question !== null) await game.press((question.helps === 'left') === (question.racer === own) ? 'a' : 'd');
    else if (raceOf(state).onHomeStretch) await game.press('Space');
    state = await game.advance(100);
  }
  const { winner, own } = raceOf(state);
  state = await game.advance(900);
  expect(state.collectable).toBe(winner === own ? 'found' : 'missing');
  expect(await found(game)).toEqual(winner === own ? ['antlers'] : []);
});

test('wonderland/collectables:r3s2#hfh6z S keeps the golden pea, and nothing else', async ({ game }) => {
  await game.toCellar();
  let state = await game.press('Space');
  expect(state.collectable).toBe('missing');
  const before = cellarOf(state);
  expect(cellarOf(await game.press('s'))).toMatchObject({ pea: before.pea, sorted: 0 });
  for (let i = 0; i < 12 && !cellarOf(state).isGolden; i++) state = await game.press(cellarOf(state).pea === 'good' ? 'a' : 'd');
  expect(cellarOf(state).isGolden).toBe(true);
  const { sorted } = cellarOf(state);
  state = await game.press('s');
  expect(cellarOf(state)).toMatchObject({ sorted, isGolden: false });
  expect(hasText(state, 'Collectable found')).toBe(true);
  expect(await found(game)).toEqual(['golden-pea']);
});

test('wonderland/collectables:r3s2#hfh6z a click on the golden pea keeps it', async ({ game }) => {
  await game.toCellar();
  let state = await game.press('Space');
  for (let i = 0; i < 12 && !cellarOf(state).isGolden; i++) state = await game.press(cellarOf(state).pea === 'good' ? 'a' : 'd');
  await game.clickAt(320, 316);
  expect(await found(game)).toEqual(['golden-pea']);
});

test('wonderland/collectables:r3s3#bj6pz a golden pea that is missed comes again, and counts as a good one', () => {
  const sorting = new Sorting({ between: (min) => min }, true);
  let golden = 0;
  while (!sorting.done) {
    if (sorting.peas[0].isGolden) golden += 1;
    expect(sorting.sort(sorting.peas[0].bowl)).toBe(Outcome.Right);
  }
  expect(golden).toBeGreaterThan(1);
  const kept = new Sorting({ between: (min) => min }, false);
  while (!kept.done) {
    expect(kept.peas[0].isGolden).toBe(false);
    kept.sort(kept.peas[0].bowl);
  }
});

/** Opens the door with the code of the owner; ends when DR-47 is in the pocket. */
async function takeAlong(game: Game): Promise<Awaited<ReturnType<Game['advance']>>> {
  for (const digit of '0000') await game.press(digit);
  await game.press('Enter');
  await game.press('Enter');
  return game.advance(2000);
}

test('wonderland/collectables:r1s2#yv47f wonderland/collectables:r2s1#wade9 the icon fills once, and nothing is found twice', async ({ game }) => {
  await game.continueAt('door', 2500, {});
  const first = await takeAlong(game);
  expect(first.collectable).toBe('found');
  expect(hasText(first, 'Collectable found')).toBe(true);
  expect(await found(game)).toEqual(['dr47']);

  await game.continueAt('door', 2500, { found: ['dr47'] });
  const again = await takeAlong(game);
  expect(again.door).toMatchObject({ joined: true });
  expect(hasText(again, 'Collectable found')).toBe(false);
  expect(await found(game)).toEqual(['dr47']);
});

test('wonderland/collectables:r2s2#n5erd a stage played again keeps what was found, a new game does not', async ({ game }) => {
  await game.continueAt('door', 2500, { found: ['dr47', 'shoe'] });
  await game.toMenu();
  await game.click('Stages');
  await game.click('3. The river');
  expect(await found(game)).toEqual(['dr47', 'shoe']);
  await game.reload();
  await game.click('New game');
  expect(await found(game)).toEqual([]);
});

test('wonderland/health:r3s1#j8k4h whoever has found nothing begins with one cell', async ({ game }) => {
  const { door } = await game.continueAt('door', 2500, {});
  expect(door).toMatchObject({ hp: START_HP });
});

test('wonderland/health:r3s2#y7jaj whatever is found gives him a cell, for good', async ({ game }) => {
  const { river } = await game.continueAt('river', 2500, { found: ['dr47'] });
  expect(river).toMatchObject({ hp: START_HP + 1 });
  const { tea } = await game.continueAt('tea', 2500, { found: ['dr47', 'shoe', 'acorn'] });
  expect(tea).toMatchObject({ hp: START_HP + 3 });
});
