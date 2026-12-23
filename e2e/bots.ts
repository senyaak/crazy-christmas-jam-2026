import { GLARE } from '../src/tea/Duel';
import type { TeaSnapshot } from '../src/scenes/PartyScene';
import { BONES, type Branch, CHEESES, Dish, FLAME, Furniture, PUDDLES, SOLIDS, TABLE_TOP, TEA_PARTY } from '../src/tea/layout';
import { FoeKind, groundAt, solidsOf } from '../src/tea/TeaParty';

export interface Hands {
  run: -1 | 0 | 1;
  jump: boolean;
  use: boolean;
}

interface Danger {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  size: number;
  /** Whether it stays on the table. */
  rolls: boolean;
  /** Whether it turns after him. */
  homes?: boolean;
}

const LOOKS_AHEAD = 1;
const STEP = 1 / 30;
/** The ends of the table he fights on. */
const EDGES = { left: 18, right: 422 };

function dangers({ foes, nuts, host }: TeaSnapshot): Danger[] {
  const { shots, glares } = host === null ? { shots: [], glares: [] } : host;
  return [
    ...nuts.filter(({ spent }) => !spent).map((nut) => ({ ...nut, gravity: 620, size: 12, rolls: false })),
    ...shots.filter(({ rolling, vx }) => !rolling || Math.abs(vx) > 40)
      .map(({ kind, x, y, vx, vy, rolling }) => ({ x, y, vx, vy, gravity: rolling && y >= TABLE_TOP ? 0 : 700, size: kind === 'head' ? 34 : 18, rolls: kind === 'head' })),
    ...glares.map(({ x, y, vx, vy }) => ({ x, y, vx, vy, gravity: 0, size: 16, rolls: false, homes: true })),
    ...foes.map(({ kind, x, y, vx, vy }) => ({ x, y, vx, vy, gravity: kind === FoeKind.Bee ? 0 : 1150, size: 32, rolls: kind !== FoeKind.Bee })),
  ];
}

/** So long he keeps to the first thing he does, in seconds. */
const FIRST = 0.1;

function turnTo(one: Danger, x: number, y: number): void {
  const way = Math.atan2(one.vy, one.vx);
  const off = Math.atan2(y - one.y, x - one.x) - way;
  const turn = Math.atan2(Math.sin(off), Math.cos(off));
  const next = way + Math.sign(turn) * Math.min(Math.abs(turn), GLARE.turns * STEP);
  [one.vx, one.vy] = [Math.cos(next) * GLARE.speed, Math.sin(next) * GLARE.speed];
}

/** How soon he is hurt if he does this first and then goes on like that, in seconds. */
function safeWith(tea: TeaSnapshot, first: number, jump: boolean, then: number, jumpThen: boolean): number {
  let { x, y } = tea;
  const edges = tea.host === null ? { left: 18, right: Number.POSITIVE_INFINITY } : EDGES;
  const inAir = y < TABLE_TOP - 1;
  let vy = inAir ? tea.vy : jump ? -400 : 0;
  const flying = dangers(tea);
  let jumps = jumpThen;
  for (let t = 0; t < LOOKS_AHEAD; t += STEP) {
    const run = t < FIRST ? first : then;
    if (t >= FIRST && jumps && y === TABLE_TOP) {
      vy = -400;
      jumps = false;
    }
    x = Math.min(Math.max(x + run * 150 * STEP, edges.left), edges.right);
    vy += 1150 * STEP;
    y = Math.min(y + vy * STEP, TABLE_TOP);
    for (const one of flying) {
      if (one.homes === true) turnTo(one, x, y - GLARE.aims);
      one.vy += one.gravity * STEP;
      one.x += one.vx * STEP;
      one.y += one.vy * STEP;
      if (one.y > TABLE_TOP && one.rolls) one.y = TABLE_TOP;
      if (one.y > TABLE_TOP + 8) continue;
      if (Math.abs(one.x - x) < (one.size + 26) / 2 && one.y > y - 48 && y > one.y - one.size - 4) return t;
    }
  }
  return LOOKS_AHEAD;
}

