import { ACORNS, BONES, BRANCHES, SOLIDS, TABLE_TOP, TABLES, PUDDLES, CHEESES, Dish, Furniture, HIGH, LOW } from '../src/tea/layout';
import { type Controls, FoeKind, TeaEvent, TeaParty } from '../src/tea/TeaParty';
import type { BeachSnapshot } from '../src/scenes/BeachScene';
import type { TeaSnapshot } from '../src/scenes/PartyScene';
import type { GameSnapshot } from '../src/testing/testHook';
import { runParty } from './bots';
import { expect, type Game, hasText, test } from './game';

const STILL: Controls = { run: 0, up: false, down: false, hide: false, jump: false, use: false };
const middle = { realInRange: (min: number, max: number): number => (min + max) / 2 };

function teaOf(state: GameSnapshot): TeaSnapshot {
  if (state.tea === null) throw new Error(`this is not the tea party: ${state.scenes.join(', ')}`);
  return state.tea;
}

function beachOf(state: GameSnapshot): BeachSnapshot {
  if (state.beach === null) throw new Error(`this is not the beach: ${state.scenes.join(', ')}`);
  return state.beach;
}

/** A party with nobody and no dishes at it, and Elfos where he is wanted. */
function emptyParty(x: number): TeaParty {
  const party = new TeaParty(middle);
  party.foes = [];
  party.lying = [];
  party.x = x;
  return party;
}

/** Runs the rules, with a press only in the first step. */
function run(party: TeaParty, seconds: number, controls: Partial<Controls>): TeaEvent[] {
  const events: TeaEvent[] = [];
  for (let i = 0; i < seconds * 60; i++) events.push(...party.step(1 / 60, { ...STILL, ...controls, ...(i > 0 ? { jump: false, down: false, use: false } : {}) }));
  return events;
}

async function toTea(game: Game): Promise<TeaSnapshot> {
  return teaOf(await game.toActTwo('tea', 1500));
}

test('wonderland/beach:r1s1#szf58 the door is washed ashore', async ({ game }) => {
  expect(beachOf(await game.toActTwo('beach', 1500)).phase).toBe('coming');
  expect(beachOf(await game.advance(2500)).phase).toBe('walking');
});

test('wonderland/beach:r2s1#hgc4q the path leads into the wood', async ({ game, page }) => {
  await game.toActTwo('beach', 3000);
  await page.keyboard.down('d');
  const state = await game.advance(8000);
  await page.keyboard.up('d');
  expect(state.scenes).toEqual(['Wood']);
});

/** From the end of the beach into the wood. */
async function toWood(game: Game, dr47: boolean): Promise<GameSnapshot> {
  await game.toActTwo('beach', 3000, { dr47 });
  await game.page.keyboard.down('d');
  let state = await game.advance(5000);
  while (!state.scenes.includes('Wood')) state = await game.advance(100);
  await game.page.keyboard.up('d');
  return state;
}

/** All that is said until the tea party, in its order. */
async function listen(game: Game, first: GameSnapshot): Promise<string[]> {
  const said: string[] = [];
  for (let state = first; state.scenes.includes('Wood'); state = await game.advance(200)) {
    for (const words of ['find the way home', 'the master hears voices', 'coal for the presents', 'the only way']) {
      if (hasText(state, words) && !said.includes(words)) said.push(words);
    }
  }
  return said;
}

test('wonderland/wood:r1s1#c7ec5 Santa tells of the only way', async ({ game }) => {
  expect(await listen(game, await toWood(game, false))).toEqual(['find the way home', 'the only way']);
  expect((await game.advance()).scenes).toEqual(['Table']);
});

test('wonderland/wood:r2s1#sqe6j DR-47 talks into the story', async ({ game }) => {
  expect(await listen(game, await toWood(game, true))).toEqual(['find the way home', 'the master hears voices', 'coal for the presents']);
});

test('wonderland/wood:r3s1#ts33g wonderland/wood:r3s2#dvg66 the player can hurry it', async ({ game }) => {
  await toWood(game, false);
  expect(hasText(await game.press('Space'), 'the only way')).toBe(true);
  await game.press('Escape');
  expect((await game.advance(1000)).scenes).toEqual(['Table']);
});

/** Past the wood to the table. */
async function toTable(game: Game, dr47: boolean): Promise<GameSnapshot> {
  await toWood(game, dr47);
  await game.press('Escape');
  return game.advance(1000);
}

