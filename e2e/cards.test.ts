import { SceneKey } from '../src/scenes/keys';
import { type Card, CardGame, CardsEvent, DEALT, otherOf, Rank, Side, Suit } from '../src/cards/CardGame';
import type { CardsSnapshot } from '../src/scenes/CardsScene';
import type { GameSnapshot } from '../src/testing/testHook';
import { expect, type Game, hasText, test } from './game';

const SKIPS = 200;

/** Nothing is mixed: the cards lie in the order of suits and ranks. */
function dealt(): CardGame {
  return new CardGame({ shuffle: <T>(cards: T[]): T[] => cards });
}

const card = (suit: Suit, rank: Rank): Card => ({ suit, rank });

/** It is the turn of Elfos, and these are the cards. */
function given(his: Card[], hers: Card[], top: Card): CardGame {
  const play = dealt();
  play.hands[Side.Elfos] = his;
  play.hands[Side.Queen] = hers;
  play.pile = [top];
  play.turn = Side.Elfos;
  return play;
}

function cardsOf(state: GameSnapshot): CardsSnapshot {
  if (state.cards === null) throw new Error(`this is not the game with the Queen: ${state.scenes.join(', ')}`);
  return state.cards;
}

async function hisTurn(game: Game): Promise<CardsSnapshot> {
  let state = cardsOf(await game.advance(17));
  while (state.turn !== Side.Elfos && state.winner === null) state = cardsOf(await game.advance(SKIPS));
  return state;
}

const goes = ({ top, wanted }: CardsSnapshot, { suit, rank }: Card): boolean => rank === Rank.Queen || suit === (wanted ?? top.suit) || rank === top.rank;

/** Lays the chosen card; for a queen the first suit that is offered. */
async function lays(game: Game): Promise<void> {
  await game.press('Space');
  if (cardsOf(await game.advance(0)).isNaming) await game.press('Space');
}

async function chooses(game: Game, index: number): Promise<void> {
  while (cardsOf(await game.advance(0)).chosen !== index) await game.press('d');
}

const KING = card(Suit.Hearts, Rank.King);
const NINE = card(Suit.Hearts, Rank.Nine);
const OTHER = card(Suit.Clubs, Rank.Ten);
const HERS = [card(Suit.Spades, Rank.Jack), card(Suit.Spades, Rank.Nine), card(Suit.Spades, Rank.King)];

test('wonderland/cards:r1s1#j6pkp wonderland/cards:r1s2#c4d5p she lays a nine on the nine', () => {
  const play = dealt();
  expect(play.top.rank).toBe(Rank.Nine);
  expect(play.hands[Side.Elfos]).toHaveLength(DEALT);
  expect(play.hands[Side.Queen]).toHaveLength(DEALT);
  for (const his of play.hands[Side.Elfos]) expect(play.lay(Side.Elfos, his)).toEqual([]);
  expect(play.take(Side.Elfos)).toEqual([]);
  const nine = play.choice();
  if (nine === null) throw new Error('she has nothing to lay');
  expect(nine.rank).toBe(Rank.Nine);
  play.lay(Side.Queen, nine);
  expect(play.turn).toBe(Side.Elfos);
  expect(play.hands[Side.Elfos]).toHaveLength(DEALT);
});

test('wonderland/cards:r2s1#v4jaw wonderland/cards:r2s2#a3a93 a card goes on its suit or its rank', () => {
  const play = given([NINE, card(Suit.Clubs, Rank.King), OTHER], [...HERS], KING);
  expect(play.lay(Side.Elfos, play.hands[Side.Elfos][2])).toEqual([]);
  expect(play).toMatchObject({ turn: Side.Elfos, top: KING });
  expect(play.lay(Side.Elfos, NINE)).toEqual([{ event: CardsEvent.Laid, side: Side.Elfos }]);
  expect(play).toMatchObject({ turn: Side.Queen, top: NINE });
  play.turn = Side.Elfos;
  play.pile.push(KING);
  expect(play.lay(Side.Elfos, play.hands[Side.Elfos][0])).not.toEqual([]);
});