/** How long he can stay unhurt if he does this first. */
function safeFor(tea: TeaSnapshot, run: number, jump: boolean): number {
  return Math.max(...[0, 1, -1].flatMap((then) => [false, true].map((jumpThen) => safeWith(tea, run, jump, then, jumpThen))));
}

/** Where he wants to be: at the head, or where a throw reaches the host. */
function wish({ x, carries, lying }: TeaSnapshot): number {
  const head = lying.find(({ dish }) => dish === Dish.Head);
  const to = carries === null ? (head === undefined ? 200 : head.x) : 330;
  return Math.abs(to - x) < 12 ? 0 : Math.sign(to - x);
}

/** A player who sees where things will come down, and thinks of the head only when nothing threatens. */
export function fight(tea: TeaSnapshot): Hands {
  const wanted = wish(tea);
  const ways = ([0, 1, -1] as const).flatMap((run) => [false, true].map((jump) => ({ run, jump, safe: safeFor(tea, run, jump) })));
  const best = Math.max(...ways.map(({ safe }) => safe));
  const cost = ({ run, jump }: { run: number; jump: boolean }): number => Math.abs(run - wanted) + (jump ? 0.5 : 0);
  const [way] = ways.filter(({ safe }) => safe >= best - STEP / 2).sort((a, b) => cost(a) - cost(b));
  const head = tea.lying.find(({ dish }) => dish === Dish.Head);
  const use = tea.carries === null ? head !== undefined && Math.abs(head.x - tea.x) < 24 && tea.y > TABLE_TOP - 24 : tea.x > 270 && way.run === 1;
  return { run: way.run, jump: way.jump, use };
}

/** How far ahead he thinks, in steps, how many more jumps he thinks of after the next, and how long he keeps to what he does. */
const PLAN = { steps: 42, jumps: 2, every: 3, waits: 8, holds: 3 };

interface Body {
  x: number;
  y: number;
  vy: number;
  stands: boolean;
}

/** Thinks out the way to the right over the tables and the branches, from one picture of the game. */
class Planner {
  private readonly dangers: { x: number; y: number; size: number }[][] = [];

  private readonly solids: ReturnType<typeof solidsOf>;

  constructor(private readonly tea: TeaSnapshot) {
    this.solids = solidsOf(TEA_PARTY, tea.lying);
    const flying = dangers(tea);
    for (let i = 0; i <= PLAN.steps; i++) {
      for (const one of flying) {
        one.vy += one.gravity * STEP;
        one.x += one.vx * STEP;
        one.y += one.vy * STEP;
        // Whoever runs keeps to the height where it is
        if (one.rolls) one.y = Math.min(one.y, this.floor(one.x, one.y - 8));
      }
      this.dangers.push(flying.map(({ x, y, size }) => ({ x, y, size })));
    }
  }

  private floor(x: number, y: number): number {
    const ground = groundAt(TEA_PARTY.tables, this.solids, this.tea.boughs, x, y, 18);
    return ground === null ? Number.POSITIVE_INFINITY : ground;
  }

  start(): Body {
    const { x, y, vy } = this.tea;
    return { x, y, vy, stands: vy === 0 && this.floor(x, y) === y };
  }

  move(body: Body, run: number, jump: boolean): Body {
    let { x, vy } = body;
    const sticks = body.stands && body.y === TABLE_TOP && CHEESES.some(({ from, to }) => x >= from && x <= to);
    if (jump && body.stands) vy = sticks ? -320 : -400;
    const to = x + run * (sticks ? 67 : 150) * STEP;
    if (!this.solids.some((solid) => body.y > solid.y - solid.height + 1 && body.y - 44 < solid.y && Math.abs(to - solid.x) < Math.min((solid.width + 18) / 2, Math.abs(x - solid.x)))) x = Math.max(to, 18);
    vy += 1150 * STEP;
    const y = body.y + vy * STEP;
    const ground = this.floor(x, body.y);
    return vy >= 0 && y >= ground ? { x, y: ground, vy: 0, stands: true } : { x, y, vy, stands: false };
  }

