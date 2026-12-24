/** Where everything is between the clearing of the caterpillar and the oak. */

export const SKY = { width: 640, height: 2520 };
/** The ground of the clearing. */
export const GROUND = 2470;
/** A branch of the oak: it leads from above the clouds to the trunk, which is as big as a room and stands beside the clouds. There the climb ends. */
export const TRUNK = { to: 1120 };
export const BRANCH = { from: 56, y: 236, goal: 505 };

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

/** From below to above. */
export const CLOUDS: readonly CloudPlan[] = ([
  [Drifting, 330, 2064, 110, 60, 6],
  [Drifting, 180, 2000, 100, 40, 5],
  [Rising, 320, 1930, 100, 26, 4],
  [Drifting, 470, 1866, 100, 50, 5.5],
  [Thin, 330, 1802, 90, 0, 1],
  [Thin, 210, 1738, 90, 0, 1],
  [Drifting, 330, 1674, 104, 90, 6.5],
  [Rising, 500, 1604, 96, 30, 4.4],
  [Thin, 380, 1540, 84, 0, 1],
  [Drifting, 230, 1476, 100, 70, 5.4],
  [Thin, 110, 1412, 84, 30, 6],
  [Drifting, 260, 1348, 96, 60, 5],
  [Rising, 400, 1276, 96, 34, 4],
  [Thin, 520, 1210, 84, 0, 1],
  [Drifting, 390, 1146, 96, 80, 5.6],
  [Thin, 240, 1082, 80, 40, 5],
  [Rising, 120, 1012, 92, 32, 3.8],
  [Drifting, 260, 946, 92, 70, 4.8],
  [Thin, 400, 882, 80, 40, 5.4],
  [Drifting, 520, 818, 92, 50, 4.6],
  [Thin, 390, 754, 78, 50, 5],
  [Rising, 260, 684, 92, 34, 3.8],
  [Drifting, 130, 618, 90, 50, 4.6],
  [Thin, 260, 554, 78, 40, 4.8],
  [Drifting, 410, 490, 92, 80, 5],
  [Thin, 540, 426, 78, 20, 5],
  [Drifting, 400, 362, 92, 70, 5],
  [Rising, 230, 298, 96, 26, 4],
] as const).map(([kind, x, y, width, range, seconds]) => ({ kind, x, y, width, range, seconds }));

export interface PelicanPlan {
  y: number;
  /** Where he is at the beginning, on his way to the right (1) or to the left (-1). */
  x: number;
  way: 1 | -1;
  speed: number;
}

export const PELICANS: readonly PelicanPlan[] = [
  { y: 1770, x: 640, way: -1, speed: 80 },
  { y: 1500, x: 0, way: 1, speed: 90 },
  { y: 1240, x: 640, way: -1, speed: 95 },
  { y: 975, x: 200, way: 1, speed: 100 },
  { y: 715, x: 500, way: -1, speed: 105 },
  { y: 455, x: 0, way: 1, speed: 110 },
];
