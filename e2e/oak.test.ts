import { Burrow, BurrowEvent, type Controls, Mood, NOSE, WATCH } from '../src/oak/Burrow';
import { Owl, OWL_HP, OwlMood } from '../src/oak/Owl';
import { ARENA, asideOf, DOORS, GATES, GRIN, LEAVES, LEDGES, RADIUS, ROUND, Side } from '../src/oak/shaft';
import type { BurrowSnapshot } from '../src/scenes/BurrowScene';
import type { GameSnapshot } from '../src/testing/testHook';
import { fight, follow, JUMPS, STEP, TO_THE_CAT, WAYS } from './burrowBot';
import { expect, hasText, test } from './game';

const STILL: Controls = { run: 0, jump: false, held: false, shoot: false, enter: false };
const SHOOT: Controls = { ...STILL, shoot: true };

function burrowOf(state: GameSnapshot): BurrowSnapshot {
  if (state.burrow === null) throw new Error(`this is not the oak: ${state.scenes.join(', ')}`);
  return state.burrow;
}

/** Elfos stands somewhere, and there are no squirrels. */
function standAt(side: Side, x: number, y: number, full = 5): Burrow {
  const burrow = new Burrow({ full, grows: true });
  burrow.squirrels = [];
  Object.assign(burrow, { side, x, y });
  return burrow;
}

function goOn(burrow: Burrow, seconds: number, controls = STILL): BurrowEvent[] {
  const events: BurrowEvent[] = [];
  for (let i = 0; i < Math.round(seconds / STEP); i++) events.push(...burrow.step(STEP, controls));
  return events;
}

/** The owl has her head inside, right where he is. */
function bitten(): { burrow: Burrow; owl: Owl } {
  const burrow = standAt(Side.Inside, GATES[1], ARENA);
  burrow.step(STEP, STILL);
  const { owl } = burrow;
  if (owl === null) throw new Error('there is no fight');
  // No nuts here
  burrow.thrower.wait = 99;
  while (owl.mood !== OwlMood.Bites) burrow.step(STEP, STILL);
  while (owl.inside < 0.5) burrow.step(STEP, STILL);
  return { burrow, owl };
}

test('wonderland/oak:r1s1#vq78x wonderland/oak:r1s2#enz2d the hand burns a squirrel, and the light is weaker until it is ready', async ({ game }) => {
  await game.continueAt('burrow');
  const { keyboard } = game.page;
  await keyboard.down('d');
  await game.advance(1200);
  await keyboard.up('d');
  await game.press('Space');
  const shot = burrowOf(await game.advance(17));
  expect(shot.squirrels.some(({ mood }) => mood === Mood.Burnt)).toBe(true);
  expect(shot.light).toBeLessThan(0.65);
  await game.press('Space');
  expect(burrowOf(await game.advance(17)).squirrels.filter(({ mood }) => mood === Mood.Burnt)).toHaveLength(1);
  expect(burrowOf(await game.advance(NOSE.seconds * 1000)).light).toBe(1);
});

test('wonderland/oak:r1s4#zew6q DR-47 tells of his killer mode, if he is there', async ({ game }) => {
  expect(hasText(await game.continueAt('burrow', 2500, { found: ['antlers', 'dr47'] }), 'Killer mode')).toBe(true);
  expect(hasText(await game.continueAt('burrow'), 'Killer mode')).toBe(false);
});

test('wonderland/oak:r2s1#y23wz a squirrel leaps at Elfos, and a burnt one is gone', () => {
  const burrow = new Burrow({ full: 5, grows: true });
  const [, home] = burrow.squirrels;
  burrow.squirrels = [home];
  Object.assign(burrow, { x: home.x - 60, y: home.y });
  expect(goOn(burrow, 4)).toEqual(expect.arrayContaining([BurrowEvent.Threat, BurrowEvent.Leap, BurrowEvent.Hurt]));
  expect(burrow.hp).toBeLessThan(5);
  burrow.step(STEP, SHOOT);
  expect(burrow.squirrels[0].mood).toBe(Mood.Burnt);
  goOn(burrow, 1.1);
  expect(burrow.squirrels).toEqual([]);
});