/** What happens at the table until the tea party, in its order. */
async function watch(game: Game, first: GameSnapshot): Promise<{ beats: string[]; sizes: number[]; remarked: boolean }> {
  const beats: string[] = [];
  const sizes: number[] = [];
  let remarked = false;
  let state = first;
  for (; state.table !== null; state = await game.advance(200)) {
    if (!beats.includes(state.table.beat)) beats.push(state.table.beat);
    sizes.push(state.table.size);
    remarked = remarked || hasText(state, 'shrunk by 70%');
  }
  expect(state.scenes).toEqual(['Tea']);
  return { beats, sizes, remarked };
}

test('wonderland/table:r1s1#kq2ja he drinks the juice and shrinks', async ({ game }) => {
  const { beats, sizes, remarked } = await watch(game, await toTable(game, false));
  expect(beats).toEqual(['sees', 'juice', 'climbs', 'drinks', 'shrinks', 'goes']);
  expect(sizes[sizes.length - 1] / sizes[0]).toBeCloseTo(0.3);
  expect(remarked).toBe(false);
});

test('wonderland/table:r2s1#z3nj2 DR-47 remarks on it', async ({ game }) => {
  const { beats, remarked } = await watch(game, await toTable(game, true));
  expect(beats).toEqual(['sees', 'juice', 'climbs', 'drinks', 'shrinks', 'says', 'goes']);
  expect(remarked).toBe(true);
});

test('wonderland/table:r3s1#c7vtn wonderland/table:r3s2#heb6t the player can hurry it', async ({ game }) => {
  await toTable(game, false);
  expect((await game.press('Space')).table).toMatchObject({ beat: 'juice' });
  for (let i = 0; i < 4; i++) await game.press('Space');
  const small = (await game.advance()).table;
  if (small === null) throw new Error('the table is gone');
  expect(small.beat).toBe('goes');
  expect(small.size).toBeCloseTo(1.2);
  await game.press('Escape');
  expect((await game.advance(1000)).scenes).toEqual(['Tea']);
});

test('wonderland/tea:r1s1#ss85f wonderland/tea:r1s2#m6vs7 he runs and jumps', async ({ game, page }) => {
  const start = await toTea(game);
  await page.keyboard.down('d');
  const right = teaOf(await game.advance(500));
  await page.keyboard.up('d');
  expect(right.x).toBeGreaterThan(start.x + 50);
  await page.keyboard.press('w');
  expect(teaOf(await game.advance(300)).y).toBeLessThan(start.y - 60);
  expect(teaOf(await game.advance(700)).y).toBe(start.y);
});

test('wonderland/tea:r1s3#q4npq a teapot stops him, until he jumps', () => {
  // The last one stands alone
  const pots = SOLIDS.filter(({ kind }) => kind === Furniture.Pot);
  const pot = pots[pots.length - 1];
  const party = emptyParty(pot.x - 60);
  run(party, 1.5, { run: 1 });
  expect(party.x).toBeLessThan(pot.x - pot.width / 2);
  run(party, 0.62, { run: 1, jump: true });
  run(party, 0.3, {});
  expect(party.y).toBe(TABLE_TOP - pot.height);
});

for (const dish of [Dish.Cup, Dish.Plate]) {
  test(`wonderland/tea:r1s4#yk6pd a ${dish} stops him, until he jumps or takes it`, () => {
    const thing = { id: 901, dish, x: 300, y: TABLE_TOP };
    const party = emptyParty(240);
    party.lying = [thing];
    run(party, 1, { run: 1 });
    expect(party.x).toBeGreaterThan(260);
    expect(party.x).toBeLessThan(thing.x - 14);
    run(party, 0.3, { run: 1, jump: true });
    run(party, 0.5, {});
    expect(party.y).toBeLessThan(TABLE_TOP);
    expect(party.y).toBeGreaterThan(TABLE_TOP - 30);
    run(party, 1, { run: 1 });
    expect(party.x).toBeGreaterThan(thing.x + 30);
    expect(party.y).toBe(TABLE_TOP);

    const takes = emptyParty(270);
    takes.lying = [thing];
    run(takes, 0.3, { run: 1 });
    run(takes, 1, { run: 1, use: true });
    expect(takes.carries).toEqual(thing);
    expect(takes.x).toBeGreaterThan(thing.x + 30);
  });
}

