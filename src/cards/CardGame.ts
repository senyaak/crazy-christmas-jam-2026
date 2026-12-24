/** The game with the Queen, without a picture: like 101, but whoever has no card any more has won. */

import type * as Phaser from 'phaser';

export enum Suit {
  Hearts = 'hearts',
  Spades = 'spades',
  Diamonds = 'diamonds',
  Clubs = 'clubs',
}

export enum Rank {
  Six = '6',
  Seven = '7',
  Eight = '8',
  Nine = '9',
  Ten = '10',
  Jack = 'J',
  Queen = 'Q',
  King = 'K',
  Ace = 'A',
}

export enum Side {
  Elfos = 'elfos',
  Queen = 'queen',
}

export interface Card {
  suit: Suit;
  rank: Rank;
}

export enum CardsEvent {
  /** Somebody has laid a card. */
  Laid = 'laid',
  /** He has taken a card because he wanted to, or had to. */
  Took = 'took',
  /** The card of the other has given him cards. */
  Got = 'got',
  Swapped = 'swapped',
  /** He misses a turn. */
  Skipped = 'skipped',
  Passed = 'passed',
  /** The pile has lined up again. */
  Shuffled = 'shuffled',
  Won = 'won',
}

/** What has happened, and to whom. */
export interface Happening {
  event: CardsEvent;
  side: Side;
}

export const DEALT = 6;
/** How many cards the other gets. */
const GIVES: ReadonlyMap<Rank, number> = new Map([[Rank.Six, 1], [Rank.Seven, 2]]);
/** With so few cards he is dangerous. */
const FEW = 3;

export function otherOf(side: Side): Side {
  return side === Side.Elfos ? Side.Queen : Side.Elfos;
}

export class CardGame {
  readonly hands: Record<Side, Card[]> = { [Side.Elfos]: [], [Side.Queen]: [] };
  /** Those who are still to be drawn; the last one comes first. */
  deck: Card[];
  /** The last one lies on top. */
  pile: Card[] = [];
  turn = Side.Queen;
  /** Whoever has the turn has already taken a card in it. */
  hasTaken = false;
  winner: Side | null = null;
  /** What whoever laid the queen on top wants to see; null when there is no queen. */
  wanted: Suit | null = null;
  private hasBegun = false;

  constructor(private readonly random: Pick<Phaser.Math.RandomDataGenerator, 'shuffle'>) {
    this.deck = random.shuffle(Object.values(Suit).flatMap((suit) => Object.values(Rank).map((rank) => ({ suit, rank }))));
    const [lies, hers] = this.deck.filter(({ rank }) => rank === Rank.Nine);
    this.deck = this.deck.filter((card) => card !== lies && card !== hers);
    this.pile.push(lies);
    this.hands[Side.Queen].push(hers);
    for (const hand of Object.values(this.hands)) hand.push(...this.deck.splice(hand.length - DEALT));
  }

  get top(): Card {
    return this.pile[this.pile.length - 1];
  }

  /** A queen goes on every card. */
  goes(card: Card): boolean {
    return card.rank === Rank.Queen || card.suit === (this.wanted ?? this.top.suit) || card.rank === this.top.rank;
  }

  /** Nothing happens when it is not his turn, or the card does not go. With a queen he names a suit. */
  lay(side: Side, card: Card, names: Suit = card.suit): Happening[] {
    const hand = this.hands[side];
    if (this.winner !== null || this.turn !== side || !hand.includes(card) || !this.goes(card)) return [];
    hand.splice(hand.indexOf(card), 1);
    this.hasBegun = true;
    this.pile.push(card);
    this.wanted = card.rank === Rank.Queen ? names : null;
    const happened: Happening[] = [{ event: CardsEvent.Laid, side }];
    if (hand.length === 0) {
      this.winner = side;
      return [...happened, { event: CardsEvent.Won, side }];
    }
    const other = otherOf(side);
    const gives = GIVES.get(card.rank);
    if (gives !== undefined) {
      for (let i = 0; i < gives; i++) happened.push(...this.give(other, CardsEvent.Got));
    } else if (card.rank === Rank.Eight) {
      const { hands } = this;
      [hands[side], hands[other]] = [hands[other], hands[side]];
      happened.push({ event: CardsEvent.Swapped, side });
    }
    this.hasTaken = false;
    if (card.rank === Rank.Ace) happened.push({ event: CardsEvent.Skipped, side: other });
    else this.turn = other;
    return happened;
  }

  /** A second time in one turn it only gives the turn away. */
  take(side: Side): Happening[] {
    if (this.winner !== null || this.turn !== side) return [];
    const happened = this.hasTaken ? [] : this.give(side, CardsEvent.Took);
    if (!this.hasTaken && this.hands[side].some((card) => this.goes(card)) && happened.length > 0) {
      this.hasTaken = true;
      return happened;
    }
    this.hasTaken = false;
    this.turn = otherOf(side);
    return [...happened, { event: CardsEvent.Passed, side }];
  }

  /** Nothing when all the cards are in the hands. */
  private give(side: Side, event: CardsEvent): Happening[] {
    const before = this.lineUp(side);
    const card = this.deck.pop();
    if (card === undefined) return before;
    this.hands[side].push(card);
    // Again at once: an empty place cannot be clicked
    return [...before, { event, side }, ...this.lineUp(side)];
  }

  /** When nobody is in the ranks any more, the pile lines up again. */
  private lineUp(side: Side): Happening[] {
    if (this.deck.length > 0 || this.pile.length < 2) return [];
    this.deck = this.random.shuffle(this.pile.splice(0, this.pile.length - 1));
    return [{ event: CardsEvent.Shuffled, side }];
  }

  /** The suit that the Queen has most of. */
  favourite(): Suit {
    const many = (suit: Suit): number => this.hands[Side.Queen].filter((card) => card.suit === suit && card.rank !== Rank.Queen).length;
    return Object.values(Suit).reduce((best, suit) => (many(suit) > many(best) ? suit : best));
  }

  /** What the Queen lays; null when none of hers goes, and she takes a card. */
  choice(): Card | null {
    const hers = this.hands[Side.Queen];
    const his = this.hands[Side.Elfos];
    // She begins with a nine on the nine
    const nine = hers.find(({ rank }) => rank === Rank.Nine);
    if (!this.hasBegun && nine !== undefined) return nine;
    const fits = hers.filter((card) => this.goes(card));
    // Whoever changes hands wants the smaller one; but when nothing else goes she has to
    const isGood = (card: Card): boolean => card.rank !== Rank.Eight || hers.length - 1 > his.length || hers.length === 1;
    const good = fits.some(isGood) ? fits.filter(isGood) : fits;
    if (good.length === 0) return null;
    const worth = ({ suit, rank }: Card): number => {
      const hurts = GIVES.get(rank) ?? (rank === Rank.Ace ? 1.5 : 0);
      const same = hers.filter((card) => card.suit === suit).length;
      return same + (rank === Rank.Queen ? 2 : 0) + (rank === Rank.Eight ? 6 : 0) + hurts * (his.length <= FEW ? 5 : 0.5);
    };
    return good.reduce((best, card) => (worth(card) > worth(best) ? card : best));
  }
}