test('wonderland/cards:r2s3#tm8wt wonderland/cards:r2s4#m66mj whoever takes a card may lay one if he can', () => {
  const can = given([NINE], [...HERS], KING);
  expect(can.take(Side.Elfos)).toEqual([{ event: CardsEvent.Took, side: Side.Elfos }]);
  expect(can).toMatchObject({ turn: Side.Elfos, hasTaken: true });
  expect(can.take(Side.Elfos)).toEqual([{ event: CardsEvent.Passed, side: Side.Elfos }]);
  expect(can.hands[Side.Elfos]).toHaveLength(2);
  expect(can).toMatchObject({ turn: Side.Queen, hasTaken: false });

  const cannot = given([OTHER], [...HERS], KING);
  cannot.deck = [card(Suit.Clubs, Rank.Jack)];
  cannot.take(Side.Elfos);
  expect(cannot.turn).toBe(Side.Queen);
});

test('wonderland/cards:r2s5#fxh6y the pile lines up again when the ranks are empty', () => {
  const play = given([OTHER], [...HERS], KING);
  play.deck = [];
  play.pile = [NINE, card(Suit.Hearts, Rank.Jack), KING];
  expect(play.take(Side.Elfos).map(({ event }) => event)).toContain(CardsEvent.Shuffled);
  expect(play.pile).toEqual([KING]);
  expect(play.deck).toHaveLength(1);

  // At once, so that there is always a card to click
  const last = given([OTHER], [...HERS], KING);
  last.deck = [card(Suit.Clubs, Rank.Jack)];
  last.pile = [NINE, card(Suit.Hearts, Rank.Jack), KING];
  last.take(Side.Elfos);
  expect(last.deck).toHaveLength(2);
});

test('wonderland/cards:r3s1#rtqz7 wonderland/cards:r3s2#yqk5c wonderland/cards:r3s3#jp7vb six, seven, eight and ace do something', () => {
  for (const [rank, gets] of [[Rank.Six, 1], [Rank.Seven, 2]] as const) {
    const play = given([card(Suit.Hearts, rank), OTHER], [...HERS], KING);
    play.lay(Side.Elfos, play.hands[Side.Elfos][0]);
    expect(play.hands[Side.Queen]).toHaveLength(HERS.length + gets);
    expect(play.turn).toBe(Side.Queen);
  }
  const eight = given([card(Suit.Hearts, Rank.Eight), OTHER], [...HERS], KING);
  eight.lay(Side.Elfos, eight.hands[Side.Elfos][0]);
  expect(eight.hands).toEqual({ [Side.Elfos]: HERS, [Side.Queen]: [OTHER] });
  const ace = given([card(Suit.Hearts, Rank.Ace), OTHER], [...HERS], KING);
  ace.lay(Side.Elfos, ace.hands[Side.Elfos][0]);
  expect(ace.turn).toBe(Side.Elfos);
});

test('wonderland/cards:r3s4#n5ck4 a queen asks for a suit', () => {
  const queen = card(Suit.Hearts, Rank.Queen);
  const play = given([queen, OTHER], [card(Suit.Hearts, Rank.Ten), card(Suit.Diamonds, Rank.Ten), card(Suit.Clubs, Rank.Queen)], KING);
  play.lay(Side.Elfos, queen, Suit.Diamonds);
  expect(play).toMatchObject({ wanted: Suit.Diamonds, turn: Side.Queen });
  expect(play.hands[Side.Queen].map((one) => play.goes(one))).toEqual([false, true, true]);
  play.lay(Side.Queen, play.hands[Side.Queen][1]);
  expect(play.wanted).toBeNull();
});

