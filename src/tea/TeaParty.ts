/** The rules of the tea party, without a picture: Elfos runs and jumps over the tables, and throws dishes at whom he meets. */

import type { Health } from '../health';
import { type Box, type Branch, Critter, Dish, FLAME, Furniture, gapsOf, type Layout, type Span, SPLINTERS, TABLE_TOP, TEA_PARTY, viewTop } from './layout';

export const ELFOS = { width: 18, height: 44, start: 90 };
export const RUN = 150;
/** On the cheese he can hardly lift his feet. */
const STICKY = { run: 0.45, jump: 0.8 };
const JUMP = 400;
const GRAVITY = 1150;
/** So long after he has run off an edge, and before he lands, a jump still counts. */
const LATE = 0.09;
const EARLY = 0.12;
const SAFE = 1.8;
/** What throws him back when he is hurt. */
const RECOIL = { x: 130, y: 220, seconds: 0.25 };
/** What is below this is gone. */
const DEEP = 430;

const DISH_SIZE: Record<Dish, number> = { [Dish.Cup]: 20, [Dish.Plate]: 20, [Dish.Head]: 34 };
/** Dishes that stand about, a cup without its handle: he cannot run through them, but stand on them. The head he can. */
const IN_THE_WAY: Record<Dish, { width: number; height: number } | null> = { [Dish.Cup]: { width: 28, height: 20 }, [Dish.Plate]: { width: 34, height: 8 }, [Dish.Head]: null };
/** So high a squirrel gets without a hop: onto a plate. */
const CLIMBS = 9;
/** Whoever has come into a thing from below is pushed out so fast. */
const PUSH = 180;
const ACORN = { width: 22, height: 24 };
const REACH = 30;
const THROW: Record<Dish, { x: number; y: number; gravity: number }> = { [Dish.Cup]: { x: 380, y: 0, gravity: 0 }, [Dish.Plate]: { x: 430, y: 0, gravity: 0 }, [Dish.Head]: { x: 360, y: 200, gravity: 620 } };
const THROW_UP = { speed: 520, gravity: 700 };
/** What is thrown flies no further than the picture is wide. */
const FAR = 560;

const SQUIRREL = { width: 32, height: 26, run: 80, hop: 260, every: 2 };
export const CHIPMUNK = { width: 22, height: 34, first: 1.2, every: 3.8, reach: 170 };
const NUT = { size: 9, seconds: 0.95, gravity: 620 };
const BEE = { width: 28, height: 22, fly: 130, dive: 205, height0: 96, turns: 60 };
/** What strikes a cup or a plate flies off like this. */
const BOUNCE = { x: 90, y: 190 };
/** The plate over his head, from his feet. */
const SHIELD = { width: 42, height: 16, foot: 38 };
/** A squirrel hops only where nothing stands so near, and knows the floor under a thing of that height. */
const HOPS = { clear: 90, over: 56 };
/** The bones reach so high; so long a dry branch holds him, and so long it takes to grow again. */
const BONES_HEIGHT = 14;
const BRITTLE = { holds: 0.6, grows: 3 };
/** The splinters throw him up, high enough to get out, and leave him alone only for a moment. */
const PRICKED = { y: 340, safe: 1 };
/** They wake up when Elfos is so near. */
const WAKES = 430;
/** So far behind him nobody matters any more. */
const BEHIND = 420;

export interface Random {
  /** A number between the two. */
  realInRange(min: number, max: number): number;
}

export interface Controls {
  /** -1 to the left, 1 to the right. */
  run: number;
  /** Looks up: he throws upwards. */
  up: boolean;
  /** Pressed since the last step: down from a branch. */
  down: boolean;
  /** Held: he hides under the cup he carries. */
  hide: boolean;
  /** Pressed since the last step. */
  jump: boolean;
  use: boolean;
}

