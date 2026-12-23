/** The rules of the flight from the wave, without a picture. `at` is how far something is from the start, in game pixels. */

import { FULL_HP } from '../health';
import { Course, type Place, RAFT, type Random, reachOf, RIVER_LENGTH, SIDES } from './Course';

const SPEED = 115;
const BOOST = { speed: 105, seconds: 1.4 };
/** How fast it gets up to its speed. */
const GATHER = 160;
const STEER = { push: 900, speed: 170, drag: 1100 };
/** The wave is a little faster than Elfos without the arrows. */
const WAVE = { speed: 128, first: 150, furthest: 190 };
/** What a hit leaves of the speed. */
const SLOWED = 0.5;
const SAFE_SECONDS = 1.5;
/** How near the middle of the door must come to take something. */
const REACH = { x: RAFT.x + 10, at: RAFT.at + 6 };

export enum RideEvent {
  Hit = 'hit',
  Boost = 'boost',
  Shoe = 'shoe',
  /** The wave has him. */
  Caught = 'caught',
  End = 'end',
}

export class River {
  readonly course: Course;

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
    this.course = new Course(random, withShoe);
  }

  get isSafe(): boolean {
    return this.safe > 0;
  }

  /** Moves on; `steer` is -1 to the left, 1 to the right. */
  step(seconds: number, steer: number): RideEvent[] {
    const events: RideEvent[] = [];
    const { boosts, shoe, obstacles } = this.course;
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

    for (const boost of boosts) {
      if (boost.taken || !this.isNear(boost, REACH)) continue;
      boost.taken = true;
      this.boosted = BOOST.seconds;
      events.push(RideEvent.Boost);
    }
    if (shoe !== null && !shoe.taken && this.isNear(shoe, REACH)) {
      shoe.taken = true;
      events.push(RideEvent.Shoe);
    }
    if (this.safe === 0 && obstacles.some((obstacle) => this.isNear(obstacle, reachOf(obstacle.kind)))) {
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
