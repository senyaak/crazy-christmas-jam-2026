/** The rules of the flight from the wave, without a picture. `at` is how far something is from the start, in game pixels. */

import type { Health } from '../health';
import { Course, type Place, RAFT, type Random, reachOf, RIVER_LENGTH, SIDES } from './Course';

const SPEED = 115;
/** From a ramp the door flies, and is faster for longer than that. */
const RAMP = { speed: 105, seconds: 1.5, flies: 1 };
/** How fast it gets up to its speed. */
const GATHER = 160;
const STEER = { push: 900, speed: 170, drag: 1100 };
/** Within the picture Elfos can go ahead and fall back. */
const ROW = { push: 800, speed: 130, drag: 1000 };
const LEAD = { back: -50, ahead: 165 };
/** The wave is a little faster than Elfos without the ramps. */
const WAVE = { speed: 130, first: 150, furthest: 190 };
/** What a hit leaves of the speed. */
const SLOWED = 0.5;
const SAFE_SECONDS = 1.5;
/** How near the middle of the door must come to take something. */
const RAMP_REACH = { x: RAFT.x + 16, at: RAFT.at + 8 };
const REACH = { x: RAFT.x + 10, at: RAFT.at + 6 };

export enum RideEvent {
  Hit = 'hit',
  Jump = 'jump',
  Land = 'land',
  Shoe = 'shoe',
  /** The wave has him. */
  Caught = 'caught',
  End = 'end',
}

/** A speed to one side or the other: pushed there, or else slowed down by the water. */
function gather(speed: number, to: number, { push, speed: most, drag }: typeof STEER, seconds: number): number {
  if (to === 0) return speed - Math.sign(speed) * Math.min(drag * seconds, Math.abs(speed));
  return Math.min(Math.max(speed + to * push * seconds, -most), most);
}

export class River {
  readonly course: Course;

  /** What the picture has gone by. */
  gone = 0;
  /** How far the door is before its usual place in the picture. */
  lead = 0;
  x = 320;
  speed = SPEED;
  hp: number;
  /** How far the wave is behind the usual place of the door. */
  wave = WAVE.first;
  private aside = 0;
  private rowing = 0;
  private boosted = 0;
  /** The seconds the door will still be in the air. */
  private flying = 0;
  private safe = 0;

  constructor(random: Random, private readonly health: Health) {
    this.hp = health.full;
    this.course = new Course(random);
  }

  get at(): number {
    return this.gone + this.lead;
  }

  /** How far the wave is behind the door. */
  get ahead(): number {
    return this.wave + this.lead;
  }

  get fullHp(): number {
    return this.health.full;
  }

  get isSafe(): boolean {
    return this.safe > 0;
  }

  /** How high the door flies: 0 on the water, 1 at the top of the jump. */
  get height(): number {
    const gone = this.flying / RAMP.flies;
    return 4 * gone * (1 - gone);
  }

  /** Moves on; `steer` is -1 to the left, 1 to the right; `row` is -1 back, 1 ahead. */
  step(seconds: number, steer: number, row: number): RideEvent[] {
    const events: RideEvent[] = [];
    this.boosted = Math.max(0, this.boosted - seconds);
    this.safe = Math.max(0, this.safe - seconds);
    const wanted = SPEED + (this.boosted > 0 ? RAMP.speed : 0);
    this.speed += Math.sign(wanted - this.speed) * Math.min(GATHER * seconds, Math.abs(wanted - this.speed));
    this.gone += this.speed * seconds;

    this.aside = gather(this.aside, steer, STEER, seconds);
    this.rowing = gather(this.rowing, row, ROW, seconds);
    this.x += this.aside * seconds;
    this.lead += this.rowing * seconds;
    this.stayInPicture();
    this.wave = Math.min(this.wave + (this.speed - WAVE.speed) * seconds, WAVE.furthest);

    if (this.flying > 0) {
      this.flying = Math.max(0, this.flying - seconds);
      if (this.flying === 0) events.push(RideEvent.Land);
    } else events.push(...this.touch());
    if (this.at >= RIVER_LENGTH) events.push(RideEvent.End);
    else if (this.ahead <= 0) events.push(RideEvent.Caught);
    return events;
  }

  /** What the door meets on the water; in the air it is above all of it. */
  private touch(): RideEvent[] {
    const events: RideEvent[] = [];
    const { ramps, shoe, obstacles } = this.course;
    for (const ramp of ramps) {
      if (ramp.taken || !this.isNear(ramp, RAMP_REACH)) continue;
      ramp.taken = true;
      this.boosted = RAMP.seconds;
      this.flying = RAMP.flies;
      return [RideEvent.Jump];
    }
    if (!shoe.taken && this.isNear(shoe, REACH)) {
      shoe.taken = true;
      if (this.health.grows) this.health.full += 1;
      this.hp = Math.min(this.hp + 1, this.health.full);
      events.push(RideEvent.Shoe);
    }
    if (this.safe === 0 && obstacles.some((obstacle) => this.isNear(obstacle, reachOf(obstacle.kind)))) {
      this.hp -= 1;
      this.safe = SAFE_SECONDS;
      this.boosted = 0;
      this.speed = SPEED * SLOWED;
      events.push(RideEvent.Hit);
    }
    return events;
  }

  private isNear(place: Place, reach: Place): boolean {
    return Math.abs(place.at - this.at) < reach.at && Math.abs(place.x - this.x) < reach.x;
  }

  private stayInPicture(): void {
    const x = Math.min(Math.max(this.x, SIDES.left), SIDES.right);
    if (x !== this.x) this.aside = 0;
    this.x = x;
    const lead = Math.min(Math.max(this.lead, LEAD.back), LEAD.ahead);
    if (lead !== this.lead) this.rowing = 0;
    this.lead = lead;
  }
}