export enum TeaEvent {
  Jump = 'jump',
  Take = 'take',
  Throw = 'throw',
  Break = 'break',
  Hit = 'hit',
  Hurt = 'hurt',
  Scald = 'scald',
  /** Down between two pieces of the table, onto the splinters. */
  Fall = 'fall',
  Bee = 'bee',
  Dive = 'dive',
  Nut = 'nut',
  /** A dry branch gives way, and is off. */
  Crack = 'crack',
  Snap = 'snap',
  /** Under the cup, and what strikes it there. */
  Hide = 'hide',
  Clink = 'clink',
  /** An acorn has given him back a cell. */
  Heal = 'heal',
  /** The golden one, to be kept. */
  Golden = 'golden',
  Dead = 'dead',
  Goal = 'goal',
  /** The host throws a mug, or his head. */
  Mug = 'mug',
  HeadOff = 'headOff',
  /** His head gets hot before he throws it. */
  Boil = 'boil',
  /** What flies out of the eye of his head after Elfos, and its end. */
  Glare = 'glare',
  Fizzle = 'fizzle',
  /** His own head has hit him. */
  HostHit = 'hostHit',
  HostDown = 'hostDown',
}

export interface Lying {
  id: number;
  dish: Dish;
  x: number;
  y: number;
}

export interface Flying extends Lying {
  vx: number;
  vy: number;
  from: number;
}

export enum FoeKind {
  Squirrel = 'squirrel',
  Chipmunk = 'chipmunk',
  Bee = 'bee',
}

export interface Foe {
  id: number;
  kind: FoeKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  awake: boolean;
  /** Until it hops, throws or dives. */
  wait: number;
  diving: boolean;
}

export interface Nut {
  id: number;
  /** It has bounced off, and falls down past everything. */
  spent: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface Acorn {
  id: number;
  x: number;
  y: number;
}

export interface Bough extends Branch {
  id: number;
  /** So long he has stood on it, if it is dry. */
  strain: number;
  /** Until it has grown again; 0 when it is there. */
  gone: number;
}

const FOE_SIZE: Record<FoeKind, { width: number; height: number }> = { [FoeKind.Squirrel]: SQUIRREL, [FoeKind.Chipmunk]: CHIPMUNK, [FoeKind.Bee]: BEE };

const within = (x: number, spans: readonly Span[]): boolean => spans.some(({ from, to }) => x >= from && x <= to);

export function overlap(a: Box, b: Box): boolean {
  return Math.abs(a.x - b.x) < (a.width + b.width) / 2 && a.y > b.y - b.height && b.y > a.y - a.height;
}

/** What stands in the way: the big things, and the dishes that nobody has taken yet. */
export function solidsOf({ solids }: Layout, lying: readonly Pick<Lying, 'dish' | 'x' | 'y'>[]): Box[] {
  return [...solids, ...lying.flatMap(({ dish, x, y }) => {
    const size = IN_THE_WAY[dish];
    return size === null ? [] : [{ x, y, ...size }];
  })];
}

/** The height of what is under the feet: a table, a thing on it, a branch, or the splinters in a gap; `null` beyond the tables. */
export function groundAt(tables: readonly Span[], solids: readonly Box[], boughs: readonly Pick<Bough, 'from' | 'to' | 'y' | 'gone'>[], x: number, y: number, width: number): number | null {
  const under = solids.filter((solid) => Math.abs(solid.x - x) < (solid.width + width) / 2 && y <= solid.y - solid.height + 1).map((solid) => solid.y - solid.height);
  under.push(...boughs.filter((bough) => bough.gone === 0 && y <= bough.y + 1 && x + width / 3 > bough.from && x - width / 3 < bough.to).map((bough) => bough.y));
  if (under.length > 0) return Math.min(...under);
  if (tables.some(({ from, to }) => x + width / 3 > from && x - width / 3 < to)) return TABLE_TOP;
  return within(x, gapsOf(tables)) ? SPLINTERS : null;
}

export class TeaParty {
  x = ELFOS.start;
  /** The height of his feet in the picture. */
  y = TABLE_TOP;
  vy = 0;
  facing = 1;
  running = false;
  /** He sits under a cup, and nobody can hurt him. */
  hidden = false;
  hp: number;
  carries: Lying | null = null;
  lying: Lying[] = [];
  flying: Flying[] = [];
  foes: Foe[] = [];
  nuts: Nut[] = [];
  acorns: Acorn[] = [];
  golden: Acorn | null = null;
  boughs: Bough[] = [];
  private ids = 0;
  private safe = 0;
  private recoil = 0;
  private recoilTo = 0;
  private sinceGround = 0;
  private sinceJump = Number.POSITIVE_INFINITY;
  private untilBee: number;
  private readonly gaps: readonly Span[];

