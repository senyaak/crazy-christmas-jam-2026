/**
 * The oak as a map. Its trunk is a ring, inside and outside: `x` goes along it, to the right, and after a round one is where one
 * was; `y` goes down. Inside are three floors with no hole in them: from one to the next the way leads over the branches outside.
 */

/** Once round the trunk. */
export const ROUND = 1600;
export const RADIUS = ROUND / (2 * Math.PI);

export enum Side {
  Inside = 'inside',
  Outside = 'outside',
}

export interface Ledge {
  side: Side;
  /** Its middle. */
  x: number;
  y: number;
  width: number;
}

const { Inside, Outside } = Side;
const FLOORS = { first: 360, second: 800, arena: 1500 };
export const ARENA = FLOORS.arena;

const on = (side: Side, places: readonly (readonly [x: number, y: number, width: number])[]): Ledge[] => places.map(([x, y, width]) => ({ side, x, y, width }));

export const LEDGES: readonly Ledge[] = [
  ...on(Inside, [
    [0, FLOORS.first, ROUND], [0, FLOORS.second, ROUND], [0, FLOORS.arena, ROUND],
    // The first flat: down to the floor, and up again on the other side
    [0, 0, 170], [150, 75, 110], [300, 150, 100], [450, 225, 100], [600, 300, 90], [-160, 75, 110], [-320, 150, 100], [-460, 225, 90],
    [1000, 300, 90], [900, 235, 90], [800, 170, 130],
    // The second
    [1320, 500, 130], [1180, 575, 100], [1040, 650, 100], [900, 725, 90], [440, 505, 130], [590, 540, 120], [420, 740, 90], [310, 690, 90], [200, 640, 130],
    // Back up to the cat
    [700, 730, 90], [790, 665, 90], [700, 600, 90],
    // Down to the arena
    [1180, 980, 130], [1040, 1050, 100], [900, 1120, 100], [760, 1196, 100], [900, 1272, 90], [1040, 1348, 100], [1180, 1424, 90],
  ]),
  ...on(Outside, [
    [800, 170, 130], [930, 110, 90], [1060, 60, 110], [1190, 120, 90], [1310, 196, 110], [1430, 272, 90], [1540, 348, 90], [1440, 424, 110], [1320, 500, 130],
    [680, 240, 90], [560, 310, 110], [440, 380, 90], [320, 440, 90], [440, 505, 130],
    [200, 640, 130], [80, 700, 110], [1540, 770, 90], [1420, 840, 110], [1300, 910, 90], [1180, 980, 130],
  ]),
];

/** The holes in the wall: one goes through them from one side to the other. */
export const DOORS: readonly { x: number; y: number }[] = [{ x: 800, y: 170 }, { x: 1320, y: 500 }, { x: 440, y: 505 }, { x: 200, y: 640 }, { x: 1180, y: 980 }];

/** In the leaves outside the owl does not see him. */
export const LEAVES: readonly { x: number; y: number }[] = [{ x: 1060, y: 60 }, { x: 1310, y: 196 }, { x: 1440, y: 424 }, { x: 560, y: 310 }, { x: 80, y: 700 }, { x: 1420, y: 840 }];

/** Where squirrels wait in the dark. */
export const NESTS: readonly { x: number; y: number }[] = [
  { x: 310, y: 150 }, { x: 740, y: FLOORS.first }, { x: 1150, y: FLOORS.first }, { x: -330, y: 150 }, { x: 890, y: 235 },
  { x: 1030, y: 650 }, { x: 700, y: FLOORS.second }, { x: 1000, y: FLOORS.second }, { x: 300, y: 690 }, { x: 1500, y: FLOORS.second },
  { x: 900, y: 1120 }, { x: 750, y: 1196 }, { x: 1040, y: 1348 },
];

/** The picture behind glass with nothing but eyes and a smile; what falls out of it falls to `floor`. */
export const GRIN = { x: 590, y: 452, floor: 540 };
/** The three big holes of the arena. */
export const GATES: readonly number[] = [200, 733, 1266];
/** Below this height the ledges break when the fight begins: nobody gets up again. */
export const BREAKS = 1200;
/** Up there, out of reach, squirrels sit and throw nuts. */
export const PERCHES: readonly { x: number; y: number }[] = [0, 400, 800, 1200].map((x) => ({ x, y: ARENA - 205 }));

/** The shorter way round from one place to another, below zero to the left. */
export function asideOf(from: number, to: number): number {
  const away = (((to - from) % ROUND) + ROUND) % ROUND;
  return away > ROUND / 2 ? away - ROUND : away;
}
