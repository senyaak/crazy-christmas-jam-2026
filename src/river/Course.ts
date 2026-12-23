/**
 * Lays out the water before Elfos, new every time and always passable: first a winding lane, which bends no faster than he can steer,
 * a side lane to the shoe, and narrow paths that pass the ramps by; then everything else is strewn over the rest, never nearer to each other than a distance that shrinks
 * towards the end (a Poisson disk).
 */

export const RIVER_LENGTH = 5000;
/** So far to the sides Elfos can go. */
export const SIDES = { left: 18, right: 622 };
/** Half the size of the door on the water. */
export const RAFT = { x: 14, at: 24 };

export interface Random {
  /** A number between the two. */
  realInRange(min: number, max: number): number;
}

export interface Place {
  at: number;
  x: number;
}

export enum ObstacleKind {
  Rock = 'rock',
  Crab = 'crab',
  Gull = 'gull',
  /** Many of them in a crooked row are a reef. */
  Boulder = 'boulder',
  /** The bird, dancing by his fire. */
  Dodo = 'dodo',
}

const SMALL = [ObstacleKind.Rock, ObstacleKind.Rock, ObstacleKind.Crab, ObstacleKind.Gull];

export interface Obstacle extends Place {
  kind: ObstacleKind;
}

/** What Elfos takes when he comes over it. */
export interface Pickup extends Place {
  taken: boolean;
}

/** Half the size of what is seen of them. */
const SIZE: Record<ObstacleKind, Place> = {
  [ObstacleKind.Rock]: { x: 17, at: 20 },
  [ObstacleKind.Crab]: { x: 17, at: 17 },
  [ObstacleKind.Gull]: { x: 16, at: 18 },
  [ObstacleKind.Boulder]: { x: 10, at: 12 },
  [ObstacleKind.Dodo]: { x: 27, at: 23 },
};
/** The corners of the pictures are empty: so much may overlap before it counts. */
const FORGIVEN = 3;

/** The door hits the obstacle when its middle is nearer than this. */
export function reachOf(kind: ObstacleKind): Place {
  return { x: RAFT.x + SIZE[kind].x - FORGIVEN, at: RAFT.at + SIZE[kind].at - FORGIVEN };
}

const FIRST_AT = 480;
/** Some empty water before the end. */
const CALM = 260;
const NODE = 90;
/** So far aside for each pixel ahead a lane goes; with the ramps Elfos can still do more. */
const BEND = 0.4;
/** The way to the shoe is steeper, or the wave would have him on it. */
const DETOUR_BEND = 0.7;
const LANE_MARGIN = 45;
/** From the beginning to the end: the free water beside the door in a lane, and the free water between two obstacles. */
const SLACK = { from: 50, to: 32 };
const APART = { from: 48, to: 30 };
/** Narrow paths beside the lane: the free water beside the door, and how far from a ramp they pass it by. Of so many places the one furthest from the other paths is taken. */
const PATHS = { count: 2, slack: { from: 24, to: 16 }, away: 100, picks: 5 };
/** A reef goes from boulder to boulder, and turns by so much at each (in radians); half of them turn back in the middle. */
const REEF = { least: 5, most: 11, step: 17, turns: { from: 0.16, to: 0.42 } };
/** Reefs come first, and are so many times further from each other. */
const LONELY = 1.6;
const TRIES = { reefs: 700, small: 2200, dodo: 30 };
/** From one dodo to the next: never two in one picture. */
const DODOS = { from: 420, to: 1000 };
const RAMPS = { first: 640, every: 620, aside: 24 };
/** So far behind the shoe is a ramp of its own. */
const BACK = 90;
/** The shoe is beside one of the ramps in this part of the way, this far from the lane if it can be. */
const SHOE = { from: 0.25, to: 0.8, away: 220 };

function pick(random: Random, kinds: readonly ObstacleKind[]): ObstacleKind {
  return kinds[Math.min(kinds.length - 1, Math.floor(random.realInRange(0, kinds.length)))];
}

/** The free water between two obstacles. */
function gap(a: Obstacle, b: Obstacle): number {
  const free = (side: keyof Place): number => Math.max(0, Math.abs(a[side] - b[side]) - SIZE[a.kind][side] - SIZE[b.kind][side]);
  return Math.hypot(free('x'), free('at'));
}

/** From one number to another on the way from the start to the end. */
function between({ from, to }: { from: number; to: number }, at: number): number {
  return from + (to - from) * Math.min(1, at / RIVER_LENGTH);
}

