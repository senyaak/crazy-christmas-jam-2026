/** The game with the Queen, without a picture: she shouts orders to the cards, and Elfos lays them as she wants, in the same order. */

import type * as Phaser from 'phaser';

export enum Order {
  Left = 'left',
  Right = 'right',
  Stand = 'stand',
  Lie = 'lie',
  /** Face down. */
  Turn = 'turn',
}

export enum Suit {
  Hearts = 'hearts',
  Spades = 'spades',
  Diamonds = 'diamonds',
  Clubs = 'clubs',
}
export const SUITS: readonly Suit[] = Object.values(Suit);

/** How many orders she gives in a round, and how long she takes for one: a word of hers lasts 0.7 to 1 s. She gets faster and faster. */
export const ROUNDS: readonly { orders: number; every: number }[] = [
  { orders: 2, every: 1.4 }, { orders: 3, every: 1.25 }, { orders: 4, every: 1.1 }, { orders: 4, every: 0.95 }, { orders: 5, every: 0.88 }, { orders: 6, every: 0.8 },
];
/** Before she begins, and for each order that he has to give; and after a round. */
const SECONDS = { first: 1.6, answer: 2.2, rests: 1.5 };

export enum Turn {
  /** Before a round, and after it. */
  Rests = 'rests',
  Queen = 'queen',
  Elfos = 'elfos',
  Won = 'won',
  Lost = 'lost',
}

export enum CardsEvent {
  /** She shouts the next order. */
  Order = 'order',
  /** Now it is his turn. */
  Go = 'go',
  Right = 'right',
  Wrong = 'wrong',
  /** All orders of the round were right. */
  Round = 'round',
  Won = 'won',
  Lost = 'lost',
}

const ORDERS = Object.values(Order);

export class Orders {
  turn = Turn.Rests;
  round = 0;
  /** What she wants, and how many of them are shouted, and then done. */
  wanted: Order[] = [];
  done = 0;
  /** What is left of the time of this turn, in seconds. */
  left = SECONDS.first;

  constructor(private readonly random: Pick<Phaser.Math.RandomDataGenerator, 'pick'>, public hp: number) {}

  /** The card that moves next: every order is for the next suit. */
  get suit(): Suit {
    return SUITS[this.done % SUITS.length];
  }

  /** How much of his time is left, from 0 to 1. */
  get patience(): number {
    return this.turn === Turn.Elfos ? this.left / SECONDS.answer : 1;
  }

  step(seconds: number): CardsEvent[] {
    if (this.turn === Turn.Won || this.turn === Turn.Lost) return [];
    this.left -= seconds;
    if (this.left > 0) return [];
    if (this.turn === Turn.Elfos) return this.fail();
    if (this.turn === Turn.Rests) {
      this.wanted = this.make();
      this.done = 0;
      this.turn = Turn.Queen;
      this.left = ROUNDS[this.round].every;
      return [CardsEvent.Order];
    }
    this.done += 1;
    if (this.done < this.wanted.length) {
      this.left = ROUNDS[this.round].every;
      return [CardsEvent.Order];
    }
    this.done = 0;
    this.turn = Turn.Elfos;
    this.left = SECONDS.answer;
    return [CardsEvent.Go];
  }

  /** Never the same three times in a row. */
  private make(): Order[] {
    const orders: Order[] = [];
    while (orders.length < ROUNDS[this.round].orders) {
      const next = this.random.pick(ORDERS);
      if (orders.at(-1) !== next || orders.at(-2) !== next) orders.push(next);
    }
    return orders;
  }

  /** Outside his turn nobody listens to him. */
  give(order: Order): CardsEvent[] {
    if (this.turn !== Turn.Elfos) return [];
    if (order !== this.wanted[this.done]) return this.fail();
    this.done += 1;
    this.left = SECONDS.answer;
    if (this.done < this.wanted.length) return [CardsEvent.Right];
    this.round += 1;
    this.turn = this.round === ROUNDS.length ? Turn.Won : Turn.Rests;
    this.left = SECONDS.rests;
    return [CardsEvent.Right, this.turn === Turn.Won ? CardsEvent.Won : CardsEvent.Round];
  }

  /** The round begins again, with other orders. */
  private fail(): CardsEvent[] {
    this.hp -= 1;
    this.turn = this.hp === 0 ? Turn.Lost : Turn.Rests;
    this.left = SECONDS.rests;
    return this.turn === Turn.Lost ? [CardsEvent.Wrong, CardsEvent.Lost] : [CardsEvent.Wrong];
  }
}