  constructor(protected readonly random: Random, private readonly health: Health, protected readonly layout = TEA_PARTY) {
    this.hp = health.full;
    this.untilBee = layout.bees.first;
    this.gaps = gapsOf(layout.tables);
    this.boughs = layout.branches.map((branch) => ({ ...branch, id: this.nextId(), strain: 0, gone: 0 }));
    this.lying = layout.dishes.map(({ dish, x, y }) => ({ id: this.nextId(), dish, x, y }));
    this.acorns = layout.acorns.map(({ x, y }) => ({ id: this.nextId(), x, y }));
    if (layout.golden !== null) this.golden = { id: this.nextId(), ...layout.golden };
    this.foes = layout.critters.map(({ critter, x, y }) => ({
      id: this.nextId(), kind: critter === Critter.Squirrel ? FoeKind.Squirrel : FoeKind.Chipmunk, x, y, vx: 0, vy: 0, awake: false, wait: CHIPMUNK.first, diving: false,
    }));
  }

  get fullHp(): number {
    return this.health.full;
  }

  get isSafe(): boolean {
    return this.safe > 0;
  }

  /** What he would land on; `null` over a gap. */
  get groundUnder(): number | null {
    return this.groundAt(this.x, this.y, ELFOS.width);
  }

  get groundBelow(): number {
    const ground = this.groundUnder;
    return ground === null ? TABLE_TOP : ground;
  }

  get onGround(): boolean {
    return this.sinceGround === 0;
  }

  step(seconds: number, controls: Controls): TeaEvent[] {
    const events: TeaEvent[] = [];
    const { layout } = this;
    this.safe = Math.max(0, this.safe - seconds);
    this.recoil = Math.max(0, this.recoil - seconds);
    this.crouch(controls.hide, events);
    this.move(seconds, this.hidden ? { ...controls, run: 0, jump: false, down: false } : controls, events);
    this.bend(seconds, events);
    if (controls.use && !this.hidden) this.use(controls, events);
    this.moveDishes(seconds, events);
    this.moveFoes(seconds, events);
    this.moveNuts(seconds, events);
    this.meet(events);
    this.eat(events);
    if (this.hp <= 0) events.push(TeaEvent.Dead);
    else if (layout.goal !== null && this.x >= layout.goal) events.push(TeaEvent.Goal);
    return events;
  }

  private get solids(): Box[] {
    return solidsOf(this.layout, this.lying);
  }

  protected get box(): Box {
    return { x: this.x, y: this.y, width: ELFOS.width, height: ELFOS.height };
  }

  protected nextId(): number {
    this.ids += 1;
    return this.ids;
  }

  /** The cup goes over him as long as he wants it, and only where he stands. */
  private crouch(wants: boolean, events: TeaEvent[]): void {
    const before = this.hidden;
    this.hidden = wants && this.carries !== null && this.carries.dish === Dish.Cup && this.onGround && this.recoil === 0;
    if (this.hidden && !before) events.push(TeaEvent.Hide);
  }

  protected groundAt(x: number, y: number, width: number): number | null {
    return groundAt(this.layout.tables, this.solids, this.boughs, x, y, width);
  }

  /** The branch at that height, there, or under the plate at that height. */
  private boughAt(x: number, y: number, over = CLIMBS): Bough | undefined {
    return this.boughs.find((bough) => bough.gone === 0 && bough.y >= y && bough.y < y + over && x >= bough.from - 6 && x <= bough.to + 6);
  }

