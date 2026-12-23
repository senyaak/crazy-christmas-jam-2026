/** The rules of the tea party, without a picture: Elfos runs and jumps over the tables, and throws dishes at whom he meets. */

import { FULL_HP } from '../health';
import { type Box, Critter, Dish, type Layout, type Span, TABLE_TOP, TEA_PARTY } from './layout';

const ELFOS = { width: 18, height: 44, start: 90 };
const RUN = 150;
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
/** Below this he has fallen off the table. */
const DEEP = 430;

const DISH_SIZE: Record<Dish, number> = { [Dish.Cup]: 20, [Dish.Plate]: 20, [Dish.Head]: 34 };
const REACH = 30;
const THROW: Record<Dish, { x: number; y: number; gravity: number }> = { [Dish.Cup]: { x: 330, y: 170, gravity: 700 }, [Dish.Plate]: { x: 430, y: 0, gravity: 0 }, [Dish.Head]: { x: 360, y: 200, gravity: 620 } };
const THROW_UP = 520;
/** What is thrown flies no further than the picture is wide. */
const FAR = 560;

const SQUIRREL = { width: 32, height: 26, run: 80, hop: 260, every: 2 };
const CHIPMUNK = { width: 22, height: 34, first: 1.2, every: 3.8 };
const NUT = { size: 9, seconds: 0.95, gravity: 620 };
const BEE = { width: 28, height: 22, fly: 130, dive: 205, height0: 96 };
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
  Fall = 'fall',
  Bee = 'bee',
  Dive = 'dive',
  Nut = 'nut',
  Dead = 'dead',
  Goal = 'goal',
  /** The host throws a mug, or his head. */
  Mug = 'mug',
  HeadOff = 'headOff',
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
  x: number;
  y: number;
  vx: number;
  vy: number;
}

const FOE_SIZE: Record<FoeKind, { width: number; height: number }> = { [FoeKind.Squirrel]: SQUIRREL, [FoeKind.Chipmunk]: CHIPMUNK, [FoeKind.Bee]: BEE };

const within = (x: number, spans: readonly Span[]): boolean => spans.some(({ from, to }) => x >= from && x <= to);

export function overlap(a: Box, b: Box): boolean {
  return Math.abs(a.x - b.x) < (a.width + b.width) / 2 && a.y > b.y - b.height && b.y > a.y - a.height;
}

/** The height of what is under the feet: a table, or a thing on it; `null` over a gap. */
function groundAt({ solids, tables }: Layout, x: number, y: number, width: number): number | null {
  const under = solids.filter((solid) => Math.abs(solid.x - x) < (solid.width + width) / 2 && y <= solid.y - solid.height + 1).map((solid) => solid.y - solid.height);
  if (under.length > 0) return Math.min(...under);
  return tables.some(({ from, to }) => x + width / 3 > from && x - width / 3 < to) ? TABLE_TOP : null;
}

export class TeaParty {
  x = ELFOS.start;
  /** The height of his feet in the picture. */
  y = TABLE_TOP;
  vy = 0;
  facing = 1;
  running = false;
  hp = FULL_HP;
  carries: Lying | null = null;
  lying: Lying[] = [];
  flying: Flying[] = [];
  foes: Foe[] = [];
  nuts: Nut[] = [];
  private ids = 0;
  private safe = 0;
  private recoil = 0;
  private recoilTo = 0;
  private sinceGround = 0;
  private sinceJump = Number.POSITIVE_INFINITY;
  private untilBee: number;

  constructor(protected readonly random: Random, protected readonly layout = TEA_PARTY) {
    this.untilBee = layout.bees.first;
    this.lying = layout.dishes.map(({ dish, x }) => ({ id: this.nextId(), dish, x, y: TABLE_TOP }));
    this.foes = layout.critters.map(({ critter, x }) => ({
      id: this.nextId(), kind: critter === Critter.Squirrel ? FoeKind.Squirrel : FoeKind.Chipmunk, x, y: TABLE_TOP, vx: 0, vy: 0, awake: false, wait: CHIPMUNK.first, diving: false,
    }));
  }

  get isSafe(): boolean {
    return this.safe > 0;
  }

