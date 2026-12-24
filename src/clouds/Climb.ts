/** The rules of the way over the smoke of the caterpillar, without a picture. */

import { BANK, BRANCH, CloudKind, CLOUDS, GROUND, PELICANS, PUFF, SKY } from './sky';

export const ELFOS = { width: 18, height: 44, start: 245 };
const RUN = 170;
const JUMP = 445;
/** Whoever lets go of the key early jumps less high. */
const CUT = 0.45;
const GRAVITY = 1150;
const FASTEST = 520;
/** So long after he has run off an edge, and before he lands, a jump still counts. */
const LATE = 0.1;
const EARLY = 0.12;
/** He stands on a cloud with so little of him. */
const TOES = 6;

/** A thin cloud bears him so long altogether, and gets smaller by this part; so long there is none until a new one comes. */
export const THIN = { bears: 1.1, gone: 4, shrinks: 0.45 };

/** How a pelican flies; `beak` is where the open beak is from his middle. Out of sight he is so far away from Elfos. */
export const PELICAN = { unseen: 520, beak: { x: 40, y: -12, width: 40, height: 26 } };
/** With a beat of his wings he goes up so high, and then sinks slowly; `beat` is the part of the time for it. */
const WAVE = { seconds: 1.4, height: 18, beat: 0.35 };
/** How far a pelican is from one beat to the next, from 0 to 1. */
export function strokeOf(time: number, id: number): number {
  return (time / WAVE.seconds + id * 0.37) % 1;
}

function heightOf(id: number, time: number): number {
  const stroke = strokeOf(time, id);
  const ease = (part: number): number => (1 - Math.cos(Math.PI * part)) / 2;
  const up = stroke < WAVE.beat ? ease(stroke / WAVE.beat) : 1 - ease((stroke - WAVE.beat) / (1 - WAVE.beat));
  return PELICANS[id].y + WAVE.height * (0.5 - up);
}

/** With Elfos in his beak he flies on to the left at his height, faster and faster, and lets go of him above the caterpillar. */
const BACK = { from: 90, gains: 130, most: 430, to: ELFOS.start + PELICAN.beak.x, safe: 4 };
/** To the left. */
const WAY = -1;
/** Whoever has fallen so deep into the fog is fetched by a pelican, who flies low over it to the beginning. */
const START = { x: ELFOS.start, y: GROUND };
const ON_BRANCH = { x: BRANCH.from + 60, y: BRANCH.y };
const FETCH = { depth: GROUND + 90, seconds: 1.4, speed: 1500, height: 130 };
/** So many presses open the beak; whoever rests loses some of them again. */
export const STRUGGLE = { presses: 8, tires: 1.4 };
const FREED = { up: 300, safe: 1.6 };

/** Whoever stays outside on the oak is struck by the owl, again and again; one hears her so long before. */
export const OWL = { first: 7, every: 4, warns: 1.2, hits: 2 };
/** So near the hollow the owl comes for him whatever he does; after the blow he gets up, and runs into the hollow. */
export const CHASE = { near: 170, rises: 0.55, speed: 250 };

export enum ClimbEvent {
  Jump = 'jump',
  Land = 'land',
  /** A thin cloud has burst under him. */
  Gone = 'gone',
  Puff = 'puff',
  Caught = 'caught',
  Struggle = 'struggle',
  Freed = 'freed',
  /** The pelican has brought him back to the beginning, or lets go of him high above it. */
  Dropped = 'dropped',
  /** He has fallen into the fog, and a pelican fetches him. */
  Lost = 'lost',
  /** He has come to the branch of the oak. */
  Branch = 'branch',
  OwlComes = 'owlComes',
  OwlStrikes = 'owlStrikes',
  /** He is in the hollow. */
  Oak = 'oak',
}

export interface Cloud {
  id: number;
  kind: CloudKind;
  x: number;
  /** Its top. */
  y: number;
  width: number;
  /** How long somebody has stood on it, all in all. */
  strain: number;
  /** How long it is still gone. */
  gone: number;
  /** How long it has been there, for smoke that has just been blown out. */
  age: number;
}

export interface Pelican {
  id: number;
  x: number;
  y: number;
  /** He holds Elfos. */
  holds: boolean;
  /** After he has lost him he wants nobody. */
  returns: boolean;
}

export interface Controls {
  run: number;
  /** Pressed just now. */
  jump: boolean;
  /** Still held. */
  held: boolean;
}