  /** The dry branches bend under him, break off, and grow again. */
  private bend(seconds: number, events: TeaEvent[]): void {
    const under = this.onGround ? this.boughAt(this.x, this.y) : undefined;
    for (const bough of this.boughs) {
      bough.gone = Math.max(0, bough.gone - seconds);
      if (!bough.brittle) continue;
      if (bough !== under && bough.strain === 0) continue;
      if (bough.strain === 0) events.push(TeaEvent.Crack);
      bough.strain += seconds;
      if (bough.strain < BRITTLE.holds) continue;
      bough.strain = 0;
      bough.gone = BRITTLE.grows;
      events.push(TeaEvent.Snap);
    }
  }

  private move(seconds: number, { run, jump, down }: Controls, events: TeaEvent[]): void {
    const sticks = this.onGround && this.y === TABLE_TOP && within(this.x, this.layout.cheeses);
    if (run !== 0) this.facing = run;
    this.running = run !== 0 && this.recoil === 0;
    const vx = this.recoil > 0 ? this.recoilTo * RECOIL.x : run * RUN * (sticks ? STICKY.run : 1);
    this.x = Math.min(Math.max(this.besideSolids(this.x + vx * seconds, seconds), ELFOS.width), this.layout.width - ELFOS.width);

    this.sinceJump = jump ? 0 : this.sinceJump + seconds;
    if (this.sinceJump <= EARLY && this.sinceGround <= LATE) {
      this.vy = -JUMP * (sticks ? STICKY.jump : 1);
      this.sinceJump = Number.POSITIVE_INFINITY;
      this.sinceGround = LATE + seconds;
      events.push(TeaEvent.Jump);
    }
    // A little lower the branch is above his feet, and holds him no more
    const holdsCup = this.carries !== null && this.carries.dish === Dish.Cup;
    const bough = this.boughAt(this.x, this.y);
    if (down && !holdsCup && this.onGround && bough !== undefined) {
      this.y = bough.y + 3;
      this.sinceGround = LATE + seconds;
    }
    const before = this.y;
    this.vy += GRAVITY * seconds;
    this.y += this.vy * seconds;
    const ground = this.groundAt(this.x, before, ELFOS.width);
    if (this.vy >= 0 && ground !== null && before <= ground + 1 && this.y >= ground) {
      this.y = ground;
      this.vy = 0;
      this.sinceGround = 0;
    } else this.sinceGround += seconds;
  }

  private besideSolids(x: number, seconds: number): number {
    // Down in a gap the broken ends of the table are walls
    const gap = this.y > TABLE_TOP + 1 ? this.gaps.find(({ from, to }) => this.x > from - ELFOS.width && this.x < to + ELFOS.width) : undefined;
    if (gap !== undefined) return Math.min(Math.max(x, gap.from + ELFOS.width / 2), gap.to - ELFOS.width / 2);
    for (const solid of this.solids) {
      const near = (solid.width + ELFOS.width) / 2;
      if (this.y <= solid.y - solid.height + 1 || this.y - ELFOS.height >= solid.y || Math.abs(x - solid.x) >= near) continue;
      const way = this.x < solid.x ? -1 : 1;
      const inside = near - Math.abs(this.x - solid.x);
      return inside <= 0 ? solid.x + way * near : this.x + way * Math.min(inside, PUSH * seconds);
    }
    return x;
  }

