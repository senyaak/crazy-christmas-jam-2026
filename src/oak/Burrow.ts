/** The rules of the way through the dark oak and of the fight at its roots, without a picture. */

import type { Health } from '../health';
import { Owl, OWL_HP, OwlMood } from './Owl';
import { ARENA, asideOf, BREAKS, DOORS, GATES, GRIN, LEAVES, LEDGES, NESTS, PERCHES, ROUND, Side } from './shaft';

export const ELFOS = { width: 18, height: 44 };
const RUN = 170;
const JUMP = 445;
const CUT = 0.45;
const GRAVITY = 1150;
const FASTEST = 560;
const LATE = 0.1;
const EARLY = 0.12;
const TOES = 6;
/** Whoever falls deeper than this hurts himself. */
export const DEEP = 285;
/** The nose of Rudolph needs so long after a shot, and finds a squirrel so far away. */
export const NOSE = { seconds: 3, aside: 300, updown: 150 };
/** After he is hurt nothing hurts him for so long. */
const SAFE = 1.6;
/** Outside, away from the leaves, the owl strikes as on the branch above. */
export const WATCH = { first: 6, every: 4, warns: 1.2, hits: 2 };
/** Leaves hide whoever is so near to their middle. */
const HIDDEN = { aside: 44, up: 80 };
/** So near he is at a hole in the wall; and whoever falls so deep outside is lost, and begins at the last one again. */
const DOOR = { aside: 26, lost: 440 };
/** The glass breaks after so many slaps, given in the air so near to it. */
const GLASS = { slaps: 3, aside: 42, updown: 44, reach: 20 };
/** In the fight a squirrel up there who sees him swings its arm, and the nut comes down where he was. The less the owl has left, the more often. */
export const THROWER = { first: 2, slow: 2.4, fast: 1.5, swings: 0.5, sees: 390 };
const NUT = { flight: 0.8, gravity: 620, up: 30, reach: { x: 15, y: 27 } };
const PUSH = { aside: 190, up: 230, seconds: 0.28 };

/** A squirrel notices him so near, shows its teeth for so long, and is then so long in the air until it has him. */
const SQUIRREL = { aside: 200, updown: 150, threatens: 0.75, flight: 0.55, run: 115, rests: 1.2, reach: { x: 21, y: 26 }, lost: 420, back: 3, burns: 1 };

export enum Mood {
  Waits = 'waits',
  /** It is about to leap. */
  Threatens = 'threatens',
  Leaps = 'leaps',
  Runs = 'runs',
  /** Black, with its fur on end. */
  Burnt = 'burnt',
  /** It has fallen into the deep, and climbs back to its place. */
  Away = 'away',
}

export interface Squirrel {
  id: number;
  home: { x: number; y: number };
  x: number;
  /** Of its feet. */
  y: number;
  vx: number;
  vy: number;
  facing: number;
  mood: Mood;
  /** How long it has been in this mood. */
  seconds: number;
}

export enum BurrowEvent {
  Jump = 'jump',
  Land = 'land',
  Threat = 'threat',
  Leap = 'leap',
  Hurt = 'hurt',
  /** He has fallen too deep. */
  Crash = 'crash',
  Shot = 'shot',
  /** The nose does not glow enough yet. */
  Dull = 'dull',
  Dead = 'dead',
  /** Through a hole in the wall. */
  Through = 'through',
  /** Outside he has fallen past every branch. */
  Lost = 'lost',
  OwlComes = 'owlComes',
  OwlStrikes = 'owlStrikes',
  Slap = 'slap',
  Breaks = 'breaks',
  Found = 'found',
  Battle = 'battle',
  Glares = 'glares',
  Bites = 'bites',
  OwlHurt = 'owlHurt',
  Beaten = 'beaten',
  Throw = 'throw',
  /** A nut has hit the ground, or him. */
  NutBreaks = 'nutBreaks',
}

