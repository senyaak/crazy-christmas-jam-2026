import type { Health } from '../health';
import { type Box, Dish, HOST, HOSTS_TABLE, TABLE_TOP } from './layout';
import { type Controls, type Flying, FoeKind, overlap, type Random, RUN, TeaEvent, TeaParty } from './TeaParty';

export const HOST_HP = 4;
/** What a thrown head must hit: his chest and all above it. */
const BODY: Box = { x: HOST.x + 5, y: TABLE_TOP + 10, width: 70, height: 110 };
/** His hands, and his neck. */
export const HANDS = { x: HOST.x - 48, y: 246 };
export const NECK = { x: HOST.x - 14, y: 252 };
const START = 330;

const GRAVITY = 700;
const MUG = { size: 16, seconds: 1.05 };
const HEAD = { size: 32, bounce: 120, hurts: 15 };
/** Thrown high, it comes down on Elfos and rolls to one of the sides: a little, or as far as the end of the table and back. */
const LOB = { seconds: 1.5, rolls: { from: 40, to: 420 }, drag: 130 };
/** Or it drops onto the table and rolls to the edge of the picture and back, and stops somewhere on its way back. */
const ROLL = { seconds: 0.5, drops: 90, speed: 300, back: { from: 40, to: 260 } };
const EDGES = { left: 24, right: HOSTS_TABLE.width - 24 };
/**
 * A glare flies after Elfos, a little faster than he runs. It turns only so far in a second: whoever jumps over it has time, or it flies into the table.
 * `eye` is where it comes out of the skull, and `aims` the height of his chest.
 */
export const GLARE = { size: 12, speed: RUN * 1.12, turns: 1.4, seconds: 5, aims: 16, eye: { x: -10, y: -24 } };
/** So long he takes from one throw to the next, with all his health and with none. */
const REST = { slow: 2.3, fast: 1.5, hit: 1.8, first: 1.2 };
/** Without his head he does not see where he throws. */
const BLIND = { off: 110, slower: 1.3 };
/** After so many mugs he throws the head. */
const MUGS = 2;
/** For so long before that it boils: it must fit into the shortest rest. */
const BOILS = 1.35;
/** The head goes home when nobody takes it. */
const HOME = { after: 7, seconds: 0.8 };
const SQUIRREL = { from: -40, first: 7, every: { from: 14, to: 20 }, run: 70 };

export enum ShotKind {
  Mug = 'mug',
  Head = 'head',
}

export interface Shot {
  id: number;
  kind: ShotKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** A head on the table rolls on until it lies still. */
  rolling: boolean;
  /** How fast a head rolls once it is on the table, and how much slower it gets in a second. */
  rolls: { speed: number; drag: number };
  /** The eye of a head has still to flash. */
  glares: boolean;
}

export interface Glare {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** So many seconds it still flies. */
  left: number;
}

export enum HeadPlace {
  On = 'on',
  /** Thrown by him, or lying about, or in the hands of Elfos. */
  Off = 'off',
  /** On its way back to the neck. */
  Home = 'home',
}

/** The fight with the skeleton at the end of the table: only his own head can hurt him. */
export class Duel extends TeaParty {
  hostHp = HOST_HP;
  head = HeadPlace.On;
  shots: Shot[] = [];
  glares: Glare[] = [];
  /** On its way home: from where, and how far it is, from 0 to 1. */
  homeward = { x: 0, y: 0, done: 0 };
  private wait = REST.first;
  private mugs = 0;
  private lies = 0;
  private untilSquirrel = SQUIRREL.first;

  constructor(random: Random, health: Health) {
    super(random, health, HOSTS_TABLE);
    this.x = START;
  }

  /** How hot his head is on his neck, from 0 to 1, when he throws it. */
  get boiling(): number {
    return this.head === HeadPlace.On && this.mugs >= MUGS ? Math.min(1, Math.max(0, 1 - this.wait / BOILS)) : 0;
  }

  /** How near the next throw is, from 0 to 1. */
  get windup(): number {
    return Math.max(0, 1 - this.wait / 0.45);
  }