test('wonderland/cards:r2s6#sy5em a queen goes on every card', () => {
  const queen = card(Suit.Hearts, Rank.Queen);
  const play = given([queen, OTHER], [...HERS], card(Suit.Clubs, Rank.Seven));
  play.lay(Side.Elfos, queen, Suit.Diamonds);
  expect(play).toMatchObject({ top: queen, wanted: Suit.Diamonds, turn: Side.Queen });
});

test('wonderland/cards:r2s7#e96hc the Queen does not save her eights', () => {
  const eight = card(Suit.Hearts, Rank.Eight);
  const play = given([OTHER, card(Suit.Clubs, Rank.Jack), card(Suit.Clubs, Rank.Nine)], [eight, card(Suit.Spades, Rank.Jack)], KING);
  play.turn = Side.Queen;
  expect(play.choice()).toEqual(eight);
  // Something else that goes is better
  const ten = card(Suit.Hearts, Rank.Ten);
  play.hands[Side.Queen].push(ten);
  expect(play.choice()).toEqual(ten);
});

test('wonderland/cards:r6s1#fcc4w the last card wins, even an eight, and every game comes to an end', () => {
  const last = given([card(Suit.Hearts, Rank.Eight)], [...HERS], KING);
  last.lay(Side.Elfos, last.hands[Side.Elfos][0]);
  expect(last.winner).toBe(Side.Elfos);

  const wins = { [Side.Elfos]: 0, [Side.Queen]: 0 };
  for (let seed = 1; seed <= 300; seed++) {
    let state = seed;
    const next = (): number => (state = (state * 48271) % 2147483647) / 2147483647;
    const play = new CardGame({ shuffle: <T>(cards: T[]): T[] => cards.map((one) => ({ one, at: next() })).sort((a, b) => a.at - b.at).map(({ one }) => one) });
    for (let turn = 0; turn < 2000 && play.winner === null; turn++) {
      const side = play.turn;
      // Elfos simply lays the first card that goes
      const goesOn = side === Side.Queen ? play.choice() : play.hands[side].find((one) => play.goes(one)) ?? null;
      if (goesOn === null) play.take(side);
      else play.lay(side, goesOn);
      expect(play.deck.length + play.pile.length + play.hands[side].length + play.hands[otherOf(side)].length).toBe(36);
    }
    if (play.winner === null) throw new Error(`game ${seed} has no end`);
    wins[play.winner] += 1;
  }
  // Neither hopeless nor a gift for somebody who does not think
  expect(wins[Side.Elfos]).toBeGreaterThan(75);
  expect(wins[Side.Elfos]).toBeLessThan(180);
});

test('wonderland/cards:r4s1#ke8yz wonderland/cards:r4s2#dmxh9 he chooses a card and lays it, or takes one', async ({ game }) => {
  await game.continueAt('cards');
  let state = await hisTurn(game);
  for (let i = 0; i < 40 && !state.his.some((one) => goes(state, one)); i++) {
    await chooses(game, state.his.length);
    await lays(game);
    state = await hisTurn(game);
  }
  const index = state.his.findIndex((one) => goes(state, one));
  const laid = state.his[index];
  await chooses(game, index);
  await lays(game);
  expect(cardsOf(await game.advance(17)).top).toEqual(laid);

  state = await hisTurn(game);
  await chooses(game, state.his.length);
  const before = state.his.length;
  await lays(game);
  expect(cardsOf(await game.advance(17)).his).toHaveLength(before + 1);
});

test('wonderland/cards:r4s3#crbz6 a click lays a card', async ({ game }) => {
  await game.continueAt('cards');
  let state = await hisTurn(game);
  for (let i = 0; i < 40 && !state.his.some((one) => goes(state, one)); i++) {
    await chooses(game, state.his.length);
    await lays(game);
    state = await hisTurn(game);
  }
  await game.advance(1000);
  const index = state.his.findIndex((one) => goes(state, one));
  const canvas = await game.page.locator('canvas').boundingBox();
  if (canvas === null) throw new Error('there is no picture');
  const every = Math.min(60, 400 / (state.his.length - 1));
  const times = canvas.width / 640;
  await game.page.mouse.click(canvas.x + (320 + (index - (state.his.length - 1) / 2) * every) * times, canvas.y + 285 * times);
  if (cardsOf(await game.advance(34)).isNaming) await game.press('Space');
  expect(cardsOf(await game.advance(34)).top).toEqual(state.his[index]);
});

