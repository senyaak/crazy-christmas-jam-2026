/** Where everything is between the caterpillar and the oak. */

/** The trunk of the oak is nearly as wide as the screen, and goes up and down out of the picture. */
export const TRUNK = { x: 4930, width: 535 };
export const SKY = { width: 5830, height: 1750 };
/** All the ground is under fog. Only the bank of smoke around the caterpillar bears him, so far. */
export const GROUND = 1690;
export const BANK = 440;
/** A branch of the oak leads from the last cloud to the trunk, and goes on across it. In the middle the way ends. */
export const BRANCH = { from: 4445, y: 236, goal: TRUNK.x + 260 };

export enum CloudKind {
  /** Drifts from side to side. */
  Drifting = 'drifting',
  /** Rises and sinks. */
  Rising = 'rising',
  /** Shrinks under whoever stands on it, and bursts; a while later there is a new one. */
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

/** Everything narrower than this is a small one. */
export const SMALL = 60;

/** From left to right, and higher and higher. Twice there are two ways: a low one over big clouds, and a high one over small ones. */
export const CLOUDS: readonly CloudPlan[] = ([
  [Drifting, 470, 1330, 110, 40, 6],
  [Thin, 630, 1300, 90, 0, 1],
  [Rising, 730, 1260, 50, 14, 3],
  [Thin, 830, 1240, 80, 0, 1],
  [Drifting, 970, 1225, 104, 40, 5.5],
  // Low
  [Rising, 1130, 1215, 100, 30, 4.6],
  [Drifting, 1300, 1190, 100, 50, 5],
  [Thin, 1460, 1165, 86, 0, 1],
  [Thin, 1600, 1135, 86, 0, 1],
  [Drifting, 1750, 1100, 100, 40, 5],
  [Rising, 1910, 1060, 100, 45, 4.4],
  [Drifting, 2080, 1010, 96, 60, 5.4],
  [Thin, 2245, 975, 84, 30, 5],
  [Drifting, 2410, 930, 96, 50, 5],
  [Drifting, 2560, 885, 90, 30, 4.2],
  [Rising, 2690, 800, 80, 70, 5],
  // High
  [Drifting, 1060, 1155, 48, 12, 3],
  [Thin, 1140, 1100, 46, 0, 1],
  [Drifting, 1235, 1060, 50, 16, 3.4],
  [Thin, 1335, 1020, 46, 0, 1],
  [Rising, 1435, 980, 50, 18, 3.2],
  [Drifting, 1540, 940, 46, 26, 3.8],
  [Thin, 1645, 905, 46, 0, 1],
  [Thin, 1740, 880, 46, 0, 1],
  [Rising, 1840, 850, 50, 22, 3],
  [Drifting, 1945, 805, 46, 20, 3.6],
  [Thin, 2045, 775, 46, 0, 1],
  [Drifting, 2150, 745, 50, 30, 4],
  [Thin, 2260, 725, 46, 0, 1],
  [Rising, 2360, 705, 50, 20, 3],
  [Drifting, 2470, 690, 46, 26, 3.6],
  [Thin, 2575, 680, 46, 0, 1],
  [Drifting, 2690, 665, 46, 14, 3.2],
  // Both ways meet
  [Drifting, 2830, 690, 130, 10, 6],
  // Low
  [Thin, 2990, 680, 90, 0, 1],
  [Drifting, 3130, 655, 96, 50, 4.8],
  [Thin, 3280, 630, 80, 20, 5],
  [Rising, 3420, 595, 96, 40, 4],
  [Drifting, 3580, 555, 92, 50, 4.8],
  [Thin, 3730, 520, 80, 0, 1],
  [Drifting, 3880, 480, 92, 40, 5],
  [Rising, 4040, 420, 96, 45, 3.8],
  [Drifting, 4190, 360, 90, 40, 4.6],
  // High
  [Drifting, 2920, 620, 48, 10, 3],
  [Thin, 3010, 565, 46, 0, 1],
  [Rising, 3110, 525, 50, 18, 3],
  [Drifting, 3215, 485, 46, 24, 3.6],
  [Thin, 3320, 450, 46, 0, 1],
  [Thin, 3415, 420, 46, 0, 1],
  [Drifting, 3520, 385, 50, 28, 3.8],
  [Rising, 3630, 350, 46, 20, 3],
  [Thin, 3735, 325, 46, 0, 1],
  [Drifting, 3840, 305, 50, 26, 3.6],
  [Thin, 3945, 290, 46, 0, 1],
  [Rising, 4050, 275, 50, 16, 2.8],
  [Thin, 4160, 262, 46, 0, 1],
  // Both ways meet
  [Drifting, 4300, 290, 100, 20, 5],
] as const).map(([kind, x, y, width, range, seconds]) => ({ kind, x, y, width, range, seconds }));

/** He flies level from right to left, towards Elfos, over and over again. */
export interface PelicanPlan {
  from: number;
  to: number;
  y: number;
  speed: number;
}

export const PELICANS: readonly PelicanPlan[] = [
  { from: 1950, to: 650, y: 1125, speed: 70 },
  { from: 2700, to: 1500, y: 975, speed: 75 },
  { from: 2750, to: 1650, y: 775, speed: 75 },
  { from: 3750, to: 2850, y: 570, speed: 80 },
  { from: 4350, to: 3350, y: 425, speed: 85 },
  { from: 4350, to: 3050, y: 330, speed: 85 },
];