test('wonderland/tea:r2s1#dxdy8 he takes a cup and throws it, with the keys and with the mouse', async ({ game, page }) => {
  await toTea(game);
  await page.keyboard.down('d');
  let state = teaOf(await game.advance());
  while (state.x < 236) state = teaOf(await game.advance());
  await page.keyboard.up('d');
  // The camera has not moved yet
  const canvas = await page.locator('canvas').boundingBox();
  if (canvas === null) throw new Error('there is no canvas');
  const click = async (): Promise<TeaSnapshot> => {
    await page.mouse.click(canvas.x + (state.x / 640) * canvas.width, canvas.y + ((state.y - 20) / 360) * canvas.height);
    return teaOf(await game.advance());
  };
  expect((await click()).carries).toBe('cup');
  expect(await click()).toMatchObject({ carries: null, flying: 1 });

  await page.keyboard.down('d');
  while (state.x < 327) state = teaOf(await game.advance());
  await page.keyboard.up('d');
  expect(teaOf(await game.press('Space')).carries).toBe('plate');
  expect(teaOf(await game.press('Space'))).toMatchObject({ carries: null });
});

for (const kind of Object.values(FoeKind)) {
  test(`wonderland/tea:r2s2#c9qme a plate knocks out a ${kind}`, () => {
    const party = emptyParty(300);
    party.foes = [{ id: 900, kind, x: 420, y: TABLE_TOP, vx: 0, vy: 0, awake: false, wait: 9, diving: false }];
    party.carries = { id: 901, dish: Dish.Plate, x: 0, y: 0 };
    expect(run(party, 0.6, { use: true })).toContain(TeaEvent.Hit);
    expect(party.foes).toEqual([]);
    expect(party.flying).toEqual([]);
  });
}

test('wonderland/tea:r2s3#gz73e with W held the dish flies straight up', () => {
  const party = emptyParty(300);
  party.carries = { id: 901, dish: Dish.Cup, x: 0, y: 0 };
  run(party, 0.2, { use: true, up: true });
  expect(party.flying).toHaveLength(1);
  expect(party.flying[0].x).toBe(party.x);
  expect(party.flying[0].y).toBeLessThan(party.y - 100);
});

test('wonderland/tea:r3s1#tc7yv a squirrel hurts and throws him back', () => {
  const party = emptyParty(300);
  party.foes = [{ id: 900, kind: FoeKind.Squirrel, x: 350, y: TABLE_TOP, vx: 0, vy: 0, awake: false, wait: 9, diving: false }];
  const events = run(party, 0.8, { run: 1 });
  expect(events.filter((event) => event === TeaEvent.Hurt)).toHaveLength(1);
  expect(party.hp).toBe(3);
  expect(party.isSafe).toBe(true);
});

test('wonderland/tea:r3s2#y3tgv a bee comes in level and stings where he stands', () => {
  const party = emptyParty(400);
  let level = 0;
  let stung = false;
  for (let i = 0; i < 60 * 20 && !stung; i++) {
    stung = party.step(1 / 60, STILL).includes(TeaEvent.Hurt);
    if (party.foes.some((foe) => !foe.diving && foe.vy === 0)) level += 1;
  }
  expect(level).toBeGreaterThan(60);
  expect(stung).toBe(true);
});

test('wonderland/tea:r3s3#xzg7m the nut of a chipmunk hits him', () => {
  const party = emptyParty(300);
  party.foes = [{ id: 900, kind: FoeKind.Chipmunk, x: 550, y: TABLE_TOP, vx: 0, vy: 0, awake: false, wait: 0.5, diving: false }];
  const events = run(party, 2, {});
  expect(events).toContain(TeaEvent.Nut);
  expect(events).toContain(TeaEvent.Hurt);
});

test('wonderland/tea:r4s1#tmx8w hot tea scalds', () => {
  const party = emptyParty(PUDDLES[0].from - 30);
  expect(run(party, 0.4, { run: 1 })).toContain(TeaEvent.Scald);
  expect(party.hp).toBe(3);
});

test('wonderland/tea:r4s2#fcq6a cheese sticks', () => {
  const onCloth = emptyParty(300);
  const onCheese = emptyParty(CHEESES[0].from + 5);
  run(onCloth, 0.4, { run: 1 });
  run(onCheese, 0.4, { run: 1 });
  expect(onCheese.x - CHEESES[0].from - 5).toBeLessThan((onCloth.x - 300) * 0.6);
});