export interface Nut {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface Controls {
  run: number;
  jump: boolean;
  held: boolean;
  shoot: boolean;
  /** Through the hole in the wall. */
  enter: boolean;
}

/** What is behind the glass. */
export interface Grin {
  slaps: number;
  /** The eyes, once they are out; null when he has them, or had them before. */
  eyes: { y: number; vy: number } | null;
  gone: boolean;
}

export class Burrow {
  side = Side.Inside;
  x = -40;
  y = 0;
  vx = 0;
  vy = 0;
  facing = 1;
  onGround = true;
  over = false;
  safe = 0;
  /** How long until the nose of Rudolph can shoot again. */
  reload = 0;
  /** Where the last shot has gone. */
  aim = { x: 0, y: 0 };
  hitsOwl = false;
  squirrels: Squirrel[] = NESTS.map((home, id) => ({ id, home, ...home, vx: 0, vy: 0, facing: -1, mood: Mood.Waits, seconds: 0 }));
  hp: number;
  full: number;
  grin: Grin;
  /** How long the owl outside has seen him. */
  exposed = 0;
  /** Once he is at the roots. */
  owl: Owl | null = null;
  nuts: Nut[] = [];
  /** Which of the squirrels up there throws next, and how long until then. */
  thrower = { perch: 0, wait: THROWER.first };
  private thrown = 0;
  private door = { x: 0, y: 0 };
  private late = 0;
  private early = 0;
  private pushed = 0;
  /** From where he falls. */
  private top = 0;

  constructor({ full, grows }: Health) {
    this.hp = this.full = full;
    this.grin = { slaps: 0, eyes: null, gone: !grows };
  }

  beginInArena(): void {
    this.x = 460;
    this.y = ARENA;
    this.squirrels = [];
  }

  /** The hole he stands at, if any. */
  get atDoor(): boolean {
    return this.onGround && this.findDoor() !== undefined;
  }

  get isHidden(): boolean {
    return LEAVES.some(({ x, y }) => Math.abs(asideOf(x, this.x)) < HIDDEN.aside && this.y <= y + 4 && this.y > y - HIDDEN.up);
  }

  /** How near the next blow of the owl outside is, from 0 to 1. */
  get danger(): number {
    const { exposed } = this;
    if (this.side === Side.Inside) return 0;
    return exposed < WATCH.first ? exposed / WATCH.first : ((exposed - WATCH.first) % WATCH.every) / WATCH.every;
  }

  private findDoor(): (typeof DOORS)[number] | undefined {
    return DOORS.find(({ x, y }) => y === this.y && Math.abs(asideOf(x, this.x)) < DOOR.aside);
  }

  step(seconds: number, controls: Controls): BurrowEvent[] {
    const events: BurrowEvent[] = [];
    if (this.over) return events;
    this.safe = Math.max(0, this.safe - seconds);
    this.reload = Math.max(0, this.reload - seconds);
    if (controls.enter) this.enter(events);
    this.move(seconds, controls, events);
    if (controls.shoot && !this.slap(events)) this.shoot(events);
    this.dropEyes(seconds, events);
    if (this.side === Side.Outside) this.watch(seconds, events);
    else for (const squirrel of this.squirrels) this.moveSquirrel(squirrel, seconds, events);
    this.fight(seconds, events);
    this.squirrels = this.squirrels.filter(({ mood, seconds: burns }) => mood !== Mood.Burnt || burns < SQUIRREL.burns);
    if (this.hp <= 0) {
      this.over = true;
      events.push(BurrowEvent.Dead);
    }
    return events;
  }

  private enter(events: BurrowEvent[]): void {
    const door = this.onGround ? this.findDoor() : undefined;
    if (door === undefined) return;
    this.door = door;
    this.side = this.side === Side.Inside ? Side.Outside : Side.Inside;
    this.exposed = 0;
    events.push(BurrowEvent.Through);
  }

  private watch(seconds: number, events: BurrowEvent[]): void {
    if (this.y - this.top > DOOR.lost && !this.onGround) {
      this.lose(1, events);
      this.x = this.door.x;
      this.y = this.top = this.door.y;
      this.vy = 0;
      this.onGround = true;
      this.exposed = 0;
      events.push(BurrowEvent.Lost);
      return;
    }
    if (this.isHidden) {
      this.exposed = 0;
      return;
    }
    const before = this.exposed;
    this.exposed += seconds;
    const passes = (first: number): boolean => this.exposed >= first && Math.floor((this.exposed - first) / WATCH.every) > Math.floor((before - first) / WATCH.every);
    if (passes(WATCH.first - WATCH.warns)) events.push(BurrowEvent.OwlComes);
    if (!passes(WATCH.first)) return;
    this.lose(WATCH.hits, events);
    events.push(BurrowEvent.OwlStrikes);
  }