/** Where a line of places is at `at`; before and behind it as at its ends. */
function follow(lane: readonly Place[], at: number): number {
  const next = lane.findIndex((node) => node.at >= at);
  if (next === 0) return lane[0].x;
  if (next === -1) return lane[lane.length - 1].x;
  const [a, b] = [lane[next - 1], lane[next]];
  return a.x + ((b.x - a.x) * (at - a.at)) / (b.at - a.at);
}

export class Course {
  /** Sorted by `at`, as the ramps are. */
  readonly obstacles: Obstacle[] = [];
  readonly ramps: Pickup[] = [];
  /** Their boulders are among the obstacles too. */
  readonly reefs: Obstacle[][] = [];
  /** The shoe of Alice, or null when Elfos has it already. */
  readonly shoe: Pickup | null;
  /** Narrower ways through, on which there is no ramp of the lane. */
  readonly paths: readonly Place[][];
  private readonly lane: Place[];
  /** Leaves the lane for the shoe and comes back. */
  private readonly detour: Place[] | null = null;

  constructor(random: Random, withShoe: boolean) {
    this.lane = Course.wind(random);
    for (let at = RAMPS.first; at < RIVER_LENGTH - CALM; at += RAMPS.every) {
      this.ramps.push({ at, x: this.laneAt(at) + random.realInRange(-RAMPS.aside, RAMPS.aside), taken: false });
    }
    const paths: Place[][] = [];
    while (paths.length < PATHS.count) paths.push(this.passRamps(random, paths));
    this.paths = paths;
    this.shoe = null;
    if (withShoe) {
      this.shoe = this.hideShoe(random);
      const { at, x } = this.shoe;
      this.detour = this.wayTo(at, x);
      // The way back costs time
      this.ramps.push({ at: at + BACK, x: this.detourAt(at + BACK), taken: false });
      this.ramps.sort((a, b) => a.at - b.at);
    }
    this.strew(random);
  }

  /** The middle of the lane. */
  laneAt(at: number): number {
    return follow(this.lane, at);
  }

  /** The middle of a narrow path. */
  pathAt(path: number, at: number): number {
    return follow(this.paths[path], at);
  }

  /** The middle of the way past the shoe. */
  detourAt(at: number): number {
    const { detour } = this;
    if (detour === null || at < detour[0].at || at > detour[detour.length - 1].at) return this.laneAt(at);
    return follow(detour, at);
  }

  private static wind(random: Random): Place[] {
    const lane: Place[] = [{ at: 0, x: 320 }];
    let goal = 320;
    for (let at = FIRST_AT - NODE; at <= RIVER_LENGTH + NODE; at += NODE) {
      const { x } = lane[lane.length - 1];
      if (Math.abs(goal - x) < 1) goal = random.realInRange(SIDES.left + LANE_MARGIN, SIDES.right - LANE_MARGIN);
      lane.push({ at, x: x + Math.sign(goal - x) * Math.min(Math.abs(goal - x), NODE * BEND) });
    }
    return lane;
  }

  /** From ramp to ramp, and past each of them. */
  private passRamps(random: Random, others: readonly Place[][]): Place[] {
    const path: Place[] = [{ at: FIRST_AT, x: this.laneAt(FIRST_AT) }];
    for (const ramp of this.ramps) {
      const last = path[path.length - 1];
      const bend = (ramp.at - last.at) * BEND;
      const left = Math.max(last.x - bend, SIDES.left + LANE_MARGIN);
      const right = Math.min(last.x + bend, SIDES.right - LANE_MARGIN);
      const sides = [{ from: left, to: Math.min(right, ramp.x - PATHS.away) }, { from: Math.max(left, ramp.x + PATHS.away), to: right }].filter(({ from, to }) => from <= to);
      // So near to the start there may be no room beside the ramp yet: then as far from it as he gets
      const furthest = ramp.x - left > right - ramp.x ? left : right;
      const picks = sides.length === 0 ? [furthest] : Array.from({ length: PATHS.picks }, () => {
        const { from, to } = sides[Math.min(sides.length - 1, Math.floor(random.realInRange(0, sides.length)))];
        return random.realInRange(from, to);
      });
      const alone = (x: number): number => Math.min(SIDES.right, ...others.map((other) => Math.abs(follow(other, ramp.at) - x)));
      path.push({ at: ramp.at, x: picks.reduce((best, x) => (alone(x) > alone(best) ? x : best)) });
    }
    return path;
  }

