import { START_HP } from '../src/health';
import { expect, type Game, hasText, test } from './game';

const KEY = 'elfos-in-wonderland/save';

async function found(game: Game): Promise<unknown> {
  return game.page.evaluate((key) => (JSON.parse(String(localStorage.getItem(key))) as { found: unknown }).found, KEY);
}

/** The silhouette, and the picture for whoever has found it before. */
async function showsIcon(game: Game, stage: 'door' | 'river' | 'tea' | 'burrow', what: 'dr47' | 'shoe' | 'acorn' | 'marbles'): Promise<void> {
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

/** Opens the door with the code of the owner; ends when DR-47 is in the pocket. */
async function takeAlong(game: Game): Promise<Awaited<ReturnType<Game['advance']>>> {
  for (const digit of '0000') await game.press(digit);
  await game.press('Enter');
  await game.press('Enter');
  return game.advance(2000);
}

test('wonderland/collectables:r1s2#yv47f wonderland/collectables:r2s1#wade9 the icon fills once, and nothing is found twice', async ({ game }) => {
  await game.continueAt('door');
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

test('wonderland/health:r3s1#j8k4h wonderland/health:r3s2#y7jaj whatever is found gives him a cell, for good', async ({ game }) => {
  const { door } = await game.continueAt('door');
  expect(door).toMatchObject({ hp: START_HP });
  await takeAlong(game);
  const { river } = await game.continueAt('river', 2500, { found: ['dr47'] });
  expect(river).toMatchObject({ hp: START_HP + 1 });
  const { tea } = await game.continueAt('tea', 2500, { found: ['dr47', 'shoe', 'acorn'] });
  expect(tea).toMatchObject({ hp: START_HP + 3 });
});