test('wonderland/oak:r3s1#f8j8z S and a click lead through the wall', async ({ game }) => {
  const burrow = standAt(Side.Inside, DOORS[0].x, DOORS[0].y);
  expect(burrow.step(STEP, { ...STILL, enter: true })).toContain(BurrowEvent.Through);
  expect(burrow).toMatchObject({ side: Side.Outside, x: DOORS[0].x, y: DOORS[0].y });
  burrow.step(STEP, { ...STILL, enter: true });
  expect(burrow.side).toBe(Side.Inside);
  // Where there is no hole nothing happens
  await game.continueAt('burrow');
  await game.press('s');
  expect(burrowOf(await game.advance()).side).toBe(Side.Inside);
});

for (const [name, way] of Object.entries(WAYS)) {
  test(`wonderland/oak:r3s2#ve5qb the way to the ${name} leads to the roots`, () => {
    const burrow = new Burrow({ full: 5, grows: false });
    const { events } = follow(burrow, way);
    expect(burrow.y).toBe(ARENA);
    expect(events).toContain(BurrowEvent.Battle);
    // Whoever does not dawdle is not seen by the owl
    expect(events).not.toContain(BurrowEvent.OwlStrikes);
  });
}

test('wonderland/oak:r3s3#kg6r2 whoever falls past the ledges outside is back at the last hollow', () => {
  const [{ x, y }] = DOORS;
  const burrow = standAt(Side.Inside, x, y);
  burrow.step(STEP, { ...STILL, enter: true });
  // There is nothing below this place
  Object.assign(burrow, { x: 1000, onGround: false, y: 900 });
  expect(goOn(burrow, 2)).toContain(BurrowEvent.Lost);
  expect(burrow).toMatchObject({ side: Side.Outside, x, y, hp: 4 });
});

test('wonderland/oak:r3s4#t93m8 a deep fall inside costs a cell', () => {
  const burrow = standAt(Side.Inside, 300, 360 - 300);
  burrow.onGround = false;
  burrow.step(STEP, STILL);
  Object.assign(burrow, { x: 227 });
  expect(goOn(burrow, 1.5)).toContain(BurrowEvent.Crash);
  expect(burrow.hp).toBe(4);
});

test('wonderland/oak:r4s1#tv4kz wonderland/oak:r4s2#sne9b outside the owl strikes, but not in the leaves', () => {
  const [{ x, y }] = DOORS;
  const seen = standAt(Side.Outside, x, y);
  expect(goOn(seen, WATCH.first - 0.1)).toContain(BurrowEvent.OwlComes);
  expect(seen.hp).toBe(5);
  goOn(seen, 0.2);
  expect(seen.hp).toBe(3);

  const hidden = standAt(Side.Outside, LEAVES[0].x, LEAVES[0].y);
  goOn(hidden, 20);
  expect(hidden).toMatchObject({ hp: 5, isHidden: true, exposed: 0 });
});

test('wonderland/oak:r3s5#qw32n from every ledge inside he can get back up', () => {
  const inside = LEDGES.filter(({ side }) => side === Side.Inside);
  // As far as he can jump, with a little to spare
  const leadsUp = (from: (typeof inside)[number], to: (typeof inside)[number]): boolean =>
    from.y >= to.y && from.y - to.y < JUMPS && Math.abs(asideOf(from.x, to.x)) - (from.width + to.width) / 2 < 70;
  for (const floor of inside.filter(({ width, y }) => width === ROUND && y < ARENA)) {
    const reached = new Set([floor]);
    for (const ledge of reached) for (const next of inside) if (leadsUp(ledge, next)) reached.add(next);
    const missed = inside.filter((ledge) => ledge.y < floor.y && ledge.y > floor.y - 400 && !reached.has(ledge));
    expect(missed).toEqual([]);
  }

  // And he does jump there
  const burrow = standAt(Side.Inside, 640, 800);
  follow(burrow, [{ side: Side.Inside, x: 700, y: 730 }, { side: Side.Inside, x: 790, y: 665 }, { side: Side.Inside, x: 700, y: 600 }, { side: Side.Inside, x: 590, y: 540 }], 20);
  expect(burrow.y).toBe(540);
});