  /** A fork: the ramp is on the lane, the shoe at the side with more room, and nobody gets both. */
  private hideShoe(random: Random): Pickup {
    const places = this.ramps
      .filter(({ at }) => at > SHOE.from * RIVER_LENGTH && at < SHOE.to * RIVER_LENGTH)
      .map(({ at }) => {
        const lane = this.laneAt(at);
        const x = lane < 320 ? SIDES.right - LANE_MARGIN : SIDES.left + LANE_MARGIN;
        return { at, x, away: Math.abs(x - lane) };
      })
      .sort((a, b) => b.away - a.away);
    const far = places.filter(({ away }) => away >= SHOE.away);
    // There is always a side at least 250 away, so one place is always far enough
    const { at, x } = far[Math.min(far.length - 1, Math.floor(random.realInRange(0, far.length)))];
    return { at, x, taken: false };
  }

  private wayTo(at: number, x: number): Place[] {
    const meet = (direction: number): Place => {
      let away = 0;
      while (Math.abs(this.laneAt(at + direction * away) - x) > away * DETOUR_BEND) away += 10;
      return { at: at + direction * away, x: this.laneAt(at + direction * away) };
    };
    return [meet(-1), { at, x }, meet(1)];
  }

  private strew(random: Random): void {
    for (let at = FIRST_AT + random.realInRange(0, DODOS.to); at < RIVER_LENGTH - CALM; at += random.realInRange(DODOS.from, DODOS.to)) {
      for (let i = 0; i < TRIES.dodo && !this.put([{ at, x: this.anywhere(random), kind: ObstacleKind.Dodo }], 1); i++);
    }
    for (let i = 0; i < TRIES.reefs; i++) {
      const reef = this.bendReef(random);
      if (this.put(reef, LONELY)) this.reefs.push(reef);
    }
    for (let i = 0; i < TRIES.small; i++) {
      const kind = pick(random, SMALL);
      this.put([{ at: random.realInRange(FIRST_AT, RIVER_LENGTH - CALM), x: this.anywhere(random), kind }], 1);
    }
    this.obstacles.sort((a, b) => a.at - b.at);
  }

  private anywhere(random: Random): number {
    return random.realInRange(SIDES.left, SIDES.right);
  }

  private bendReef(random: Random): Obstacle[] {
    const count = Math.round(random.realInRange(REEF.least, REEF.most));
    const turnsBack = random.realInRange(0, 1) < 0.5;
    let turn = random.realInRange(REEF.turns.from, REEF.turns.to) * (random.realInRange(0, 1) < 0.5 ? -1 : 1);
    let heading = random.realInRange(0, Math.PI);
    let place: Place = { at: random.realInRange(FIRST_AT, RIVER_LENGTH - CALM), x: this.anywhere(random) };
    const reef: Obstacle[] = [];
    for (let i = 0; i < count; i++) {
      reef.push({ ...place, kind: ObstacleKind.Boulder });
      if (turnsBack && i === Math.floor(count / 2)) turn = -turn;
      heading += turn;
      place = { at: place.at + Math.sin(heading) * REEF.step, x: place.x + Math.cos(heading) * REEF.step };
    }
    return reef;
  }

  /** Puts all of them there if there is room. */
  private put(things: readonly Obstacle[], lonely: number): boolean {
    const hasRoom = things.every((thing) => {
      if (thing.x < SIDES.left || thing.x > SIDES.right || thing.at < FIRST_AT || thing.at > RIVER_LENGTH - CALM || this.isInTheWay(thing)) return false;
      const apart = between(APART, thing.at) * lonely;
      return this.obstacles.every((other) => gap(other, thing) >= apart);
    });
    if (hasRoom) this.obstacles.push(...things);
    return hasRoom;
  }

  private isInTheWay({ at, x, kind }: Obstacle): boolean {
    const reach = reachOf(kind);
    const free = reach.x + between(SLACK, at);
    const narrow = reach.x + between(PATHS.slack, at);
    for (let near = at - reach.at - 10; near <= at + reach.at + 10; near += 10) {
      if (Math.abs(this.laneAt(near) - x) < free || Math.abs(this.detourAt(near) - x) < free) return true;
      if (this.paths.some((path) => Math.abs(follow(path, near) - x) < narrow)) return true;
    }
    return false;
  }
}