  hurts({ x, y }: Body, at: number): boolean {
    if (y > TABLE_TOP + 6) return true;
    if (SOLIDS.some((one) => one.kind === Furniture.Candle && Math.abs(one.x - x) < 17 && y > one.y - one.height - FLAME - 2 && y <= one.y - one.height + 2)) return true;
    if (y > TABLE_TOP - 16 && BONES.some(({ from, to }) => x > from - 10 && x < to + 10)) return true;
    if (y > TABLE_TOP - 2 && PUDDLES.some(({ from, to }) => x > from - 6 && x < to + 6)) return true;
    return this.dangers[Math.min(at, PLAN.steps)].some((one) => Math.abs(one.x - x) < (one.size + 22) / 2 && one.y > y - 46 && y > one.y - one.size - 2);
  }

  /** How good it is to run on from here, with jumps in between: first how long he stays unhurt, then how far he gets. */
  explore(from: Body, at: number, jumps: number): number {
    let body = from;
    let best = 0;
    for (let i = at; i < PLAN.steps; i++) {
      if (body.stands && jumps > 0 && (i - at) % PLAN.every === 0) best = Math.max(best, this.after(body, 1, true, i, jumps - 1));
      body = this.move(body, 1, false);
      if (this.hurts(body, i)) return Math.max(best, i * 1000 + (body.x - this.tea.x));
    }
    return Math.max(best, PLAN.steps * 1000 + (body.x - this.tea.x));
  }

  after(body: Body, run: number, jump: boolean, at: number, jumps: number): number {
    let next = this.move(body, run, jump);
    for (let i = at; i < at + (run === 1 ? PLAN.holds : PLAN.waits); i++) {
      if (this.hurts(next, i)) return i * 1000;
      if (i > at) next = this.move(next, run, false);
    }
    return this.explore(next, at + (run === 1 ? PLAN.holds : PLAN.waits), jumps);
  }
}

/** A player who runs to the right, throws at whom he meets, and takes to the branches where the table is full of bones. */
export function runParty(tea: TeaSnapshot): Hands {
  const { x, y, carries, foes, lying } = tea;
  const planner = new Planner(tea);
  const body = planner.start();
  const ways: Omit<Hands, 'use'>[] = [{ run: 1, jump: false }, { run: 0, jump: false }, { run: -1, jump: false }];
  if (body.stands) ways.push({ run: 1, jump: true });
  const scored = ways.map((way) => ({ way, score: planner.after(body, way.run, way.jump, 0, PLAN.jumps) }));
  const [{ way }] = scored.sort((a, b) => b.score - a.score);
  const target = foes.some((foe) => foe.awake && foe.x > x && foe.x - x < 200 && Math.abs(foe.y - y) < 30);
  const dish = lying.some((one) => Math.abs(one.x - x) < 28 && Math.abs(one.y - y) < 28);
  return { ...way, use: carries === null ? dish : target && way.run === 1 };
}

/** A player who goes from branch to branch, along a way that he knows. */
export class Climber {
  private next = 0;
  private before = { x: Number.NaN, run: 0 };

  constructor(private readonly way: readonly Pick<Branch, 'from' | 'to' | 'y'>[]) {}

  get isThere(): boolean {
    return this.next >= this.way.length;
  }

  hands({ x, y, vy }: Pick<TeaSnapshot, 'x' | 'y' | 'vy'>): Hands {
    const to = this.way[this.next];
    if (vy === 0 && y === to.y && x > to.from && x < to.to) this.next += 1;
    if (this.isThere) return { run: 0, jump: false, use: false };
    const { from, to: end, y: height } = this.way[this.next];
    const aim = Math.min(Math.max(x, from + 14), end - 14);
    const away = aim - x;
    const run = away > 2 ? 1 : away < -2 ? -1 : 0;
    // Something stands in his way
    const blocked = run !== 0 && run === this.before.run && x === this.before.x;
    this.before = { x, run };
    return { run, jump: vy === 0 && (blocked || (y >= height && Math.abs(away) < 50)), use: false };
  }
}