  override step(seconds: number, controls: Controls): TeaEvent[] {
    if (this.hostHp <= 0) return [];
    const events = super.step(seconds, controls);
    this.callSquirrels(seconds);
    this.strike(events);
    this.moveShots(seconds, events);
    this.moveGlares(seconds, events);
    this.bringHome(seconds);
    const wasBoiling = this.boiling > 0;
    this.wait -= seconds;
    if (!wasBoiling && this.boiling > 0) events.push(TeaEvent.Boil);
    if (this.wait <= 0 && this.hostHp > 0) this.throwSomething(events);
    if (this.hp <= 0 && !events.includes(TeaEvent.Dead)) events.push(TeaEvent.Dead);
    return events;
  }

  /** The head does not break: where it comes down it lies. */
  protected override isOver({ dish, x }: Flying): boolean {
    if (dish !== Dish.Head) return false;
    this.lieDown(x);
    return true;
  }

  private lieDown(x: number): void {
    this.lies = 0;
    this.lying.push({ id: this.nextId(), dish: Dish.Head, x: Math.min(Math.max(x, EDGES.left), EDGES.right), y: TABLE_TOP });
  }

  private callSquirrels(seconds: number): void {
    this.untilSquirrel -= seconds;
    if (this.untilSquirrel > 0) return;
    this.untilSquirrel = this.random.realInRange(SQUIRREL.every.from, SQUIRREL.every.to);
    if (this.foes.length > 0) return;
    this.foes.push({ id: this.nextId(), kind: FoeKind.Squirrel, x: SQUIRREL.from, y: TABLE_TOP, vx: SQUIRREL.run, vy: 0, awake: true, wait: 2, diving: false });
  }

  /** Whether what Elfos has thrown has come to the host. */
  private strike(events: TeaEvent[]): void {
    const hit = this.flying.find(({ x, y }) => overlap({ x, y, width: 30, height: 30 }, BODY));
    if (hit === undefined) return;
    this.flying = this.flying.filter((dish) => dish !== hit);
    this.goHome(hit.x, hit.y);
    this.hostHp -= 1;
    this.wait = REST.hit;
    this.mugs = 0;
    events.push(this.hostHp > 0 ? TeaEvent.HostHit : TeaEvent.HostDown);
  }

  private goHome(x: number, y: number): void {
    this.head = HeadPlace.Home;
    this.homeward = { x, y, done: 0 };
  }

  private bringHome(seconds: number): void {
    if (this.head === HeadPlace.Home) {
      this.homeward.done = Math.min(1, this.homeward.done + seconds / HOME.seconds);
      if (this.homeward.done === 1) this.head = HeadPlace.On;
      return;
    }
    const lying = this.lying.find(({ dish }) => dish === Dish.Head);
    if (lying === undefined) return;
    this.lies += seconds;
    if (this.lies < HOME.after) return;
    this.lying = this.lying.filter((dish) => dish !== lying);
    this.goHome(lying.x, lying.y);
  }

  private throwSomething(events: TeaEvent[]): void {
    const rest = REST.fast + ((REST.slow - REST.fast) * (this.hostHp - 1)) / (HOST_HP - 1);
    const sees = this.head === HeadPlace.On;
    this.wait = sees ? rest : rest * BLIND.slower;
    if (sees && this.mugs >= MUGS) {
      this.mugs = 0;
      this.head = HeadPlace.Off;
      this.shots.push(this.random.realInRange(0, 1) < 0.5 ? this.rollHead() : this.lobHead());
      events.push(TeaEvent.HeadOff);
      return;
    }
    if (sees) this.mugs += 1;
    const to = sees ? this.x : this.x + this.random.realInRange(-BLIND.off, BLIND.off);
    this.shots.push({ id: this.nextId(), kind: ShotKind.Mug, ...HANDS, ...this.arc(HANDS, to, MUG.seconds), rolling: false, rolls: { speed: 0, drag: 0 }, glares: false });
    events.push(TeaEvent.Mug);
  }

  private lobHead(): Shot {
    const speed = Math.sqrt(2 * LOB.drag * this.random.realInRange(LOB.rolls.from, LOB.rolls.to)) * (this.random.realInRange(0, 1) < 0.5 ? -1 : 1);
    return { id: this.nextId(), kind: ShotKind.Head, ...NECK, ...this.arc(NECK, Math.min(this.x, HOST.x - ROLL.drops), LOB.seconds), rolling: false, rolls: { speed, drag: LOB.drag }, glares: true };
  }

