import type { GameSnapshot } from '../src/testing/testHook';
import { expect, items, test } from './game';

const KEY = 'elfos-in-wonderland/session';

/** In each stage: what is to be the same before and after. */
const STAGES = {
  landing: ({ landing }: GameSnapshot) => landing,
  beach: ({ beach }: GameSnapshot) => beach,
  door: ({ door }: GameSnapshot) => door,
  river: ({ river }: GameSnapshot) => river !== null && { phase: river.phase, at: river.at, x: river.x, hp: river.hp, shoe: river.shoe },
  tea: ({ tea }: GameSnapshot) => tea !== null && { phase: tea.phase, x: tea.x, y: tea.y, hp: tea.hp, carries: tea.carries, lying: tea.lying, foes: tea.foes.length },
  host: ({ tea }: GameSnapshot) => tea !== null && { phase: tea.phase, x: tea.x, hp: tea.hp, host: tea.host !== null && { hp: tea.host.hp, head: tea.host.head } },
  caterpillar: ({ caterpillar }: GameSnapshot) => caterpillar,
  clouds: ({ clouds }: GameSnapshot) => clouds !== null && { phase: clouds.phase, time: clouds.time, x: clouds.x, y: clouds.y, hp: clouds.hp },
  oak: ({ clouds }: GameSnapshot) => clouds !== null && { phase: clouds.phase, time: clouds.time, x: clouds.x, y: clouds.y, hp: clouds.hp },
  burrow: ({ burrow }: GameSnapshot) => burrow !== null && { phase: burrow.phase, side: burrow.side, x: burrow.x, y: burrow.y, hp: burrow.hp, squirrels: burrow.squirrels },
  arena: ({ burrow }: GameSnapshot) => burrow !== null && { phase: burrow.phase, x: burrow.x, y: burrow.y, hp: burrow.hp, owl: burrow.owl !== null && burrow.owl.hp },
  cards: ({ cards }: GameSnapshot) => cards !== null && { his: cards.his, hers: cards.hers, deck: cards.deck, top: cards.top },
} as const;
/** The same but for the steps of the game until it is looked at. */
function expectNear(now: unknown, before: unknown): void {
  const [one, other] = [now, before].map((value) => JSON.stringify(value, (_key, part: unknown) => (typeof part === 'number' ? 0 : part)));
  expect(one).toBe(other);
  const numbers = (value: unknown): number[] => [...JSON.stringify(value).matchAll(/(?<=[:[,])-?[\d.]+(?:e-?\d+)?/g)].map(([number]) => Number(number));
  const old = numbers(before);
  numbers(now).forEach((number, i) => expect(Math.abs(number - old[i])).toBeLessThan(12));
}

const COMES_MS = { landing: 6000, beach: 5000, door: 2500, river: 9000, tea: 2500, host: 9000, caterpillar: 5000, clouds: 2500, oak: 2500, burrow: 2500, arena: 3500, cards: 1500 } as const;

for (const stage of ['landing', 'beach', 'door', 'river', 'tea', 'host', 'caterpillar', 'clouds', 'oak', 'burrow', 'arena', 'cards'] as const) {
  test(`save/session:r2s1#hbm77 F5 breaks nothing: ${stage}`, async ({ game, page }) => {
    await game.continueAt(stage, COMES_MS[stage], { found: ['dr47', 'shoe', 'marbles'] });
    await page.keyboard.down('KeyD');
    await game.advance(500);
    await page.keyboard.up('KeyD');
    const before = await game.press('Escape');
    expect(before.scenes).toEqual(['Pause']);
    await game.press('Escape');
    const left = STAGES[stage](await game.advance());
    expect((await game.refresh()).scenes).toEqual(['Pause']);
    const back = await game.press('Escape');
    expect(back.scenes).not.toContain('Pause');
    expectNear(STAGES[stage](back), left);
  });
}

test('save/session:r1s1#hc56x the game keeps itself every five seconds', async ({ game, page }) => {
  await game.continueAt('landing', 6000);
  const kept = (): Promise<string | null> => page.evaluate((key) => localStorage.getItem(key), KEY);
  await page.keyboard.down('KeyD');
  await game.advance(5000);
  const first = await kept();
  expect(first).toContain('"scene":"Landing"');
  await page.keyboard.up('KeyD');
  await page.keyboard.down('KeyA');
  await game.advance(5100);
  await page.keyboard.up('KeyA');
  expect(await kept()).not.toBe(first);
});

test('save/session:r2s2#vy663 a story goes on with the same picture', async ({ game }) => {
  await game.open();
  await game.click('New game');
  await game.advance(2500);
  const { story } = await game.press('Space');
  expect(story).toEqual({ story: 'intro', frame: 2 });
  await game.refresh();
  expect((await game.press('Escape')).story).toEqual(story);
});

test('save/session:r2s3#y55ng save/session:r3s1#e34k8 the menu stays the menu, and "Continue" goes on where he was', async ({ game }) => {
  await game.continueAt('landing', 6000);
  await game.page.keyboard.down('KeyD');
  const { landing } = await game.advance(700);
  await game.page.keyboard.up('KeyD');
  await game.toMenu();
  await game.reload();
  expect(items(await game.advance())).toContain('Continue');
  await game.click('Continue');
  const back = (await game.advance(2500)).landing;
  expect(back).toMatchObject({ phase: 'walking', y: landing === null ? null : landing.y });
  expect(Math.abs((back === null ? 0 : back.x) - (landing === null ? 0 : landing.x))).toBeLessThan(8);
});

test('save/session:r3s2#rqf7w a stage from the list begins at its beginning', async ({ game, page }) => {
  await game.continueAt('river', 9000);
  await game.toMenu();
  await game.click('Stages');
  await game.click('3. The river');
  let { landing } = await game.advance();
  for (let i = 0; i < 40 && landing === null; i++) ({ landing } = await game.advance(100));
  expect(landing).toMatchObject({ phase: 'falling' });
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toContain('"state":null');
});

test('save/session:r2s1#hbm77 F5 breaks nothing: the race and the peas', async ({ game }) => {
  await game.open();
  await game.toRace();
  await game.press('Space');
  const { race } = await game.advance(6000);
  await game.refresh();
  const raced = (await game.press('Escape')).race;
  if (race === null || raced === null) throw new Error('there is no race');
  expect(raced.phase).toBe('running');
  expectNear(raced.progress, race.progress);
  await game.toCellar();
  await game.press('Space');
  const { cellar } = await game.press('KeyA');
  await game.refresh();
  expectNear((await game.press('Escape')).cellar, cellar);
});