test('wonderland/oak:r4s3#xakt7 the edges are red before a blow, and blue in the leaves', () => {
  const outside = standAt(Side.Outside, 800, 170);
  goOn(outside, WATCH.first - 0.1);
  expect(outside.danger).toBeGreaterThan(0.95);
  Object.assign(outside, LEAVES[0]);
  goOn(outside, 0.1);
  expect(outside).toMatchObject({ danger: 0, isHidden: true });
});

test('wonderland/oak:r5s1#rs253 wonderland/oak:r5s2#tq76x the third slap breaks the glass, and the eyes fall out', () => {
  const burrow = standAt(Side.Inside, GRIN.x - 30, GRIN.floor);
  const slapped: BurrowEvent[][] = [];
  for (let i = 0; i < 3; i++) {
    burrow.step(STEP, { ...STILL, jump: true, held: true });
    goOn(burrow, 0.2, { ...STILL, held: true });
    slapped.push(burrow.step(STEP, SHOOT));
    goOn(burrow, 1);
  }
  expect(slapped).toEqual([[BurrowEvent.Slap], [BurrowEvent.Slap], [BurrowEvent.Slap, BurrowEvent.Breaks]]);
  expect(burrow.reload).toBe(0);
  expect(burrow.grin.eyes).toMatchObject({ y: GRIN.floor });
  expect(goOn(burrow, 0.3, { ...STILL, run: 1 })).toContain(BurrowEvent.Found);
  expect(burrow).toMatchObject({ hp: 6, full: 6 });
});

test('wonderland/oak:r5s3#xw4rw one of the ways leads past the picture', () => {
  const burrow = new Burrow({ full: 5, grows: true });
  follow(burrow, TO_THE_CAT);
  expect(burrow.y).toBe(GRIN.floor);
});

test('wonderland/oak:r6s1#f2ya9 the fight begins at the roots, and after a game over again', async ({ game }) => {
  const begun = burrowOf(await game.continueAt('arena', 3000));
  expect(begun).toMatchObject({ y: ARENA, side: Side.Inside, hp: 2 });
  expect(begun.owl).toMatchObject({ hp: OWL_HP });
  expect(await game.page.evaluate(() => localStorage.getItem('elfos-in-wonderland/save'))).toContain('"checkpoint":"arena"');
});

test('wonderland/oak:r6s2#hqd72 the owl bites whoever is near her head, and nobody else', () => {
  const near = bitten().burrow;
  expect(goOn(near, 0.3)).toContain(BurrowEvent.Hurt);

  const away = bitten().burrow;
  away.x += 150;
  expect(goOn(away, 1)).not.toContain(BurrowEvent.Hurt);
});

test('wonderland/oak:r6s3#fvhx8 the laser takes the owl', () => {
  const { burrow, owl } = bitten();
  expect(burrow.step(STEP, SHOOT)).toContain(BurrowEvent.OwlHurt);
  expect(owl.hp).toBe(OWL_HP - 1);
});

test('wonderland/oak:r6s5#h5t4z the owl comes only to where he stays', () => {
  const away = standAt(Side.Inside, 460, ARENA, 99);
  expect(goOn(away, 12)).not.toContain(BurrowEvent.Glares);

  const near = standAt(Side.Inside, GATES[2], ARENA, 99);
  expect(goOn(near, 3)).toContain(BurrowEvent.Glares);
  expect(near.owl).toMatchObject({ gate: 2 });
});

