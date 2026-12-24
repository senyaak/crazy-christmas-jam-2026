/** The rules of the climb over the smoke of the caterpillar, without a picture. */

import { BRANCH, CloudKind, CLOUDS, GROUND, PELICANS, PUFF, SKY } from './sky';

export const ELFOS = { width: 18, height: 44, start: 330 };
const RUN = 150;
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

/** A thin cloud bears him so long, and is gone so long. */
export const THIN = { bears: 1.1, gone: 2.4 };

/** How a pelican flies; `beak` is where the open beak is from his middle. */
export const PELICAN = { beyond: 90, bob: 9, beak: { x: 36, y: -5, width: 40, height: 30 } };
/** With Elfos in his beak he dives to the clearing, faster and faster. */
const DIVE = { from: 50, gains: 95, most: 330, aside: 70 };
/** So many presses open the beak; whoever rests loses some of them again. */
export const STRUGGLE = { presses: 8, tires: 1.4 };
const FREED = { up: 300, safe: 1.6 };

export enum ClimbEvent {
  Jump = 'jump',
  Land = 'land',
  /** A thin cloud has dissolved under him. */
  Gone = 'gone',
  Puff = 'puff',
  Caught = 'caught',
  Struggle = 'struggle',
  Freed = 'freed',
  /** The pelican has brought him to the clearing. */
  Dropped = 'dropped',
  Oak = 'oak',
}

export interface Cloud {
  id: number;
  kind: CloudKind;
  x: number;
  /** Its top. */
  y: number;
  width: number;
  /** How long somebody has stood on it. */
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
  way: 1 | -1;
  /** He holds Elfos. */
  holds: boolean;
  /** After he has lost him he goes up again to his height, and wants nobody. */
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
  /** The cloud he stands on; null on the ground, on the oak and in the air. */
  on: number | null = null;
  onGround = true;
  clouds: Cloud[] = CLOUDS.map(({ kind, x, y, width }, id) => ({ id, kind, x, y, width, strain: 0, gone: 0, age: 0 }));
  pelicans: Pelican[] = PELICANS.map(({ x, y, way }, id) => ({ id, x, y, way, holds: false, returns: false }));
  /** How far the beak is open, from 0 to 1. */
  struggle = 0;
  /** No pelican wants him for so long. */
  safe = 0;
  private late = 0;
  private early = 0;
  private untilPuff = 0;
  private puffs = CLOUDS.length;
  private dives = 0;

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
    if (this.isCaught) this.hang(seconds, controls, events);
    else {
      this.move(seconds, controls, events);
      this.meetPelicans(events);
    }
    if (this.onGround && this.y === BRANCH.y && this.x > BRANCH.goal) {
      this.over = true;
      events.push(ClimbEvent.Oak);
    }
    return events;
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
    cloud.strain = Math.max(0, cloud.strain + (this.on === cloud.id ? seconds : -seconds));
    if (cloud.strain < THIN.bears) return;
    cloud.strain = 0;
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
    if (this.on === null) return this.y !== BRANCH.y || this.isOver(BRANCH.from, SKY.width);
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
    else if (this.y >= GROUND) this.y = GROUND;
    else return;
    this.vy = 0;
    this.onGround = true;
    events.push(ClimbEvent.Land);
  }

  private movePelicans(seconds: number): void {
    for (const pelican of this.pelicans) {
      if (pelican.holds) continue;
      const plan = PELICANS[pelican.id];
      pelican.x += pelican.way * plan.speed * seconds;
      if (pelican.x > SKY.width + PELICAN.beyond) pelican.way = -1;
      else if (pelican.x < -PELICAN.beyond) pelican.way = 1;
      const height = plan.y + Math.sin(this.time * 2 + pelican.id) * PELICAN.bob;
      if (!pelican.returns) pelican.y = height;
      else {
        pelican.y = Math.max(height, pelican.y - 150 * seconds);
        // He gives Elfos a rest until he is out of the picture
        if (pelican.y === height && (pelican.x < 0 || pelican.x > SKY.width)) pelican.returns = false;
      }
    }
  }

  private meetPelicans(events: ClimbEvent[]): void {
    if (this.safe > 0) return;
    const { x, y, width, height } = PELICAN.beak;
    const caught = this.pelicans.find((pelican) => !pelican.returns
      && Math.abs(pelican.x + pelican.way * x - this.x) < (width + ELFOS.width) / 2
      && Math.abs(pelican.y + y - (this.y - ELFOS.height / 2)) < (height + ELFOS.height) / 2 - 8);
    if (caught === undefined) return;
    caught.holds = true;
    this.leaveGround();
    this.struggle = this.dives = 0;
    this.vx = this.vy = 0;
    events.push(ClimbEvent.Caught);
  }

  /** In the beak: down it goes, unless he struggles. */
  private hang(seconds: number, { jump }: Controls, events: ClimbEvent[]): void {
    const pelican = this.pelicans.find(({ holds }) => holds);
    if (pelican === undefined) return;
    this.dives += seconds;
    pelican.y += Math.min(DIVE.most, DIVE.from + DIVE.gains * this.dives) * seconds;
    pelican.x += pelican.way * DIVE.aside * seconds;
    if (pelican.x > SKY.width - PELICAN.beyond) pelican.way = -1;
    else if (pelican.x < PELICAN.beyond) pelican.way = 1;
    this.x = pelican.x + pelican.way * PELICAN.beak.x;
    this.y = Math.min(GROUND, pelican.y + PELICAN.beak.y + ELFOS.height / 2);
    this.facing = pelican.way;
    this.struggle = Math.max(0, this.struggle - (STRUGGLE.tires / STRUGGLE.presses) * seconds);
    if (jump) {
      this.struggle += 1 / STRUGGLE.presses;
      events.push(ClimbEvent.Struggle);
    }
    const isDown = this.y >= GROUND;
    if (this.struggle < 1 && !isDown) return;
    pelican.holds = false;
    pelican.returns = true;
    this.safe = FREED.safe;
    this.struggle = 0;
    this.early = this.late = 0;
    if (isDown) {
      this.y = GROUND;
      this.onGround = true;
      events.push(ClimbEvent.Dropped);
    } else {
      this.vy = -FREED.up;
      events.push(ClimbEvent.Freed);
    }
  }
}
