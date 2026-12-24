/** The owl looks for Elfos through the three big holes of the arena. */

import { asideOf, GATES } from './shaft';

export enum OwlMood {
  /** She is behind the wall. */
  Hides = 'hides',
  /** Her eyes glow in a hole: there she will come in. */
  Glares = 'glares',
  /** Her head is inside, and snaps at him. */
  Bites = 'bites',
  /** A shot has hit her. */
  Reels = 'reels',
  Beaten = 'beaten',
}

/** In this order; the less she has left, the shorter she hides. */
const SECONDS: Record<Exclude<OwlMood, OwlMood.Beaten>, number> = { [OwlMood.Hides]: 2.4, [OwlMood.Glares]: 1.3, [OwlMood.Bites]: 1.7, [OwlMood.Reels]: 0.5 };
export const OWL_HP = 5;
/** Her head needs so long to be inside, and gets whoever is so near the middle of the hole and so little above the ground. */
export const HEAD = { seconds: 0.22, aside: 68, up: 95 };

export class Owl {
  hp = OWL_HP;
  mood = OwlMood.Hides;
  seconds = 0;
  /** The hole where she is, or was last. */
  gate = 0;
  private turns = 0;

  /** How far her head is in, from 0 to 1. */
  get inside(): number {
    if (this.mood === OwlMood.Bites) return Math.min(1, this.seconds / HEAD.seconds, (SECONDS[OwlMood.Bites] - this.seconds) / HEAD.seconds);
    return this.mood === OwlMood.Reels ? Math.max(0, 1 - this.seconds / SECONDS[OwlMood.Reels]) : 0;
  }

  /** Tells when the eyes begin to glow, and when the head comes in. */
  step(seconds: number, x: number): boolean {
    if (this.mood === OwlMood.Beaten) return false;
    this.seconds += seconds;
    const hurry = this.mood === OwlMood.Hides ? 0.45 + (0.55 * this.hp) / OWL_HP : 1;
    if (this.seconds < SECONDS[this.mood] * hurry) return false;
    this.seconds = 0;
    if (this.mood === OwlMood.Hides) {
      this.gate = this.choose(x);
      this.mood = OwlMood.Glares;
      return true;
    }
    if (this.mood === OwlMood.Glares) {
      this.mood = OwlMood.Bites;
      return true;
    }
    this.mood = OwlMood.Hides;
    return false;
  }

  /** Mostly where he is; every third time where he might run to. */
  private choose(x: number): number {
    const near = GATES.map((_gate, i) => i).sort((one, other) => Math.abs(asideOf(x, GATES[one])) - Math.abs(asideOf(x, GATES[other])));
    this.turns += 1;
    return this.turns % 3 === 0 ? near[1] : near[0];
  }

  /** Whether her head can be hit: as soon as it comes in. */
  get isOpen(): boolean {
    return this.mood === OwlMood.Bites;
  }

  hit(): void {
    this.hp -= 1;
    this.seconds = 0;
    this.mood = this.hp > 0 ? OwlMood.Reels : OwlMood.Beaten;
  }

  gets(x: number, up: number): boolean {
    return this.mood === OwlMood.Bites && this.inside > 0.7 && up < HEAD.up && Math.abs(asideOf(x, GATES[this.gate])) < HEAD.aside;
  }
}