test('wonderland/cards:r3s5#zr39r he lays a queen and names a suit', async ({ game }) => {
  await game.continueAt('cards');
  let state = await hisTurn(game);
  const goesNow = (now: CardsSnapshot): number => now.his.findIndex((one) => one.rank === Rank.Queen && goes(now, one));
  // Whoever takes cards gets one of the queens some time
  for (let i = 0; i < 60 && goesNow(state) < 0; i++) {
    await chooses(game, state.his.length);
    await game.press('Space');
    state = await hisTurn(game);
  }
  const index = goesNow(state);
  const queen = state.his[index];
  await chooses(game, index);
  const asked = await game.press('Space');
  expect(hasText(asked, 'Which suit?')).toBe(true);
  expect(cardsOf(asked)).toMatchObject({ isNaming: true, turn: Side.Elfos });
  // Hearts, spades, diamonds, clubs: the one after that of the card
  const suits = Object.values(Suit);
  await game.press('d');
  await game.press('Space');
  const wanted = suits[(suits.indexOf(queen.suit) + 1) % suits.length];
  expect(cardsOf(await game.advance(0))).toMatchObject({ isNaming: false, top: queen, wanted, turn: Side.Queen });
});

test('wonderland/cards:r3s6#v49mv the Queen says which suit she wants', async ({ game }) => {
  test.slow();
  await game.continueAt('cards');
  let state = await hisTurn(game);
  // He lays nothing, so whatever is asked for is asked for by her
  for (let i = 0; i < 60 && state.wanted === null && state.winner === null; i++) {
    await chooses(game, state.his.length);
    await game.press('Space');
    state = await hisTurn(game);
  }
  expect(state.winner).toBeNull();
  expect(hasText(await game.advance(17), { hearts: 'Hearts!', spades: 'Spades!', diamonds: 'Diamonds!', clubs: 'Clubs!' }[state.wanted ?? Suit.Hearts])).toBe(true);
});

test('wonderland/cards:r5s1#y9khw she mocks him when he thinks too long', async ({ game }) => {
  await game.continueAt('cards');
  await hisTurn(game);
  let state = await game.advance(100);
  for (let i = 0; i < 120 && !hasText(state, 'How long can one think?!'); i++) state = await game.advance(100);
  expect(hasText(state, 'How long can one think?!')).toBe(true);
  for (let i = 0; i < 120 && !hasText(state, 'Give up!'); i++) state = await game.advance(100);
  expect(hasText(state, 'Give up!')).toBe(true);
});

test('wonderland/cards:r6s1#fcc4w wonderland/cards:r6s2#cjps7 wonderland/roses:r2s1#r9s37 whoever wins, the game goes on', async ({ game }) => {
  test.slow();
  await game.continueAt('cards');
  let state = await hisTurn(game);
  for (let i = 0; i < 150 && state.winner === null; i++) {
    const index = state.his.findIndex((one) => goes(state, one));
    await chooses(game, index < 0 ? state.his.length : index);
    await lays(game);
    state = await hisTurn(game);
  }
  expect(state.winner).not.toBeNull();
  const isWon = state.winner === Side.Elfos;
  // The beating, and then the white
  expect((await game.advance(5000)).scenes).toEqual([isWon ? 'Epilogue' : 'GameOver']);
  await game.advance(3000);
  if (isWon) await game.skip();
  else await game.press('Space');
  const after = await game.advance(2500);
  if (isWon) expect(hasText(after, 'The end')).toBe(true);
  else expect(cardsOf(after).his).toHaveLength(DEALT);
});