  /** In the air before the glass he slaps it instead of shooting. */
  private slap(events: BurrowEvent[]): boolean {
    const { grin } = this;
    const isNear = this.side === Side.Inside && Math.abs(asideOf(GRIN.x, this.x)) < GLASS.aside && Math.abs(this.y - ELFOS.height / 2 - GRIN.y) < GLASS.updown;
    if (!isNear || this.onGround || grin.gone || grin.eyes !== null) return false;
    grin.slaps += 1;
    events.push(BurrowEvent.Slap);
    if (grin.slaps < GLASS.slaps) return true;
    grin.eyes = { y: GRIN.y, vy: -120 };
    events.push(BurrowEvent.Breaks);
    return true;
  }

  private dropEyes(seconds: number, events: BurrowEvent[]): void {
    const { eyes } = this.grin;
    if (eyes === null) return;
    eyes.vy += GRAVITY * seconds;
    eyes.y += eyes.vy * seconds;
    if (eyes.y >= GRIN.floor) {
      eyes.y = GRIN.floor;
      eyes.vy = Math.abs(eyes.vy) < 90 ? 0 : -eyes.vy * 0.45;
    }
    const isLying = eyes.y > GRIN.floor - 12 && Math.abs(eyes.vy) < 120;
    if (!isLying || this.side !== Side.Inside || Math.abs(asideOf(GRIN.x, this.x)) > GLASS.reach || Math.abs(this.y - GRIN.floor) > 30) return;
    this.grin.eyes = null;
    this.grin.gone = true;
    this.hp += 1;
    this.full += 1;
    events.push(BurrowEvent.Found);
  }

  private fight(seconds: number, events: BurrowEvent[]): void {
    if (this.owl === null) {
      if (this.side !== Side.Inside || !this.onGround || this.y !== ARENA) return;
      this.owl = new Owl();
      // Whoever is still above does not dare to come down
      this.squirrels = [];
      events.push(BurrowEvent.Battle);
      return;
    }
    const { owl } = this;
    if (owl.mood === OwlMood.Beaten) return;
    if (owl.step(seconds, this.x)) events.push(owl.mood === OwlMood.Glares ? BurrowEvent.Glares : BurrowEvent.Bites);
    if (this.safe === 0 && owl.gets(this.x, ARENA - this.y)) {
      this.hurt(events);
      this.push(Math.sign(asideOf(GATES[owl.gate], this.x)) || 1);
    }
    this.throwNuts(seconds, owl.hp / OWL_HP, events);
    this.dropNuts(seconds, events);
  }

  private throwNuts(seconds: number, strength: number, events: BurrowEvent[]): void {
    const { thrower } = this;
    const before = thrower.wait;
    thrower.wait -= seconds;
    // It is chosen when it begins to swing: he sees which one
    if (before >= THROWER.swings && thrower.wait < THROWER.swings) thrower.perch = this.choosePerch();
    if (thrower.wait > 0) return;
    thrower.wait = THROWER.fast + (THROWER.slow - THROWER.fast) * strength;
    const from = { x: PERCHES[thrower.perch].x, y: PERCHES[thrower.perch].y - NUT.up };
    const { flight, gravity } = NUT;
    this.nuts.push({ id: this.thrown, ...from, vx: asideOf(from.x, this.x) / flight, vy: (this.y - ELFOS.height / 2 - from.y) / flight - (gravity * flight) / 2 });
    this.thrown += 1;
    events.push(BurrowEvent.Throw);
  }

  /** In turns those who see him. */
  private choosePerch(): number {
    const seeing = PERCHES.map((_perch, i) => i).filter((i) => Math.abs(asideOf(PERCHES[i].x, this.x)) < THROWER.sees);
    return seeing[this.thrown % seeing.length];
  }

  private dropNuts(seconds: number, events: BurrowEvent[]): void {
    this.nuts = this.nuts.filter((nut) => {
      nut.vy += NUT.gravity * seconds;
      nut.x += nut.vx * seconds;
      nut.y += nut.vy * seconds;
      const aside = asideOf(nut.x, this.x);
      const hits = this.safe === 0 && Math.abs(aside) < NUT.reach.x && Math.abs(this.y - ELFOS.height / 2 - nut.y) < NUT.reach.y;
      if (!hits && nut.y < ARENA) return true;
      events.push(BurrowEvent.NutBreaks);
      if (hits) this.hurt(events);
      return false;
    });
  }

