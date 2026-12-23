/** The rules of the flight from the wave, without a picture. `at` is how far something is from the start, in game pixels. */

import { FULL_HP } from '../health';

export const RIVER_LENGTH = 6000;

const SPEED = 150;
const BOOST = { speed: 140, seconds: 1.4 };
/** How fast it gets up to its speed. */
const GATHER = 160;
const STEER = { push: 900, speed: 210, drag: 1100 };
/** The wave is a little faster than Elfos without the arrows. */
const WAVE = { speed: 164, first: 140, furthest: 230 };
/** What a hit leaves of the speed. */
const SLOWED = 0.5;
const SAFE_SECONDS = 1.5;
/** So far to the sides Elfos can go. */
const SIDES = { left: 34, right: 606 };

const FIRST_ROW = 620;
const ROW = 160;
/** The last rows leave some water before the end. */
const CALM = 350;
const BETWEEN_ROCKS = 64;
/** No rock is so near to the middle of the way through. */
const CLEAR = 88;
const FILLED = 0.5;
const TREES = 0.35;
const DODOS = 0.2;
const BOOST_EVERY = 5;
/** How far the way through goes aside from row to row; less where a boost makes Elfos fast. */
const ASIDE = { slow: 100, fast: 50 };
/** The shoe floats between two rows, beside the way through. */
const SHOE = { row: 18, beside: 70 };
const HIT = { x: 33, at: 20 };
const REACH = { x: 44, at: 26 };

export interface Random {
  /** A number between the two. */
  realInRange(min: number, max: number): number;
}

export interface Place {
  at: number;
  x: number;
}

export enum ObstacleKind {
  /** On a rock. */
  Fire = 'fire',
  /** The top of a drowned one. */
  Tree = 'tree',
  /** The bird, dancing on a rock. */
  Dodo = 'dodo',
}

export interface Obstacle extends Place {
  kind: ObstacleKind;
}

/** What Elfos takes when he comes over it. */
export interface Pickup extends Place {
  taken: boolean;
}

export enum RideEvent {
  Hit = 'hit',
  Boost = 'boost',
  Shoe = 'shoe',
  /** The wave has him. */
  Caught = 'caught',
  End = 'end',
}

function pickKind(random: Random): ObstacleKind {
  const pick = random.realInRange(0, 1);
  if (pick < TREES) return ObstacleKind.Tree;
  return pick < TREES + DODOS ? ObstacleKind.Dodo : ObstacleKind.Fire;
}

export class River {
  readonly rocks: Obstacle[] = [];
  readonly boosts: Pickup[] = [];
  /** For each row of rocks the middle of the way through. */
  readonly ways: Place[] = [];
  /** The shoe of Alice, or null when Elfos has it already. */
  readonly shoe: Pickup | null;

  at = 0;
  x = 320;
  speed = SPEED;
  hp = FULL_HP;
  /** How far the wave is behind. */
  ahead = WAVE.first;
  private aside = 0;
  private boosted = 0;
  private safe = 0;

  constructor(random: Random, withShoe: boolean) {
    let way = this.x;
    for (let row = 0, at = FIRST_ROW; at < RIVER_LENGTH - CALM; row++, at += ROW) {
      const aside = row % BOOST_EVERY >= 2 && row % BOOST_EVERY <= 4 ? ASIDE.fast : ASIDE.slow;
      way = Math.min(Math.max(way + random.realInRange(-aside, aside), SIDES.left + 40), SIDES.right - 40);
      this.ways.push({ at, x: way });
      for (let x = SIDES.left; x <= SIDES.right; x += BETWEEN_ROCKS) {
        if (Math.abs(x - way) >= CLEAR && random.realInRange(0, 1) < FILLED) this.rocks.push({ at: at + random.realInRange(-18, 18), x, kind: pickKind(random) });
      }
    }
    // Between two ways through, so that nobody has to choose between the arrows and the way
    for (let row = 1; row + 1 < this.ways.length; row += BOOST_EVERY) {
      const [from, to] = [this.ways[row], this.ways[row + 1]];
      this.boosts.push({ at: (from.at + to.at) / 2, x: (from.x + to.x) / 2, taken: false });
    }
    const [before, after] = [this.ways[SHOE.row], this.ways[SHOE.row + 1]];
    const middle = (before.x + after.x) / 2;
    this.shoe = withShoe ? { at: (before.at + after.at) / 2, x: middle + (middle < 320 ? SHOE.beside : -SHOE.beside), taken: false } : null;
  }

  get isSafe(): boolean {
    return this.safe > 0;
  }

  get isBoosted(): boolean {
    return this.boosted > 0;
  }

  /** Moves on; `steer` is -1 to the left, 1 to the right. */
  step(seconds: number, steer: number): RideEvent[] {
    const events: RideEvent[] = [];
    this.boosted = Math.max(0, this.boosted - seconds);
    this.safe = Math.max(0, this.safe - seconds);
    const wanted = SPEED + (this.boosted > 0 ? BOOST.speed : 0);
    this.speed += Math.sign(wanted - this.speed) * Math.min(GATHER * seconds, Math.abs(wanted - this.speed));
    this.at += this.speed * seconds;

    if (steer === 0) this.aside -= Math.sign(this.aside) * Math.min(STEER.drag * seconds, Math.abs(this.aside));
    else this.aside = Math.min(Math.max(this.aside + steer * STEER.push * seconds, -STEER.speed), STEER.speed);
    this.x += this.aside * seconds;
    this.stayInPicture();
    this.ahead = Math.min(this.ahead + (this.speed - WAVE.speed) * seconds, WAVE.furthest);

    for (const boost of this.boosts) {
      if (boost.taken || !this.isNear(boost, REACH)) continue;
      boost.taken = true;
      this.boosted = BOOST.seconds;
      events.push(RideEvent.Boost);
    }
    if (this.shoe !== null && !this.shoe.taken && this.isNear(this.shoe, REACH)) {
      this.shoe.taken = true;
      events.push(RideEvent.Shoe);
    }
    if (this.safe === 0 && this.rocks.some((rock) => this.isNear(rock, HIT))) {
      this.hp -= 1;
      this.safe = SAFE_SECONDS;
      this.boosted = 0;
      this.speed = SPEED * SLOWED;
      events.push(RideEvent.Hit);
    }
    if (this.at >= RIVER_LENGTH) events.push(RideEvent.End);
    else if (this.ahead <= 0) events.push(RideEvent.Caught);
    return events;
  }

  private isNear(place: Place, reach: Place): boolean {
    return Math.abs(place.at - this.at) < reach.at && Math.abs(place.x - this.x) < reach.x;
  }

  private stayInPicture(): void {
    const x = Math.min(Math.max(this.x, SIDES.left), SIDES.right);
    if (x !== this.x) this.aside = 0;
    this.x = x;
  }
}