  get onGround(): boolean {
    return this.sinceGround === 0;
  }

  step(seconds: number, controls: Controls): TeaEvent[] {
    const events: TeaEvent[] = [];
    const { layout } = this;
    this.safe = Math.max(0, this.safe - seconds);
    this.recoil = Math.max(0, this.recoil - seconds);
    this.move(seconds, controls, events);
    if (controls.use) this.use(controls, events);
    this.moveDishes(seconds, events);
    this.moveFoes(seconds, events);
    this.moveNuts(seconds, events);
    this.meet(events);
    if (this.hp <= 0) events.push(TeaEvent.Dead);
    else if (layout.goal !== null && this.x >= layout.goal) events.push(TeaEvent.Goal);
    return events;
  }

  protected get box(): Box {
    return { x: this.x, y: this.y, width: ELFOS.width, height: ELFOS.height };
  }

  protected nextId(): number {
    this.ids += 1;
    return this.ids;
  }

  private move(seconds: number, { run, jump }: Controls, events: TeaEvent[]): void {
    const sticks = this.onGround && this.y === TABLE_TOP && within(this.x, this.layout.cheeses);
    if (run !== 0) this.facing = run;
    this.running = run !== 0 && this.recoil === 0;
    const vx = this.recoil > 0 ? this.recoilTo * RECOIL.x : run * RUN * (sticks ? STICKY.run : 1);
    this.x = Math.min(Math.max(this.besideSolids(this.x + vx * seconds), ELFOS.width), this.layout.width - ELFOS.width);

    this.sinceJump = jump ? 0 : this.sinceJump + seconds;
    if (this.sinceJump <= EARLY && this.sinceGround <= LATE) {
      this.vy = -JUMP * (sticks ? STICKY.jump : 1);
      this.sinceJump = Number.POSITIVE_INFINITY;
      this.sinceGround = LATE + seconds;
      events.push(TeaEvent.Jump);
    }
    const before = this.y;
    this.vy += GRAVITY * seconds;
    this.y += this.vy * seconds;
    const ground = groundAt(this.layout, this.x, before, ELFOS.width);
    if (this.vy >= 0 && ground !== null && before <= ground + 1 && this.y >= ground) {
      this.y = ground;
      this.vy = 0;
      this.sinceGround = 0;
    } else this.sinceGround += seconds;
    if (this.y > DEEP) this.climbBack(events);
  }

  private besideSolids(x: number): number {
    for (const solid of this.layout.solids) {
      const near = (solid.width + ELFOS.width) / 2;
      if (this.y <= solid.y - solid.height + 1 || Math.abs(x - solid.x) >= near) continue;
      return this.x < solid.x ? Math.min(x, solid.x - near) : Math.max(x, solid.x + near);
    }
    return x;
  }

  /** Off the table: he is back before the gap, and it has cost him. */
  private climbBack(events: TeaEvent[]): void {
    const table = [...this.layout.tables].reverse().find(({ from }) => from < this.x - 10);
    this.x = table === undefined ? ELFOS.start : Math.min(this.x, table.to) - 60;
    this.y = TABLE_TOP;
    this.vy = 0;
    this.recoil = 0;
    this.carries = null;
    this.lose(events, TeaEvent.Fall);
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
    if (up) this.flying.push({ ...start, x: this.x, y: this.y - ELFOS.height, vx: 0, vy: -THROW_UP });
    else this.flying.push({ ...start, x: this.x + this.facing * 14, y: this.y - 8, vx: this.facing * how.x, vy: -how.y });
    this.carries = null;
    events.push(TeaEvent.Throw);
  }