export class Climb {
  x = ELFOS.start;
  /** Of his feet. */
  y = GROUND;
  vx = 0;
  vy = 0;
  facing = 1;
  time = 0;
  over = false;
  /** The cloud he stands on; null on the bank, on the oak and in the air. */
  on: number | null = null;
  onGround = true;
  clouds: Cloud[] = CLOUDS.map(({ kind, x, y, width }, id) => ({ id, kind, x, y, width, strain: 0, gone: 0, age: 0 }));
  pelicans: Pelican[] = PELICANS.map(({ from, y }, id) => ({ id, x: from, y, holds: false, returns: false }));
  /** How far the beak is open, from 0 to 1. */
  struggle = 0;
  /** No pelican wants him for so long. */
  safe = 0;
  /** How long he has been outside on the oak. */
  exposed = 0;
  /** How long the owl has been after him before the hollow; null before that. */
  chased: number | null = null;
  private late = 0;
  private early = 0;
  private untilPuff = 0;
  private puffs = CLOUDS.length;
  /** The pelican who fetches him from the fog. */
  fetcher: Pelican | null = null;
  private fetched = { seconds: 0, x: 0 };
  /** Where a pelican brings him from the fog: as soon as he has been on the branch, back to it. */
  private home = START;
  /** So long he has been in the beak. */
  private carried = 0;

  constructor(public hp = 5) {}

  /** Whoever has been on the oak before begins there. */
  beginOnBranch(): void {
    this.home = ON_BRANCH;
    this.x = this.home.x;
    this.y = this.home.y;
  }

  get isCaught(): boolean {
    return this.pelicans.some(({ holds }) => holds);
  }

  step(seconds: number, controls: Controls): ClimbEvent[] {
    const events: ClimbEvent[] = [];
    if (this.over) return events;
    this.time += seconds;
    this.safe = Math.max(0, this.safe - seconds);
    this.moveClouds(seconds, events);
    this.movePelicans(seconds);
    if (this.chased === null && this.isNearHollow) {
      this.chased = 0;
      this.vx = 0;
      this.facing = 1;
      events.push(ClimbEvent.OwlComes);
    }
    if (this.chased !== null) {
      this.flee(this.chased, seconds, events);
      return events;
    }
    if (this.fetcher !== null) this.fetch(this.fetcher, seconds, events);
    else if (this.isCaught) this.hang(seconds, controls, events);
    else {
      this.move(seconds, controls, events);
      this.meetPelicans(events);
    }
    if (this.fetcher === null && this.y > FETCH.depth) {
      this.fetcher = { id: PELICANS.length, x: this.x, y: this.y, holds: true, returns: false };
      this.fetched = { seconds: 0, x: this.x };
      this.vx = this.vy = 0;
      events.push(ClimbEvent.Lost);
    }
    this.watch(seconds, events);
    return events;
  }

  /** How near the next blow of the owl is, from 0 to 1. */
  get danger(): number {
    const { chased, exposed } = this;
    if (chased !== null) return chased < OWL.warns ? 0.6 + (0.4 * chased) / OWL.warns : 0;
    return exposed < OWL.first ? exposed / OWL.first : ((exposed - OWL.first) % OWL.every) / OWL.every;
  }

  private get isNearHollow(): boolean {
    return this.onGround && this.on === null && this.y === BRANCH.y && this.x > BRANCH.goal - CHASE.near;
  }

  /** The keys do nothing any more. She never takes his last cell here. */
  private flee(before: number, seconds: number, events: ClimbEvent[]): void {
    const now = before + seconds;
    this.chased = now;
    if (before < OWL.warns && now >= OWL.warns) {
      this.hp = Math.max(1, this.hp - OWL.hits);
      events.push(ClimbEvent.OwlStrikes);
    }
    if (now < OWL.warns + CHASE.rises) return;
    this.vx = CHASE.speed;
    this.x = Math.min(this.x + this.vx * seconds, BRANCH.goal);
    if (this.x < BRANCH.goal) return;
    this.over = true;
    events.push(ClimbEvent.Oak);
  }

  private watch(seconds: number, events: ClimbEvent[]): void {
    const isThere = this.onGround && this.on === null && this.y === BRANCH.y;
    if (this.exposed === 0 && !isThere) return;
    if (this.exposed === 0) {
      this.home = ON_BRANCH;
      events.push(ClimbEvent.Branch);
    }
    if (this.isCaught || this.y > BRANCH.y + 250) {
      this.exposed = 0;
      return;
    }
    const before = this.exposed;
    this.exposed += seconds;
    /** How often she has done it by then. */
    const times = (at: number, first: number): number => Math.max(0, Math.floor((at - first) / OWL.every) + 1);
    const passes = (first: number): boolean => times(this.exposed, first) > times(before, first);
    if (passes(OWL.first - OWL.warns)) events.push(ClimbEvent.OwlComes);
    if (!passes(OWL.first)) return;
    this.hp = Math.max(1, this.hp - OWL.hits);
    events.push(ClimbEvent.OwlStrikes);
  }