  private rollHead(): Shot {
    const to = HOST.x - ROLL.drops;
    const way = to - EDGES.left + this.random.realInRange(ROLL.back.from, ROLL.back.to);
    return { id: this.nextId(), kind: ShotKind.Head, ...NECK, ...this.arc(NECK, to, ROLL.seconds), rolling: false, rolls: { speed: -ROLL.speed, drag: ROLL.speed ** 2 / (2 * way) }, glares: true };
  }

  /** So that it comes down on the table there. */
  private arc(from: { x: number; y: number }, to: number, seconds: number): { vx: number; vy: number } {
    return { vx: (to - from.x) / seconds, vy: (TABLE_TOP - from.y) / seconds - (GRAVITY * seconds) / 2 };
  }

  private moveShots(seconds: number, events: TeaEvent[]): void {
    this.shots = this.shots.filter((shot) => {
      if (!shot.rolling || shot.y < TABLE_TOP) shot.vy += GRAVITY * seconds;
      shot.x += shot.vx * seconds;
      shot.y += shot.vy * seconds;
      const size = shot.kind === ShotKind.Head ? HEAD.size : MUG.size;
      // As soon as it comes down
      if (shot.glares && shot.vy >= 0) {
        shot.glares = false;
        this.glare(shot, events);
      }
      if (shot.kind === ShotKind.Head) this.knockDown({ x: shot.x, y: shot.y, width: size, height: size }, events);
      const hurts = !shot.rolling || Math.abs(shot.vx) > HEAD.hurts;
      if (hurts && !this.isSafe && this.hp > 0 && overlap(this.box, { x: shot.x, y: shot.y, width: size, height: size })) {
        this.hurt(shot.x, events, TeaEvent.Hurt);
        if (shot.kind === ShotKind.Mug) {
          events.push(TeaEvent.Break);
          return false;
        }
      }
      if (shot.y < TABLE_TOP || shot.vy < 0) return true;
      if (shot.kind === ShotKind.Mug) {
        events.push(TeaEvent.Break);
        return false;
      }
      return this.roll(shot, seconds);
    });
  }

  private glare(head: Shot, events: TeaEvent[]): void {
    const [x, y] = [head.x + GLARE.eye.x, head.y + GLARE.eye.y];
    const way = Math.atan2(this.y - GLARE.aims - y, this.x - x);
    this.glares.push({ id: this.nextId(), x, y, vx: Math.cos(way) * GLARE.speed, vy: Math.sin(way) * GLARE.speed, left: GLARE.seconds });
    events.push(TeaEvent.Glare);
  }

  private moveGlares(seconds: number, events: TeaEvent[]): void {
    this.glares = this.glares.filter((glare) => {
      const way = Math.atan2(glare.vy, glare.vx);
      const off = Math.atan2(this.y - GLARE.aims - glare.y, this.x - glare.x) - way;
      const turn = Math.atan2(Math.sin(off), Math.cos(off));
      const next = way + Math.sign(turn) * Math.min(Math.abs(turn), GLARE.turns * seconds);
      [glare.vx, glare.vy] = [Math.cos(next) * GLARE.speed, Math.sin(next) * GLARE.speed];
      glare.x += glare.vx * seconds;
      glare.y += glare.vy * seconds;
      glare.left -= seconds;
      const hits = !this.isSafe && this.hp > 0 && overlap(this.box, { x: glare.x, y: glare.y, width: GLARE.size, height: GLARE.size });
      if (hits) this.hurt(glare.x, events, TeaEvent.Hurt);
      if (!hits && glare.y < TABLE_TOP && glare.left > 0) return true;
      events.push(TeaEvent.Fizzle);
      return false;
    });
  }

  /** It bounces once, rolls on, back from the ends of the table, and lies still in the end. */
  private roll(shot: Shot, seconds: number): boolean {
    shot.y = TABLE_TOP;
    if (!shot.rolling) {
      shot.rolling = true;
      shot.vy = -HEAD.bounce;
      shot.vx = shot.rolls.speed;
      return true;
    }
    shot.vy = 0;
    if (shot.x < EDGES.left) shot.vx = Math.abs(shot.vx);
    else if (shot.x > EDGES.right) shot.vx = -Math.abs(shot.vx);
    shot.vx -= Math.sign(shot.vx) * Math.min(Math.abs(shot.vx), shot.rolls.drag * seconds);
    if (Math.abs(shot.vx) > 12) return true;
    this.lieDown(shot.x);
    return false;
  }
}