test('wonderland/tea:r4s3#d6jh4 the splinters prick, throw him up, and leave him alone for a second', () => {
  const [first, second] = TABLES;
  const party = emptyParty((first.to + second.from) / 2);
  const events = run(party, 0.5, {});
  expect(events.filter((event) => event === TeaEvent.Fall)).toHaveLength(1);
  expect(party.hp).toBe(3);
  // Long enough to have come down again
  run(party, 0.6, {});
  expect(party.hp).toBe(3);
  run(party, 0.8, {});
  expect(party.hp).toBe(2);
  expect(party.x).toBe((first.to + second.from) / 2);

  const goesOn = emptyParty(first.to - 5);
  run(goesOn, 1.6, { run: 1 });
  expect(goesOn.hp).toBe(3);
  expect(goesOn.x).toBeGreaterThan(second.from);
  expect(goesOn.y).toBe(TABLE_TOP);
});

test('wonderland/tea:r4s5#fm8zb the bones prick', () => {
  const party = emptyParty(BONES[0].from - 30);
  expect(run(party, 0.4, { run: 1 })).toContain(TeaEvent.Hurt);
  expect(party.hp).toBe(3);
});

test('wonderland/tea:r4s6#eyy94 a candle burns him who comes down on it', () => {
  const candle = SOLIDS.find(({ kind }) => kind === Furniture.Candle);
  if (candle === undefined) throw new Error('there is no candle');
  const over = emptyParty(candle.x - 45);
  run(over, 0.7, { run: 1, jump: true });
  expect(over.hp).toBe(4);
  expect(over.x).toBeGreaterThan(candle.x + candle.width);

  const onto = emptyParty(candle.x);
  onto.y = candle.y - 80;
  expect(run(onto, 0.5, {})).toContain(TeaEvent.Scald);
  expect(onto.hp).toBe(3);
});

test('wonderland/tea:r8s1#aj7z7 wonderland/tea:r8s2#t4zv4 an acorn gives him back a cell, if he has lost one', () => {
  expect(ACORNS.length).toBeGreaterThan(1);
  for (const { x, y } of ACORNS) {
    const party = emptyParty(x);
    party.y = HIGH;
    const all = party.acorns.length;
    // From the branch he only gets it with a jump
    party.hp = 2;
    run(party, 0.3, {});
    expect(party.y).toBe(HIGH);
    expect(party.hp).toBe(2);
    expect(run(party, 0.5, { jump: true })).toContain(TeaEvent.Heal);
    expect(party.hp).toBe(3);
    expect(party.acorns).toHaveLength(all - 1);

    const healthy = emptyParty(x);
    healthy.y = y;
    expect(run(healthy, 0.5, {})).not.toContain(TeaEvent.Heal);
    expect(healthy.hp).toBe(4);
    expect(healthy.acorns).toHaveLength(all);
  }
});

test('wonderland/tea:r7s1#mhp7w wonderland/tea:r7s2#nk9d5 under a cup nobody hurts him', async ({ game, page }) => {
  for (const kind of Object.values(FoeKind)) {
    const party = emptyParty(300);
    party.carries = { id: 901, dish: Dish.Cup, x: 0, y: 0 };
    party.foes = [{ id: 900, kind, x: 420, y: kind === FoeKind.Bee ? 96 : TABLE_TOP, vx: 0, vy: 0, awake: true, wait: 0, diving: false }];
    const events = run(party, 2.5, { hide: true });
    expect(party.hidden).toBe(true);
    expect(party.hp).toBe(4);
    expect(events.includes(TeaEvent.Clink)).toBe(kind !== FoeKind.Squirrel);
  }
  const withPlate = emptyParty(300);
  withPlate.carries = { id: 901, dish: Dish.Plate, x: 0, y: 0 };
  run(withPlate, 0.5, { hide: true });
  expect(withPlate.hidden).toBe(false);

  await toTea(game);
  await page.keyboard.down('d');
  let state = teaOf(await game.advance());
  while (state.x < 236) state = teaOf(await game.advance());
  await page.keyboard.up('d');
  expect(teaOf(await game.press('Space')).carries).toBe('cup');
  await page.keyboard.down('s');
  expect(teaOf(await game.advance(200)).hidden).toBe(true);
  await page.keyboard.up('s');
  expect(teaOf(await game.advance(200))).toMatchObject({ hidden: false, carries: 'cup' });
  const canvas = await page.locator('canvas').boundingBox();
  if (canvas === null) throw new Error('there is no canvas');
  await page.mouse.move(canvas.x + (state.x / 640) * canvas.width, canvas.y + ((TABLE_TOP + 45) / 360) * canvas.height);
  await page.mouse.down();
  expect(teaOf(await game.advance(200)).hidden).toBe(true);
  await page.mouse.up();
  expect(teaOf(await game.advance(200)).hidden).toBe(false);
});