  private use({ up }: Controls, events: TeaEvent[]): void {
    const { carries } = this;
    if (carries === null) {
      const near = this.lying.filter(({ x, y }) => Math.abs(x - this.x) < REACH && Math.abs(y - this.y) < REACH);
      if (near.length === 0) return;
      const taken = near.reduce((a, b) => (Math.abs(a.x - this.x) <= Math.abs(b.x - this.x) ? a : b));
      this.lying = this.lying.filter((dish) => dish !== taken);
      this.carries = taken;
      events.push(TeaEvent.Take);
      return;
    }
    const how = THROW[carries.dish];
    const start = { id: this.nextId(), dish: carries.dish, from: this.x };
    // Straight ahead they fly at the height of his chest, where the squirrels are lower than he is
    if (up) this.flying.push({ ...start, x: this.x, y: this.y - ELFOS.height, vx: 0, vy: -THROW_UP.speed });
    else this.flying.push({ ...start, x: this.x + this.facing * 14, y: this.y - 8, vx: this.facing * how.x, vy: -how.y });
    this.carries = null;
    events.push(TeaEvent.Throw);
  }

  private moveDishes(seconds: number, events: TeaEvent[]): void {
    this.flying = this.flying.filter((dish) => {
      const gravity = dish.vx === 0 ? THROW_UP.gravity : THROW[dish.dish].gravity;
      dish.vy += gravity * seconds;
      dish.x += dish.vx * seconds;
      dish.y += dish.vy * seconds;
      const box = { x: dish.x, y: dish.y, width: DISH_SIZE[dish.dish], height: DISH_SIZE[dish.dish] };
      const hit = this.foes.find((foe) => overlap(box, { x: foe.x, y: foe.y, ...FOE_SIZE[foe.kind] }));
      if (hit !== undefined) {
        this.knockDown(box, events);
        // A head is too heavy for them to stop it
        if (dish.dish !== Dish.Head) return false;
      }
      const ground = this.groundAt(dish.x, dish.y - 12, 4);
      const broken = this.layout.solids.some((solid) => overlap(box, solid)) || (dish.vy > 0 && ground !== null && dish.y >= ground);
      const gone = broken || dish.y >= DEEP || Math.abs(dish.x - dish.from) >= FAR;
      if (gone && !this.isOver(dish) && broken) events.push(TeaEvent.Break);
      return !gone;
    });
  }

  /** What was thrown has come to its end; tells whether it stays whole. */
  protected isOver(_dish: Flying): boolean {
    return false;
  }

  /** Whoever is in the way there is gone. */
  protected knockDown(box: Box, events: TeaEvent[]): void {
    const left = this.foes.filter((foe) => !overlap(box, { x: foe.x, y: foe.y, ...FOE_SIZE[foe.kind] }));
    if (left.length < this.foes.length) events.push(TeaEvent.Hit);
    this.foes = left;
  }

  private moveFoes(seconds: number, events: TeaEvent[]): void {
    this.untilBee -= seconds;
    if (this.untilBee <= 0 && (this.layout.goal === null || this.x < this.layout.goal - 200)) {
      this.untilBee = this.random.realInRange(this.layout.bees.from, this.layout.bees.to);
      this.foes.push({ id: this.nextId(), kind: FoeKind.Bee, x: this.x + 400, y: viewTop(this.y) + BEE.height0, vx: -BEE.fly, vy: 0, awake: true, wait: this.random.realInRange(1.4, 2.6), diving: false });
      events.push(TeaEvent.Bee);
    }
    for (const foe of this.foes) {
      if (!foe.awake && foe.x - this.x < WAKES) foe.awake = true;
      if (!foe.awake) continue;
      foe.wait -= seconds;
      if (foe.kind === FoeKind.Squirrel) this.runSquirrel(foe, seconds);
      else if (foe.kind === FoeKind.Chipmunk) this.throwNut(foe, events);
      else this.flyBee(foe, seconds, events);
    }
    this.foes = this.foes.filter((foe) => foe.x > this.x - BEHIND && foe.y < DEEP && (foe.kind !== FoeKind.Bee || foe.y > viewTop(this.y) - 40));
  }