test('wonderland/roses:r1s1#svvh8 the roses lead to the Queen', async ({ game }) => {
  expect((await game.continueAt('after-oak')).scenes).toEqual(['Roses']);
  await game.skip();
  expect((await game.advance(1500)).scenes).toEqual(['Cards']);
});

test('wonderland/cards:r7s1#wn7z6 wonderland/cards:r7s2#c6a23 Alt shows the rules, and the Queen waits', async ({ game, page }) => {
  await game.continueAt('cards');
  await page.keyboard.down('Alt');
  const state = await game.advance(8000);
  expect(cardsOf(state)).toMatchObject({ areRulesOpen: true, turn: Side.Queen });
  for (const part of ['Rules', '+1', '+2', 'Q', 'A', 'Skip turn']) expect(hasText(state, part), part).toBe(true);
  await page.keyboard.up('Alt');
  expect(cardsOf(await game.advance(100)).areRulesOpen).toBe(false);
  expect((await hisTurn(game)).turn).toBe(Side.Elfos);
});

test('wonderland/cards:r7s3#fr9hq the words at the edge show the rules to the mouse', async ({ game }) => {
  await game.continueAt('cards');
  expect(cardsOf(await game.click('Alt: rules')).areRulesOpen).toBe(true);
  expect(cardsOf(await game.clickAt(20, 200)).areRulesOpen).toBe(false);
});

const ALL = ['antlers', 'golden-pea', 'dr47', 'shoe', 'acorn', 'marbles', 'crown'] as const;

for (const [code, level, frames, isSecret] of [['r2s1', 'Epilogue', 8, false], ['r3s1', 'Secret ending', 6, true]] as const) {
  test(`wonderland/roses:${code} ${isSecret ? 'the secret ending' : 'the epilogue'} is told to its end`, async ({ game }) => {
    await game.open();
    for (const letter of 'elfos') await game.press(letter);
    await game.advance(300);
    await game.click(level);
    let state = await game.advance(1500);
    for (let frame = 1; frame <= frames; frame++) {
      expect(state.story).toMatchObject({ story: isSecret ? 'secret' : 'epilogue', frame });
      await game.press('Space');
      state = await game.advance(900);
    }
    expect(hasText(state, 'The end')).toBe(true);
  });
}

test('wonderland/roses:r3s2#qws4r whoever has found everything sees the secret ending, and nobody else', async ({ game }) => {
  for (const [found, story] of [[ALL, 'secret'], [ALL.slice(1), 'epilogue']] as const) {
    await game.continueAt('cards', 2500, { found: [...found] });
    await game.page.evaluate((scene) => window.gameTest.show(scene), SceneKey.Epilogue);
    expect((await game.advance(500)).story).toMatchObject({ story });
  }
});

for (const [code, found, notes] of [['wonderland/roses:r4s1#p72pb', ALL.slice(1), ['It was only a dream']], ['wonderland/roses:r4s2#b89xn', ALL, ['It was only a dream', 'Super Elfos']]] as const) {
  test(`${code} the end earns ${notes.length === 1 ? 'an achievement, once' : 'both achievements'}`, async ({ game }) => {
    await game.continueAt('cards', 2500, { found: [...found] });
    for (const expected of [notes, []] as const) {
      await game.page.evaluate((scene) => window.gameTest.show(scene), SceneKey.Epilogue);
      await game.advance(500);
      await game.skip();
      const seen = new Set<string>();
      for (let i = 0; i < 36; i++) for (const { text } of (await game.advance(250)).texts) if (text.startsWith('Achievement')) seen.add(text);
      expect([...seen]).toEqual(expected.map((name) => `Achievement: ${name}`));
    }
  });
}

test('wonderland/cards:r6s3#t35d2 in a second game the cards are whole soldiers again', async ({ game }) => {
  expect(cardsOf(await game.continueAt('cards')).areWhole).toBe(true);
  await game.toMenu();
  await game.click('Continue');
  expect(cardsOf(await game.advance(2500)).areWhole).toBe(true);
});
