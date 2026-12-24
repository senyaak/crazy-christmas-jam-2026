import { CardsEvent, Order, Orders, ROUNDS, Turn } from '../src/cards/Orders';
import type { CardsSnapshot } from '../src/scenes/CardsScene';
import type { GameSnapshot } from '../src/testing/testHook';
import { expect, type Game, hasText, test } from './game';

const STEP = 1 / 60;
const KEYS: Record<Order, string> = { [Order.Left]: 'a', [Order.Right]: 'd', [Order.Stand]: 'w', [Order.Lie]: 's', [Order.Turn]: 'Space' };
const LAST = ROUNDS.length;

/** Gives the orders one after the other, again and again. */
function rules(hp = 2): Orders {
  let next = 0;
  const pick = <T>(all: readonly T[]): T => all[next++ % all.length];
  return new Orders({ pick }, hp);
}

function untilHisTurn(orders: Orders): CardsEvent[] {
  const events: CardsEvent[] = [];
  while (orders.turn === Turn.Rests || orders.turn === Turn.Queen) events.push(...orders.step(STEP));
  return events;
}

function other(order: Order): Order {
  return order === Order.Left ? Order.Right : Order.Left;
}

function cardsOf(state: GameSnapshot): CardsSnapshot {
  if (state.cards === null) throw new Error(`this is not the game with the Queen: ${state.scenes.join(', ')}`);
  return state.cards;
}

async function hisTurn(game: Game): Promise<CardsSnapshot> {
  let state = cardsOf(await game.advance(17));
  while (state.turn === Turn.Rests || state.turn === Turn.Queen) state = cardsOf(await game.advance(400));
  return state;
}

test('wonderland/cards:r1s1#j6pkp nobody listens to Elfos before his turn', () => {
  const orders = rules();
  expect(orders.give(Order.Left)).toEqual([]);
  expect(untilHisTurn(orders)).toEqual([CardsEvent.Order, CardsEvent.Order, CardsEvent.Go]);
  expect(orders).toMatchObject({ turn: Turn.Elfos, done: 0, hp: 2 });
});

test('wonderland/cards:r1s2#v4jaw the same orders in the same way are right', () => {
  const orders = rules();
  untilHisTurn(orders);
  const { suit, wanted } = orders;
  expect(orders.give(wanted[0])).toEqual([CardsEvent.Right]);
  expect(orders.suit).not.toBe(suit);
  expect(orders.give(wanted[1])).toEqual([CardsEvent.Right, CardsEvent.Round]);
  expect(orders).toMatchObject({ round: 1, hp: 2 });
});

test('wonderland/cards:r2s1#bgg2n a wrong order and waiting cost a cell', () => {
  const orders = rules(3);
  untilHisTurn(orders);
  const { wanted } = orders;
  expect(orders.give(other(wanted[0]))).toEqual([CardsEvent.Wrong]);
  untilHisTurn(orders);
  expect(orders).toMatchObject({ round: 0, hp: 2 });
  expect(orders.wanted).not.toEqual(wanted);
  const events: CardsEvent[] = [];
  for (let i = 0; i < 180 && events.length === 0; i++) events.push(...orders.step(STEP));
  expect(events).toEqual([CardsEvent.Wrong]);
  expect(orders.hp).toBe(1);
});

test('wonderland/cards:r1s3#ke8yz a button does what its key does', async ({ game }) => {
  await game.continueAt('cards');
  const { wanted } = await hisTurn(game);
  const label: Record<Order, string> = { [Order.Left]: 'A: left', [Order.Right]: 'D: right', [Order.Stand]: 'W: stand', [Order.Lie]: 'S: lie', [Order.Turn]: 'face down' };
  expect(hasText(await game.advance(17), 'Your turn!')).toBe(true);
  await game.click(label[wanted[0]]);
  expect(cardsOf(await game.advance(17))).toMatchObject({ done: 1, hp: 2 });
});

test('wonderland/cards:r2s2#cjps7 without cells the game is over, and he plays against her again', async ({ game }) => {
  await game.continueAt('cards');
  for (let i = 0; i < 2; i++) {
    const { wanted } = await hisTurn(game);
    await game.press(KEYS[other(wanted[0])]);
  }
  expect((await game.advance(2500)).scenes).toEqual(['GameOver']);
  await game.advance(4000);
  await game.press('Space');
  expect(cardsOf(await game.advance(1500))).toMatchObject({ round: 0, hp: 2 });
});

test('wonderland/cards:r3s1#fcc4w wonderland/roses:r2s1#r9s37 the sixth round wins, and Elfos wakes up', async ({ game }) => {
  await game.continueAt('cards');
  for (let round = 0; round < LAST; round++) {
    const { wanted } = await hisTurn(game);
    expect(wanted).toHaveLength(ROUNDS[round].orders);
    for (const order of wanted) await game.press(KEYS[order]);
  }
  expect(cardsOf(await game.advance(17))).toMatchObject({ turn: Turn.Won, hp: 2 });
  expect((await game.advance(4500)).scenes).toEqual(['Epilogue']);
  await game.press('Escape');
  expect(hasText(await game.advance(2500), 'The end')).toBe(true);
});

test('wonderland/roses:r1s1#svvh8 the roses lead to the Queen', async ({ game }) => {
  expect((await game.continueAt('after-oak')).scenes).toEqual(['Roses']);
  await game.press('Escape');
  expect((await game.advance(1500)).scenes).toEqual(['Cards']);
});