  private push(way: number): void {
    this.vx = way * PUSH.aside;
    this.vy = -PUSH.up;
    this.pushed = PUSH.seconds;
    this.leaveGround();
  }

  private lose(hp: number, events: BurrowEvent[]): void {
    this.hp = Math.max(0, this.hp - hp);
    this.safe = SAFE;
    events.push(BurrowEvent.Hurt);
  }

  private move(seconds: number, { run, jump, held }: Controls, events: BurrowEvent[]): void {
    this.pushed = Math.max(0, this.pushed - seconds);
    if (this.pushed === 0) this.vx = run * RUN;
    if (run !== 0 && this.pushed === 0) this.facing = Math.sign(run);
    this.late = this.onGround ? LATE : this.late - seconds;
    this.early = jump ? EARLY : this.early - seconds;
    if (this.early > 0 && this.late > 0) {
      this.vy = -JUMP;
      this.early = this.late = 0;
      this.leaveGround();
      events.push(BurrowEvent.Jump);
    }
    if (!held && this.pushed === 0 && this.vy < -JUMP * CUT) this.vy = -JUMP * CUT;
    this.x += this.vx * seconds;
    if (this.onGround) {
      if (this.ledgeAt(this.x, this.y, this.y) !== null) return;
      this.leaveGround();
    }
    const before = this.y;
    this.vy = Math.min(this.vy + GRAVITY * seconds, FASTEST);
    this.y += this.vy * seconds;
    this.top = Math.min(this.top, this.y);
    if (this.vy <= 0) return;
    const ground = this.ledgeAt(this.x, before, this.y);
    if (ground === null) return;
    this.y = ground;
    this.vy = 0;
    this.onGround = true;
    events.push(BurrowEvent.Land);
    if (this.y - this.top > DEEP) {
      this.hurt(events);
      events.push(BurrowEvent.Crash);
    }
  }

  private leaveGround(): void {
    this.onGround = false;
    this.top = this.y;
  }

  /** The height of what is under these feet between two heights, on his side of the wall. */
  private ledgeAt(x: number, from: number, to: number, toes = TOES): number | null {
    const ledge = LEDGES.find(({ side, x: middle, y, width }) => side === this.side && !(this.owl !== null && y > BREAKS && width !== ROUND) && from <= y + 0.01 && to >= y && (width === ROUND || Math.abs(asideOf(middle, x)) < width / 2 + toes));
    return ledge === undefined ? null : ledge.y;
  }

  private hurt(events: BurrowEvent[]): void {
    this.lose(1, events);
  }

  /** At the owl, if her head is inside; or else at the nearest squirrel; or else straight ahead. */
  private shoot(events: BurrowEvent[]): void {
    if (this.reload > 0) {
      events.push(BurrowEvent.Dull);
      return;
    }
    this.reload = NOSE.seconds;
    events.push(BurrowEvent.Shot);
    this.hitsOwl = false;
    const { owl } = this;
    if (owl !== null && owl.isOpen && Math.abs(asideOf(this.x, GATES[owl.gate])) < NOSE.aside) {
      this.aimAt(GATES[owl.gate], ARENA - 60);
      owl.hit();
      this.hitsOwl = true;
      events.push(owl.mood === OwlMood.Beaten ? BurrowEvent.Beaten : BurrowEvent.OwlHurt);
      if (owl.mood === OwlMood.Beaten) {
        this.squirrels = [];
        this.over = true;
      }
      return;
    }
    const away = ({ x, y }: Squirrel): number => Math.hypot(asideOf(this.x, x), y - this.y);
    const [target] = (this.side === Side.Inside ? this.squirrels : [])
      .filter(({ x, y, mood }) => mood !== Mood.Burnt && mood !== Mood.Away && Math.abs(asideOf(this.x, x)) < NOSE.aside && Math.abs(y - this.y) < NOSE.updown)
      .sort((one, other) => away(one) - away(other));
    if (target === undefined) {
      this.aim = { x: this.x + this.facing * NOSE.aside, y: this.y - ELFOS.height / 2 };
      return;
    }
    this.aimAt(target.x, target.y - 14);
    this.change(target, Mood.Burnt);
    target.vx = target.vy = 0;
  }

