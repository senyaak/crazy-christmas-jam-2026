/** Where everything is between the caterpillar and the oak. */

/** Where the picture of the oak begins. */
const OAK = 4400;
export const SKY = { width: OAK + 1120, height: 1750 };
/** All the ground is under fog. Only the bank of smoke around the caterpillar bears him, so far. */
export const GROUND = 1690;
export const BANK = 440;
/** A branch of the oak: it leads from the last cloud to the trunk, which is as big as a room. There the way ends. */
export const BRANCH = { picture: OAK, from: OAK + 56, y: 236, goal: OAK + 505 };

export enum CloudKind {
  /** Drifts from side to side. */
  Drifting = 'drifting',
  /** Rises and sinks. */
  Rising = 'rising',
  /** Dissolves under whoever stands on it for long, and gathers again. */
  Thin = 'thin',
  /** Smoke that the caterpillar has just blown out: it goes up, and dissolves. */
  Puff = 'puff',
}

export interface CloudPlan {
  kind: Exclude<CloudKind, CloudKind.Puff>;
  x: number;
  y: number;
  width: number;
  /** How far it goes to each side, and how long it takes there and back. */
  range: number;
  seconds: number;
}

/** What she blows out goes to the side first and then up, so far, and is so wide in the end. */
export const PUFF = { x: 106, from: GROUND - 60, to: GROUND - 420, aside: 215, drifts: 1.7, slow: 0.9, width: 96, speed: 44, every: 2, grows: 0.7 };

const { Drifting, Rising, Thin } = CloudKind;

/** From left to right, and higher and higher. */
export const CLOUDS: readonly CloudPlan[] = ([
  [Drifting, 470, 1330, 110, 40, 6],
  [Thin, 630, 1300, 90, 0, 1],
  [Thin, 780, 1262, 90, 0, 1],
  [Drifting, 950, 1225, 104, 55, 5.5],
  [Rising, 1120, 1165, 100, 55, 4.6],
  [Drifting, 1290, 1100, 100, 50, 5],
  [Thin, 1450, 1070, 86, 0, 1],
  [Thin, 1595, 1040, 86, 0, 1],
  [Thin, 1740, 1008, 86, 0, 1],
  [Rising, 1910, 950, 100, 60, 4.4],
  [Drifting, 2080, 880, 96, 60, 5.4],
  [Thin, 2245, 850, 84, 30, 5],
  [Drifting, 2410, 812, 96, 60, 5],
  [Rising, 2575, 760, 96, 55, 4.2],
  [Thin, 2735, 700, 80, 0, 1],
  [Thin, 2880, 665, 80, 0, 1],
  [Drifting, 3045, 630, 92, 70, 4.8],
  [Thin, 3210, 595, 80, 40, 5],
  [Rising, 3370, 540, 96, 60, 4],
  [Drifting, 3540, 480, 92, 60, 4.8],
  [Thin, 3700, 450, 78, 30, 5],
  [Thin, 3850, 415, 78, 0, 1],
  [Drifting, 4010, 375, 92, 60, 5],
  [Rising, 4180, 320, 96, 50, 3.8],
  [Thin, 4340, 270, 80, 0, 1],
] as const).map(([kind, x, y, width, range, seconds]) => ({ kind, x, y, width, range, seconds }));

/** He flies level from left to right, over and over again. */
export interface PelicanPlan {
  from: number;
  to: number;
  y: number;
  speed: number;
}

export const PELICANS: readonly PelicanPlan[] = [
  { from: 500, to: 1600, y: 1190, speed: 100 },
  { from: 1250, to: 2400, y: 1000, speed: 105 },
  { from: 1900, to: 3000, y: 795, speed: 110 },
  { from: 2600, to: 3700, y: 600, speed: 115 },
  { from: 3300, to: 4300, y: 420, speed: 120 },
];