  private runSquirrel(foe: Foe, seconds: number): void {
    if (foe.vx === 0) foe.vx = foe.x < this.x ? SQUIRREL.run : -SQUIRREL.run;
    const ground = this.groundAt(foe.x, foe.y - CLIMBS, SQUIRREL.width);
    const stands = ground !== null && foe.y >= ground && foe.vy >= 0;
    if (stands) {
      foe.y = ground;
      foe.vy = 0;
      const ahead = foe.x + Math.sign(foe.vx) * 34;
      const bough = this.boughAt(foe.x, foe.y, HOPS.over);
      const floor = bough === undefined ? this.layout.tables : [bough];
      const blocked = this.solids.some((solid) => Math.abs(solid.x - ahead) < solid.width / 2 && foe.y > solid.y - solid.height + CLIMBS && foe.y <= solid.y + 1);
      const pricks = bough === undefined && within(ahead, this.layout.bones) && !within(foe.x, this.layout.bones);
      // It turns round at a gap, before a big thing or the bones, and hops now and then
      if (blocked || pricks || !within(ahead, floor)) foe.vx = -foe.vx;
      else if (foe.wait <= 0 && within(foe.x + Math.sign(foe.vx) * 80, floor) && this.isClear(foe)) {
        foe.wait = SQUIRREL.every;
        foe.vy = -SQUIRREL.hop;
      }
    } else foe.vy += GRAVITY * seconds;
    const before = foe.y;
    foe.x += foe.vx * seconds;
    foe.y += foe.vy * seconds;
    const landing = this.groundAt(foe.x, before - CLIMBS, SQUIRREL.width);
    if (foe.vy >= 0 && landing !== null && foe.y > landing) foe.y = landing;
  }

  /** Nothing before it that it could come down on. */
  private isClear({ x, y, vx }: Foe): boolean {
    return !this.solids.some((solid) => {
      const ahead = (solid.x - x) * Math.sign(vx);
      return solid.height > CLIMBS && Math.abs(solid.y - y) < HOPS.over && ahead > 0 && ahead - solid.width / 2 < HOPS.clear;
    });
  }

  /** The nut comes down where Elfos stands now. */
  private throwNut(foe: Foe, events: TeaEvent[]): void {
    if (foe.wait > 0 || foe.x < this.x - 200 || Math.abs(foe.y - this.y) > CHIPMUNK.reach) return;
    foe.wait = CHIPMUNK.every;
    const y = foe.y - CHIPMUNK.height;
    this.nuts.push({ id: this.nextId(), spent: false, x: foe.x, y, vx: (this.x - foe.x) / NUT.seconds, vy: (this.y - 20 - y) / NUT.seconds - (NUT.gravity * NUT.seconds) / 2 });
    events.push(TeaEvent.Nut);
  }

  /** Level from the right; then all at once down to where Elfos stands, and up again. */
  private flyBee(foe: Foe, seconds: number, events: TeaEvent[]): void {
    if (!foe.diving && foe.vy === 0 && foe.wait <= 0) {
      const [dx, dy] = [this.x - foe.x, this.y - 20 - foe.y];
      const away = Math.hypot(dx, dy);
      foe.vx = (dx / away) * BEE.dive;
      foe.vy = (dy / away) * BEE.dive;
      foe.diving = true;
      events.push(TeaEvent.Dive);
    }
    if (foe.diving && foe.y >= Math.min(TABLE_TOP - 12, this.y + BEE.turns)) {
      foe.diving = false;
      foe.vy = -BEE.fly;
    }
    foe.x += foe.vx * seconds;
    foe.y += foe.vy * seconds;
  }

  private moveNuts(seconds: number, events: TeaEvent[]): void {
    this.nuts = this.nuts.filter((nut) => {
      nut.vy += NUT.gravity * seconds;
      nut.x += nut.vx * seconds;
      nut.y += nut.vy * seconds;
      if (nut.spent) return nut.y < DEEP;
      const box = { x: nut.x, y: nut.y, width: NUT.size, height: NUT.size };
      if (this.isCovered(box, nut.vy)) {
        nut.spent = true;
        nut.vx = (nut.x < this.x ? -1 : 1) * BOUNCE.x;
        nut.vy = -BOUNCE.y;
        events.push(TeaEvent.Clink);
        return true;
      }
      if (this.safe === 0 && overlap(this.box, box)) {
        this.hurt(nut.x, events, TeaEvent.Hurt);
        return false;
      }
      const ground = this.groundAt(nut.x, nut.y - 10, 4);
      return nut.y < DEEP && (ground === null || nut.vy < 0 || nut.y < ground);
    });
  }

