/**
 * Lays out the water before Elfos, new every time and always passable: first a winding lane, which bends no faster than he can steer,
 * and a side lane to the shoe; then everything else is strewn over the rest, never nearer to each other than a distance that shrinks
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
  /** On a rock. */
  Fire = 'fire',
  /** The top of a drowned one. */
  Tree = 'tree',
  /** The bird, dancing by his fire. */
  Dodo = 'dodo',
}

export interface Obstacle extends Place {
  kind: ObstacleKind;
}

/** What Elfos takes when he comes over it. */
export interface Pickup extends Place {
  taken: boolean;
}

/** Half the size of what is seen of them. */
const SIZE: Record<ObstacleKind, Place> = {
  [ObstacleKind.Fire]: { x: 14, at: 18 },
  [ObstacleKind.Tree]: { x: 18, at: 14 },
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
/** From the beginning to the end: the free water beside the door in a lane, and the distance between two obstacles. */
const SLACK = { from: 62, to: 38 };
const APART = { from: 105, to: 74 };
const TRIES = 2600;
const TREES = 0.4;
const DODOS = 0.2;
const RAMPS = { first: 640, every: 620, aside: 24 };
/** So far behind the shoe is a ramp of its own. */
const BACK = 90;
/** The shoe is beside one of the ramps in this part of the way, this far from the lane if it can be. */
const SHOE = { from: 0.25, to: 0.8, away: 220 };

function pickKind(random: Random): ObstacleKind {
  const pick = random.realInRange(0, 1);
  if (pick < TREES) return ObstacleKind.Tree;
  return pick < TREES + DODOS ? ObstacleKind.Dodo : ObstacleKind.Fire;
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
  /** The shoe of Alice, or null when Elfos has it already. */
  readonly shoe: Pickup | null;
  private readonly lane: Place[];
  /** Leaves the lane for the shoe and comes back. */
  private readonly detour: Place[] | null = null;

  constructor(random: Random, withShoe: boolean) {
    this.lane = Course.wind(random);
    for (let at = RAMPS.first; at < RIVER_LENGTH - CALM; at += RAMPS.every) {
      this.ramps.push({ at, x: this.laneAt(at) + random.realInRange(-RAMPS.aside, RAMPS.aside), taken: false });
    }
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
    for (let i = 0; i < TRIES; i++) {
      const obstacle = { at: random.realInRange(FIRST_AT, RIVER_LENGTH - CALM), x: random.realInRange(SIDES.left, SIDES.right), kind: pickKind(random) };
      const apart = between(APART, obstacle.at);
      if (this.isInTheWay(obstacle) || this.obstacles.some(({ at, x }) => Math.hypot(at - obstacle.at, x - obstacle.x) < apart)) continue;
      this.obstacles.push(obstacle);
    }
    this.obstacles.sort((a, b) => a.at - b.at);
  }

  private isInTheWay({ at, x, kind }: Obstacle): boolean {
    const reach = reachOf(kind);
    const free = reach.x + between(SLACK, at);
    for (let near = at - reach.at - 10; near <= at + reach.at + 10; near += 10) {
      if (Math.abs(this.laneAt(near) - x) < free || Math.abs(this.detourAt(near) - x) < free) return true;
    }
    return false;
  }
}