test('wonderland/oak:r6s6#y89dj a nut hits whoever stands still', () => {
  const still = standAt(Side.Inside, 460, ARENA);
  expect(goOn(still, 3)).toContain(BurrowEvent.Hurt);

  const gone = standAt(Side.Inside, 460, ARENA);
  while (gone.nuts.length === 0) gone.step(STEP, STILL);
  const events = goOn(gone, 1, { ...STILL, run: 1 });
  expect(events).toContain(BurrowEvent.NutBreaks);
  expect(events).not.toContain(BurrowEvent.Hurt);
});

test('wonderland/oak:r6s4#fnd8x the fifth hit wins', async ({ game }) => {
  const owl = new Owl();
  for (let i = 0; i < OWL_HP; i++) {
    while (!owl.isOpen) owl.step(STEP, GATES[0]);
    owl.hit();
  }
  expect(owl.mood).toBe(OwlMood.Beaten);

  // The whole fight: he lures her, runs, and shoots when her head is inside
  test.slow();
  const { keyboard } = game.page;
  let state = await game.continueAt('arena', 2500, { found: ['antlers', 'dr47', 'shoe', 'acorn', 'marbles'] });
  let run = 0;
  for (let i = 0; i < 1500 && burrowOf(state).phase === 'playing'; i++) {
    const wanted = fight(burrowOf(state));
    if (wanted.run !== run) {
      if (run !== 0) await keyboard.up(run < 0 ? 'a' : 'd');
      if (wanted.run !== 0) await keyboard.down(wanted.run < 0 ? 'a' : 'd');
      run = wanted.run;
    }
    if (wanted.shoot) await keyboard.press('Space');
    state = await game.advance(50);
  }
  expect(burrowOf(state)).toMatchObject({ phase: 'won', owl: { hp: 0 } });
  expect(await game.page.evaluate(() => localStorage.getItem('elfos-in-wonderland/save'))).toContain('"checkpoint":"after-oak"');
  expect((await game.advance(6000)).scenes).toEqual(['Roses']);
});

test('wonderland/hollow:r1s1#na23x wonderland/hollow:r1s2#yq2gr the story leads into the oak, and DR-47 worries', async ({ game }) => {
  await game.continueAt('hollow', 2500, { found: ['antlers', 'dr47'] });
  let isAsked = false;
  let quiet = 0;
  let state = await game.advance();
  for (let i = 0; i < 120 && state.scenes.join() === 'Hollow'; i++) {
    isAsked ||= hasText(state, 'Master?');
    // Santa needs some seconds for his line first
    if (state.story !== null && state.story.frame === 3 && !isAsked) quiet += 1;
    state = await game.advance(500);
  }
  expect(isAsked).toBe(true);
  expect(quiet).toBeGreaterThan(6);
  expect(state.scenes).toEqual(['Burrow']);
});

test('wonderland/hollow:r1s3#mvjg5 Escape skips the story', async ({ game }) => {
  await game.continueAt('hollow');
  await game.press('Escape');
  expect((await game.advance(1500)).scenes).toEqual(['Burrow']);
});

test('wonderland/oak:r1s3#rw6en a click on a squirrel shoots', async ({ game }) => {
  await game.continueAt('burrow');
  const { keyboard, mouse } = game.page;
  await keyboard.down('d');
  await game.advance(1200);
  await keyboard.up('d');
  const { x, y, squirrels } = burrowOf(await game.advance(600));
  const target = squirrels.find((one) => Math.abs(asideOf(x, one.x)) < 200 && one.mood !== Mood.Burnt);
  if (target === undefined) throw new Error('there is no squirrel near him');
  // The trunk is round: from the middle it is as far as the sine of the angle
  const canvas = await game.page.locator('canvas').boundingBox();
  if (canvas === null) throw new Error('there is no canvas');
  const scale = canvas.width / 640;
  const at = { x: 320 + RADIUS * Math.sin(asideOf(x, target.x) / RADIUS), y: 205 + target.y - y - 12 };
  await mouse.click(canvas.x + at.x * scale, canvas.y + at.y * scale);
  expect(burrowOf(await game.advance(34)).reload).toBeGreaterThan(2);
});
