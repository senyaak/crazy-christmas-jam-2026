import type { TeaSnapshot } from '../src/scenes/PartyScene';
import { Dish, PUDDLES, SOLIDS, TABLE_TOP, TABLES } from '../src/tea/layout';
import { FoeKind } from '../src/tea/TeaParty';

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
}

const LOOKS_AHEAD = 1;
const STEP = 1 / 30;
/** The ends of the table he fights on. */
const EDGES = { left: 18, right: 422 };

function dangers({ foes, nuts, host }: TeaSnapshot): Danger[] {
  const shots = host === null ? [] : host.shots;
  return [
    ...nuts.map((nut) => ({ ...nut, gravity: 620, size: 12, rolls: false })),
    ...shots.filter(({ rolling, vx }) => !rolling || Math.abs(vx) > 40)
      .map(({ kind, x, y, vx, vy, rolling }) => ({ x, y, vx, vy, gravity: rolling && y >= TABLE_TOP ? 0 : 700, size: kind === 'head' ? 34 : 18, rolls: kind === 'head' })),
    ...foes.map(({ kind, x, y, vx, vy }) => ({ x, y, vx, vy, gravity: kind === FoeKind.Bee ? 0 : 1150, size: 32, rolls: kind !== FoeKind.Bee })),
  ];
}

/** How soon he is hurt if he goes on like this, in seconds. */
function safeFor(tea: TeaSnapshot, run: number, jump: boolean): number {
  let { x, y } = tea;
  const edges = tea.host === null ? { left: 18, right: Number.POSITIVE_INFINITY } : EDGES;
  const inAir = y < TABLE_TOP - 1;
  let vy = inAir ? tea.vy : jump ? -400 : 0;
  const flying = dangers(tea);
  for (let t = 0; t < LOOKS_AHEAD; t += STEP) {
    x = Math.min(Math.max(x + run * 150 * STEP, edges.left), edges.right);
    vy += 1150 * STEP;
    y = Math.min(y + vy * STEP, TABLE_TOP);
    for (const one of flying) {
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

/** A player who runs over the tables to the right, throws at whom he meets, and jumps in time. */
export function runParty(tea: TeaSnapshot): Hands {
  const { x, y, carries, foes, lying } = tea;
  const ahead = x + 26;
  const gap = !TABLES.some(({ from, to }) => ahead + 6 > from && ahead < to);
  const wall = SOLIDS.some((solid) => ahead + 14 > solid.x - solid.width / 2 && x < solid.x && y > solid.y - solid.height + 1);
  const spilled = PUDDLES.some(({ from, to }) => ahead > from - 4 && x < to);
  const target = foes.some((foe) => foe.awake && foe.x > x && foe.x - x < 200 && Math.abs(foe.y - y) < 40);
  const dish = lying.some((one) => Math.abs(one.x - x) < 28 && Math.abs(one.y - y) < 28);
  const use = carries === null ? dish : target;
  if (gap || wall || spilled) return { run: 1, jump: true, use };
  // In the air over a gap or the tea he must not turn round
  if (y < TABLE_TOP - 1) return { run: 1, jump: false, use };
  const jumps = safeFor(tea, 1, true);
  const runs = safeFor(tea, 1, false);
  const waits = safeFor(tea, 0, false);
  if (runs >= 0.45 || (runs >= jumps && runs >= waits)) return { run: 1, jump: false, use };
  return jumps >= waits ? { run: 1, jump: true, use } : { run: 0, jump: false, use };
}