  private aimAt(x: number, y: number): void {
    const aside = asideOf(this.x, x);
    this.aim = { x: this.x + aside, y };
    this.facing = Math.sign(aside) || this.facing;
  }

  private change(squirrel: Squirrel, mood: Mood): void {
    squirrel.mood = mood;
    squirrel.seconds = 0;
  }

  private moveSquirrel(squirrel: Squirrel, seconds: number, events: BurrowEvent[]): void {
    squirrel.seconds += seconds;
    const aside = asideOf(squirrel.x, this.x);
    const isNear = Math.abs(aside) < SQUIRREL.aside && Math.abs(this.y - squirrel.y) < SQUIRREL.updown;
    if (squirrel.mood === Mood.Burnt) return;
    if (squirrel.mood === Mood.Away) {
      if (squirrel.seconds < SQUIRREL.back) return;
      Object.assign(squirrel, squirrel.home);
      this.change(squirrel, Mood.Waits);
      return;
    }
    if (squirrel.mood === Mood.Waits && isNear) {
      this.change(squirrel, Mood.Threatens);
      events.push(BurrowEvent.Threat);
    } else if (squirrel.mood === Mood.Threatens) {
      squirrel.facing = Math.sign(aside) || squirrel.facing;
      if (squirrel.seconds > SQUIRREL.threatens) this.leap(squirrel, aside, events);
    } else if (squirrel.mood === Mood.Runs) this.run(squirrel, aside, isNear, seconds);
    else if (squirrel.mood === Mood.Leaps) this.fly(squirrel, seconds);
    this.bite(squirrel, events);
  }

  /** To where he is now: whoever moves on is missed. */
  private leap(squirrel: Squirrel, aside: number, events: BurrowEvent[]): void {
    const { flight } = SQUIRREL;
    squirrel.vx = aside / flight;
    squirrel.vy = Math.max(-JUMP, (this.y - 10 - squirrel.y) / flight - (GRAVITY * flight) / 2);
    this.change(squirrel, Mood.Leaps);
    events.push(BurrowEvent.Leap);
  }

  private fly(squirrel: Squirrel, seconds: number): void {
    const before = squirrel.y;
    squirrel.vy = Math.min(squirrel.vy + GRAVITY * seconds, FASTEST);
    squirrel.x += squirrel.vx * seconds;
    squirrel.y += squirrel.vy * seconds;
    if (squirrel.y > this.y + SQUIRREL.lost && squirrel.home.y < squirrel.y) {
      this.change(squirrel, Mood.Away);
      return;
    }
    if (squirrel.vy <= 0) return;
    const ground = this.ledgeAt(squirrel.x, before, squirrel.y, 0);
    if (ground === null) return;
    squirrel.y = ground;
    squirrel.vx = squirrel.vy = 0;
    this.change(squirrel, Mood.Runs);
  }

  /** After him, as far as the ledge goes; then it leaps again. */
  private run(squirrel: Squirrel, aside: number, isNear: boolean, seconds: number): void {
    if (squirrel.seconds < SQUIRREL.rests) return;
    if (!isNear) {
      squirrel.vx = 0;
      return;
    }
    if (Math.abs(this.y - squirrel.y) > 12 && this.onGround) {
      squirrel.vx = 0;
      this.change(squirrel, Mood.Threatens);
      return;
    }
    squirrel.facing = Math.sign(aside) || squirrel.facing;
    const x = squirrel.x + squirrel.facing * SQUIRREL.run * seconds;
    squirrel.vx = squirrel.facing * SQUIRREL.run;
    if (this.ledgeAt(x, squirrel.y, squirrel.y, 0) !== null) squirrel.x = x;
    else this.change(squirrel, Mood.Threatens);
  }

  private bite(squirrel: Squirrel, events: BurrowEvent[]): void {
    const { x, y } = SQUIRREL.reach;
    const aside = asideOf(squirrel.x, this.x);
    if (this.safe > 0 || squirrel.mood === Mood.Away || Math.abs(aside) > x || Math.abs(this.y - ELFOS.height / 2 - (squirrel.y - 12)) > y) return;
    this.hurt(events);
    this.push(Math.sign(aside) || 1);
    squirrel.vx = -this.vx / 2;
    squirrel.vy = -PUSH.up;
    this.change(squirrel, Mood.Leaps);
  }
}