  private heal(): void {
    this.hp = Math.min(this.hp + 1, this.health.full);
  }

  private eat(events: TeaEvent[]): void {
    if (this.hp <= 0) return;
    if (this.golden !== null && overlap(this.box, { ...this.golden, ...ACORN })) {
      this.golden = null;
      if (this.health.grows) this.health.full += 1;
      this.heal();
      events.push(TeaEvent.Golden);
    }
    const acorn = this.acorns.find(({ x, y }) => overlap(this.box, { x, y, ...ACORN }));
    if (acorn === undefined) return;
    this.acorns = this.acorns.filter((one) => one !== acorn);
    this.heal();
    events.push(TeaEvent.Heal);
  }

  /** Under the cup he is covered on all sides; the plate over his head keeps off what comes from above. */
  private isCovered(box: Box, vy: number): boolean {
    if (this.hidden) return overlap(this.box, box);
    const { carries } = this;
    return carries !== null && carries.dish === Dish.Plate && vy > 0 && overlap({ x: this.x, y: this.y - SHIELD.foot, width: SHIELD.width, height: SHIELD.height }, box);
  }

  private meet(events: TeaEvent[]): void {
    for (const foe of this.foes) {
      if (this.isCovered({ x: foe.x, y: foe.y, ...FOE_SIZE[foe.kind] }, foe.vy)) this.bounce(foe, events);
    }
    if (this.safe > 0) return;
    if (this.onGround && this.y === SPLINTERS) {
      this.vy = -PRICKED.y;
      this.sinceGround = LATE + 1;
      this.lose(events, TeaEvent.Fall, PRICKED.safe);
      return;
    }
    const flame = this.layout.solids.find(({ kind, x, y, width, height }) => kind === Furniture.Candle && overlap(this.box, { x, y: y - height, width: width - 4, height: FLAME }));
    if (flame !== undefined) {
      this.hurt(flame.x, events, TeaEvent.Scald);
      return;
    }
    const foe = this.foes.find((one) => overlap(this.box, { x: one.x, y: one.y, width: FOE_SIZE[one.kind].width - 8, height: FOE_SIZE[one.kind].height - 6 }));
    if (foe !== undefined && !this.hidden) this.hurt(foe.x, events, TeaEvent.Hurt);
    else if (this.onGround && this.y === TABLE_TOP && within(this.x, this.layout.puddles)) this.hurt(this.x + this.facing, events, TeaEvent.Scald);
    else if (this.y > TABLE_TOP - BONES_HEIGHT && this.y <= TABLE_TOP && this.layout.bones.some(({ from, to }) => this.x > from - 4 && this.x < to + 4)) this.hurt(this.x + this.facing, events, TeaEvent.Hurt);
  }

  /** A bee flies off, a squirrel runs back where it has come from. */
  private bounce(foe: Foe, events: TeaEvent[]): void {
    const away = foe.x < this.x ? -1 : 1;
    if (foe.kind === FoeKind.Squirrel) {
      if (foe.vx * away >= 0) return;
      foe.vx = away * SQUIRREL.run;
    } else if (foe.diving) {
      foe.diving = false;
      foe.vx = away * BEE.fly;
      foe.vy = -BEE.fly;
    } else return;
    events.push(TeaEvent.Clink);
  }

  protected hurt(from: number, events: TeaEvent[], how: TeaEvent): void {
    this.recoil = RECOIL.seconds;
    this.recoilTo = from < this.x ? 1 : -1;
    this.vy = -RECOIL.y;
    this.sinceGround = LATE + 1;
    this.lose(events, how);
  }

  private lose(events: TeaEvent[], how: TeaEvent, safe = SAFE): void {
    this.hp -= 1;
    this.safe = safe;
    events.push(how);
  }
}