test('wonderland/tea:r6s1#ck635 wonderland/tea:r6s2#dw83g up through the branches, and down again', async ({ game, page }) => {
  const branch = BRANCHES.find(({ y }) => y === HIGH);
  const lower = BRANCHES.find(({ y, brittle }) => y === LOW && !brittle);
  if (branch === undefined || lower === undefined) throw new Error('there are no branches');
  const party = emptyParty(lower.from + 20);
  run(party, 1, { jump: true });
  expect(party.y).toBe(LOW);
  party.x = branch.from + 15;
  run(party, 1, { jump: true });
  expect(party.y).toBe(HIGH);
  run(party, 1, { down: true });
  expect(party.y).toBe(LOW);

  // With the keys and with the mouse
  await toTea(game);
  await page.keyboard.down('d');
  let state = teaOf(await game.advance());
  while (state.x < 575) {
    const before = state.x;
    state = teaOf(await game.advance());
    // Something stands in his way, or the candle comes
    if (state.y === TABLE_TOP && (state.x === before || Math.abs(state.x - 430) < 8)) await page.keyboard.press('w');
  }
  await page.keyboard.up('d');
  await page.keyboard.press('w');
  expect(teaOf(await game.advance(1000)).y).toBe(LOW);
  await page.keyboard.press('s');
  expect(teaOf(await game.advance(1000)).y).toBe(TABLE_TOP);
  await page.keyboard.press('w');
  await game.advance(1000);
  const canvas = await page.locator('canvas').boundingBox();
  if (canvas === null) throw new Error('there is no canvas');
  await page.mouse.click(canvas.x + canvas.width / 2, canvas.y + ((LOW + 50) / 360) * canvas.height);
  expect(teaOf(await game.advance(1000)).y).toBe(TABLE_TOP);
});

test('wonderland/tea:r6s3#w4a66 a dry branch breaks off, and grows again', () => {
  const twig = BRANCHES.find(({ brittle }) => brittle);
  if (twig === undefined) throw new Error('there is no dry branch');
  const party = emptyParty((twig.from + twig.to) / 2);
  party.y = twig.y;
  const events = run(party, 0.8, {});
  expect(events).toContain(TeaEvent.Crack);
  expect(events).toContain(TeaEvent.Snap);
  expect(party.y).toBeGreaterThan(twig.y);
  const isThere = (): boolean => party.boughs.some(({ from, gone }) => from === twig.from && gone === 0);
  expect(isThere()).toBe(false);
  run(party, 3, {});
  expect(isThere()).toBe(true);
});

test('wonderland/tea:r6s4#xsfm7 no jump goes over the bones', () => {
  for (const { from, to } of BONES) {
    for (const before of [4, 10, 20, 40]) {
      const party = emptyParty(from - before);
      party.boughs = [];
      const events = run(party, (to - from + 80) / 150, { run: 1, jump: true });
      expect(events).toContain(TeaEvent.Hurt);
    }
  }
});

test('wonderland/tea:r4s4#c5jf8 without health the game is over', async ({ game, page }) => {
  await toTea(game);
  await page.keyboard.down('d');
  let state = await game.advance(500);
  for (let i = 0; i < 300 && state.tea !== null && state.tea.phase === 'playing'; i++) state = await game.advance(200);
  await page.keyboard.up('d');
  expect(teaOf(state)).toMatchObject({ phase: 'dying', hp: 0 });
  expect(hasText(await game.advance(7000), 'GAME OVER')).toBe(true);
  expect((await game.press('Space')).scenes).toEqual(['Tea']);
});

test('wonderland/tea:r5s1#vyb4a over all the tables to the one in the hat', async ({ game, page }) => {
  let state = await game.toActTwo('tea', 1500);
  let held: 'a' | 'd' | null = null;
  while (state.tea !== null && state.tea.phase === 'playing') {
    const { run, jump, use } = runParty(state.tea);
    const key = run === 0 ? null : run === 1 ? 'd' : 'a';
    if (key !== held) {
      if (held !== null) await page.keyboard.up(held);
      if (key !== null) await page.keyboard.down(key);
      held = key;
    }
    if (jump) await page.keyboard.press('w');
    if (use) await page.keyboard.press('Space');
    state = await game.advance(100);
  }
  if (held !== null) await page.keyboard.up(held);
  expect(teaOf(state).phase).toBe('arriving');
  expect(await page.evaluate(() => localStorage.getItem('elfos-in-wonderland/save'))).toContain('"checkpoint":"host"');
  expect((await game.advance(5000)).scenes).toEqual(['Host']);
});
