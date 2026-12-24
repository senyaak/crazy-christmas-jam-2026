/** The owl gets at Elfos through the three big holes of the arena, if he stays before one of them. */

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

/** In this order; the less she has left, the sooner she comes after her eyes. She hides at least so long, and until he has stayed at a hole. */
const SECONDS: Record<Exclude<OwlMood, OwlMood.Beaten>, number> = { [OwlMood.Hides]: 1.2, [OwlMood.Glares]: 0.85, [OwlMood.Bites]: 1.7, [OwlMood.Reels]: 0.5 };
export const OWL_HP = 5;
/** So near the middle of a hole, and so long, he has to stay until she has found him. */
export const LURE = { aside: 62, seconds: 1.3 };
/** Her head needs so long to be inside, and gets whoever is so near the middle of the hole and so little above the ground. */
export const HEAD = { seconds: 0.22, aside: 68, up: 95 };

export class Owl {
  hp = OWL_HP;
  mood = OwlMood.Hides;
  seconds = 0;
  /** The hole where she is, or was last. */
  gate = 0;
  /** How long he has been at the hole. */
  private lured = 0;

  /** How far her head is in, from 0 to 1. */
  get inside(): number {
    if (this.mood === OwlMood.Bites) return Math.min(1, this.seconds / HEAD.seconds, (SECONDS[OwlMood.Bites] - this.seconds) / HEAD.seconds);
    return this.mood === OwlMood.Reels ? Math.max(0, 1 - this.seconds / SECONDS[OwlMood.Reels]) : 0;
  }

  /** Tells when the eyes begin to glow, and when the head comes in. */
  step(seconds: number, x: number): boolean {
    if (this.mood === OwlMood.Beaten) return false;
    this.seconds += seconds;
    if (this.mood === OwlMood.Hides) return this.seconds > SECONDS[OwlMood.Hides] && this.finds(seconds, x);
    const hurry = this.mood === OwlMood.Glares ? 0.65 + (0.35 * this.hp) / OWL_HP : 1;
    if (this.seconds < SECONDS[this.mood] * hurry) return false;
    this.seconds = 0;
    if (this.mood === OwlMood.Glares) {
      this.mood = OwlMood.Bites;
      return true;
    }
    this.mood = OwlMood.Hides;
    return false;
  }

  private finds(seconds: number, x: number): boolean {
    const gate = GATES.findIndex((at) => Math.abs(asideOf(x, at)) < LURE.aside);
    this.lured = gate < 0 ? 0 : this.lured + seconds;
    if (this.lured < LURE.seconds) return false;
    this.lured = this.seconds = 0;
    this.gate = gate;
    this.mood = OwlMood.Glares;
    return true;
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