  private moveDishes(seconds: number, events: TeaEvent[]): void {
    this.flying = this.flying.filter((dish) => {
      const gravity = dish.vx === 0 ? THROW[Dish.Cup].gravity : THROW[dish.dish].gravity;
      dish.vy += gravity * seconds;
      dish.x += dish.vx * seconds;
      dish.y += dish.vy * seconds;
      const box = { x: dish.x, y: dish.y, width: DISH_SIZE[dish.dish], height: DISH_SIZE[dish.dish] };
      const hit = this.foes.find((foe) => overlap(box, { x: foe.x, y: foe.y, ...FOE_SIZE[foe.kind] }));
      if (hit !== undefined) {
        this.foes = this.foes.filter((foe) => foe !== hit);
        events.push(TeaEvent.Hit);
        this.isOver(dish);
        return false;
      }
      const ground = groundAt(this.layout, dish.x, dish.y - 12, 4);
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

  private moveFoes(seconds: number, events: TeaEvent[]): void {
    this.untilBee -= seconds;
    if (this.untilBee <= 0 && (this.layout.goal === null || this.x < this.layout.goal - 200)) {
      this.untilBee = this.random.realInRange(this.layout.bees.from, this.layout.bees.to);
      this.foes.push({ id: this.nextId(), kind: FoeKind.Bee, x: this.x + 400, y: BEE.height0, vx: -BEE.fly, vy: 0, awake: true, wait: this.random.realInRange(1.4, 2.6), diving: false });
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
    this.foes = this.foes.filter((foe) => foe.x > this.x - BEHIND && foe.y < DEEP && foe.y > -40);
  }

  private runSquirrel(foe: Foe, seconds: number): void {
    if (foe.vx === 0) foe.vx = foe.x < this.x ? SQUIRREL.run : -SQUIRREL.run;
    const ground = groundAt(this.layout, foe.x, foe.y, SQUIRREL.width);
    const stands = ground !== null && foe.y >= ground && foe.vy >= 0;
    if (stands) {
      foe.y = ground;
      foe.vy = 0;
      const ahead = foe.x + Math.sign(foe.vx) * 34;
      const blocked = this.layout.solids.some((solid) => Math.abs(solid.x - ahead) < solid.width / 2 && foe.y > solid.y - solid.height + 1);
      // It turns round at a gap or before a big thing, and hops now and then
      if (blocked || !within(ahead, this.layout.tables)) foe.vx = -foe.vx;
      else if (foe.wait <= 0) {
        foe.wait = SQUIRREL.every;
        foe.vy = -SQUIRREL.hop;
      }
    } else foe.vy += GRAVITY * seconds;
    foe.x += foe.vx * seconds;
    foe.y += foe.vy * seconds;
  }

  /** The nut comes down where Elfos stands now. */
  private throwNut(foe: Foe, events: TeaEvent[]): void {
    if (foe.wait > 0 || foe.x < this.x - 200) return;
    foe.wait = CHIPMUNK.every;
    const y = foe.y - CHIPMUNK.height;
    this.nuts.push({ id: this.nextId(), x: foe.x, y, vx: (this.x - foe.x) / NUT.seconds, vy: (this.y - 20 - y) / NUT.seconds - (NUT.gravity * NUT.seconds) / 2 });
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
    if (foe.diving && foe.y >= TABLE_TOP - 12) {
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
      if (this.safe === 0 && overlap(this.box, { x: nut.x, y: nut.y, width: NUT.size, height: NUT.size })) {
        this.hurt(nut.x, events, TeaEvent.Hurt);
        return false;
      }
      const ground = groundAt(this.layout, nut.x, nut.y - 10, 4);
      return nut.y < DEEP && (ground === null || nut.y < ground);
    });
  }

  private meet(events: TeaEvent[]): void {
    if (this.safe > 0) return;
    const foe = this.foes.find((one) => overlap(this.box, { x: one.x, y: one.y, width: FOE_SIZE[one.kind].width - 8, height: FOE_SIZE[one.kind].height - 6 }));
    if (foe !== undefined) this.hurt(foe.x, events, TeaEvent.Hurt);
    else if (this.onGround && this.y === TABLE_TOP && within(this.x, this.layout.puddles)) this.hurt(this.x + this.facing, events, TeaEvent.Scald);
  }

  protected hurt(from: number, events: TeaEvent[], how: TeaEvent): void {
    this.recoil = RECOIL.seconds;
    this.recoilTo = from < this.x ? 1 : -1;
    this.vy = -RECOIL.y;
    this.sinceGround = LATE + 1;
    this.lose(events, how);
  }

  private lose(events: TeaEvent[], how: TeaEvent): void {
    this.hp -= 1;
    this.safe = SAFE;
    events.push(how);
  }
}