  private fetch(pelican: Pelican, seconds: number, events: ClimbEvent[]): void {
    const { fetched, home } = this;
    fetched.seconds += seconds;
    const part = Math.min(1, fetched.seconds / (FETCH.seconds + Math.hypot(fetched.x - home.x, GROUND - home.y) / FETCH.speed));
    this.x = fetched.x + (home.x - fetched.x) * part * part * (3 - 2 * part);
    this.y = FETCH.depth + (home.y - FETCH.depth) * part - Math.sqrt(Math.sin(Math.PI * part)) * FETCH.height;
    pelican.x = this.x + PELICAN.beak.x;
    pelican.y = this.y - ELFOS.height / 2 - PELICAN.beak.y;
    this.facing = -1;
    if (part < 1) return;
    this.fetcher = null;
    this.setDown(events);
  }

  private setDown(events: ClimbEvent[]): void {
    this.y = this.home.y;
    this.facing = 1;
    this.onGround = true;
    this.on = null;
    this.safe = FREED.safe;
    events.push(ClimbEvent.Dropped);
  }

  private moveClouds(seconds: number, events: ClimbEvent[]): void {
    for (const cloud of this.clouds) {
      const before = { x: cloud.x, y: cloud.y };
      if (cloud.kind === CloudKind.Puff) {
        cloud.age += seconds;
        cloud.y -= PUFF.speed * (1 - Math.exp(-cloud.age / PUFF.slow)) * seconds;
        cloud.x = PUFF.x + PUFF.aside * (1 - Math.exp(-cloud.age / PUFF.drifts));
        cloud.width = PUFF.width * Math.min(1, 0.35 + (0.65 * cloud.age) / PUFF.grows);
      } else {
        const plan = CLOUDS[cloud.id];
        const away = Math.sin((this.time / plan.seconds) * Math.PI * 2 + cloud.id) * plan.range;
        if (cloud.kind === CloudKind.Rising) cloud.y = plan.y + away;
        else cloud.x = plan.x + away;
      }
      if (this.on === cloud.id) {
        this.x += cloud.x - before.x;
        this.y = cloud.y;
      }
      if (cloud.kind === CloudKind.Thin) this.wear(cloud, seconds, events);
    }
    this.clouds = this.clouds.filter(({ kind, y }) => kind !== CloudKind.Puff || y > PUFF.to);
    if (this.on !== null && !this.clouds.some(({ id }) => id === this.on)) this.leaveGround();
    this.untilPuff -= seconds;
    if (this.untilPuff > 0) return;
    this.untilPuff += PUFF.every;
    this.clouds.push({ id: this.puffs, kind: CloudKind.Puff, x: PUFF.x, y: PUFF.from, width: 0, strain: 0, gone: 0, age: 0 });
    this.puffs += 1;
    events.push(ClimbEvent.Puff);
  }

  private wear(cloud: Cloud, seconds: number, events: ClimbEvent[]): void {
    if (cloud.gone > 0) {
      cloud.gone = Math.max(0, cloud.gone - seconds);
      return;
    }
    if (this.on !== cloud.id) return;
    cloud.strain += seconds;
    cloud.width = CLOUDS[cloud.id].width * (1 - (THIN.shrinks * cloud.strain) / THIN.bears);
    if (cloud.strain < THIN.bears) return;
    cloud.strain = 0;
    cloud.width = CLOUDS[cloud.id].width;
    cloud.gone = THIN.gone;
    this.leaveGround();
    events.push(ClimbEvent.Gone);
  }

  private leaveGround(): void {
    this.on = null;
    this.onGround = false;
  }

  private move(seconds: number, { run, jump, held }: Controls, events: ClimbEvent[]): void {
    this.vx = run * RUN;
    if (run !== 0) this.facing = Math.sign(run);
    this.late = this.onGround ? LATE : this.late - seconds;
    this.early = jump ? EARLY : this.early - seconds;
    if (this.early > 0 && this.late > 0) {
      this.vy = -JUMP;
      this.early = this.late = 0;
      this.leaveGround();
      events.push(ClimbEvent.Jump);
    }
    if (!held && this.vy < -JUMP * CUT) this.vy = -JUMP * CUT;
    this.x = Math.min(Math.max(this.x + this.vx * seconds, ELFOS.width / 2), SKY.width - ELFOS.width / 2);
    if (this.onGround) {
      if (this.isBorne()) return;
      this.leaveGround();
    }
    const before = this.y;
    this.vy = Math.min(this.vy + GRAVITY * seconds, FASTEST);
    this.y += this.vy * seconds;
    if (this.vy > 0) this.land(before, seconds, events);
  }

  private isOver(from: number, to: number): boolean {
    return this.x > from - TOES && this.x < to + TOES;
  }

  private isBorne(): boolean {
    if (this.on === null) return this.y === BRANCH.y ? this.isOver(BRANCH.from, SKY.width) : this.isOver(0, BANK);
    return this.clouds.some((cloud) => cloud.id === this.on && this.isOver(cloud.x - cloud.width / 2, cloud.x + cloud.width / 2));
  }

  /** Clouds hold him only from above. */
  private land(before: number, seconds: number, events: ClimbEvent[]): void {
    /** A cloud that rises comes towards him. */
    const slack = 1 + 60 * seconds;
    const cloud = this.clouds.find(({ x, y, width, gone }) => gone === 0 && before <= y + slack && this.y >= y && this.isOver(x - width / 2, x + width / 2));
    if (cloud !== undefined) {
      this.on = cloud.id;
      this.y = cloud.y;
    } else if (before <= BRANCH.y && this.y >= BRANCH.y && this.isOver(BRANCH.from, SKY.width)) this.y = BRANCH.y;
    else if (before <= GROUND && this.y >= GROUND && this.isOver(0, BANK)) this.y = GROUND;
    else return;
    this.vy = 0;
    this.onGround = true;
    events.push(ClimbEvent.Land);
  }

  private movePelicans(seconds: number): void {
    const isFar = (x: number): boolean => Math.abs(x - this.x) > PELICAN.unseen;
    for (const pelican of this.pelicans) {
      if (pelican.holds) continue;
      const plan = PELICANS[pelican.id];
      pelican.x += WAY * plan.speed * seconds;
      pelican.y = heightOf(pelican.id, this.time);
      if (!isFar(pelican.x)) continue;
      // Nobody sees that he begins anew
      pelican.returns = false;
      if (pelican.x < plan.to && isFar(plan.from)) pelican.x = plan.from;
    }
  }

  private meetPelicans(events: ClimbEvent[]): void {
    if (this.safe > 0) return;
    const { x, y, width, height } = PELICAN.beak;
    const caught = this.pelicans.find((pelican) => !pelican.returns
      && Math.abs(pelican.x + WAY * x - this.x) < (width + ELFOS.width) / 2
      && Math.abs(pelican.y + y - (this.y - ELFOS.height / 2)) < (height + ELFOS.height) / 2 - 8);
    if (caught === undefined) return;
    caught.holds = true;
    this.leaveGround();
    this.struggle = 0;
    this.carried = 0;
    this.vx = this.vy = 0;
    events.push(ClimbEvent.Caught);
  }

  /** In the beak: back it goes, unless he struggles. */
  private hang(seconds: number, { jump }: Controls, events: ClimbEvent[]): void {
    const pelican = this.pelicans.find(({ holds }) => holds);
    if (pelican === undefined) return;
    this.carried += seconds;
    pelican.x += WAY * Math.min(BACK.most, BACK.from + BACK.gains * this.carried) * seconds;
    pelican.y = heightOf(pelican.id, this.time);
    this.x = pelican.x + WAY * PELICAN.beak.x;
    this.y = pelican.y + PELICAN.beak.y + ELFOS.height / 2;
    this.facing = WAY;
    this.struggle = Math.max(0, this.struggle - (STRUGGLE.tires / STRUGGLE.presses) * seconds);
    if (jump) {
      this.struggle += 1 / STRUGGLE.presses;
      events.push(ClimbEvent.Struggle);
    }
    const isBack = pelican.x <= BACK.to;
    if (this.struggle < 1 && !isBack) return;
    pelican.holds = false;
    pelican.returns = true;
    this.safe = isBack ? BACK.safe : FREED.safe;
    this.struggle = 0;
    this.early = this.late = 0;
    this.vy = isBack ? 0 : -FREED.up;
    events.push(isBack ? ClimbEvent.Dropped : ClimbEvent.Freed);
  }
}
