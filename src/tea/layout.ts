/** What stands on the tables of the tea party. All places are the middle of the foot of a thing, in game pixels from the left end. */

export const TABLE_TOP = 286;

export interface Span {
  from: number;
  to: number;
}

export interface Box {
  x: number;
  /** The height of its foot in the picture. */
  y: number;
  width: number;
  height: number;
}

export enum Furniture {
  Pot = 'pot',
  Cake = 'cake',
}

export interface Solid extends Box {
  kind: Furniture;
}

export enum Dish {
  Cup = 'cup',
  Plate = 'plate',
  /** Of the one in the hat. */
  Head = 'head',
}

export enum Critter {
  Squirrel = 'squirrel',
  Chipmunk = 'chipmunk',
}

/** Between two tables one can fall down. */
export const TABLES: readonly Span[] = [
  { from: 0, to: 1000 },
  { from: 1066, to: 1960 },
  { from: 2030, to: 2800 },
  { from: 2872, to: 3760 },
  { from: 3830, to: 4440 },
];
export const WORLD_WIDTH = 4640;
/** Here sits the one in the hat, and the stage is over. */
export const HOST_X = 4485;
export const GOAL_X = 4310;

const SIZE: Record<Furniture, { width: number; height: number }> = {
  [Furniture.Pot]: { width: 50, height: 52 },
  [Furniture.Cake]: { width: 64, height: 49 },
};

const stand = (kind: Furniture, x: number): Solid => ({ kind, x, y: TABLE_TOP, ...SIZE[kind] });

export const SOLIDS: readonly Solid[] = [
  stand(Furniture.Pot, 760),
  stand(Furniture.Cake, 1420),
  stand(Furniture.Pot, 1492),
  stand(Furniture.Cake, 2330),
  stand(Furniture.Pot, 3060),
  stand(Furniture.Cake, 3420),
  stand(Furniture.Pot, 4010),
];

/** Hot tea that was spilled. */
export const PUDDLES: readonly Span[] = [
  { from: 570, to: 620 },
  { from: 1220, to: 1275 },
  { from: 1735, to: 1785 },
  { from: 2160, to: 2210 },
  { from: 2530, to: 2590 },
  { from: 3210, to: 3265 },
  { from: 3570, to: 3625 },
  { from: 4110, to: 4165 },
];

/** Rotten cheese has run over the cloth, and sticks. */
export const CHEESES: readonly Span[] = [
  { from: 860, to: 940 },
  { from: 1590, to: 1670 },
  { from: 2660, to: 2740 },
  { from: 2930, to: 3000 },
  { from: 3660, to: 3730 },
];

export const DISHES: readonly { dish: Dish; x: number }[] = [
  { dish: Dish.Cup, x: 260 }, { dish: Dish.Plate, x: 420 }, { dish: Dish.Cup, x: 500 }, { dish: Dish.Plate, x: 690 }, { dish: Dish.Cup, x: 830 },
  { dish: Dish.Cup, x: 1110 }, { dish: Dish.Plate, x: 1170 }, { dish: Dish.Cup, x: 1340 }, { dish: Dish.Plate, x: 1575 }, { dish: Dish.Cup, x: 1690 }, { dish: Dish.Plate, x: 1860 },
  { dish: Dish.Cup, x: 2080 }, { dish: Dish.Plate, x: 2120 }, { dish: Dish.Cup, x: 2260 }, { dish: Dish.Cup, x: 2440 }, { dish: Dish.Plate, x: 2630 },
  { dish: Dish.Plate, x: 2900 }, { dish: Dish.Cup, x: 3140 }, { dish: Dish.Plate, x: 3180 }, { dish: Dish.Cup, x: 3330 }, { dish: Dish.Plate, x: 3500 }, { dish: Dish.Cup, x: 3645 },
  { dish: Dish.Cup, x: 3880 }, { dish: Dish.Plate, x: 3930 }, { dish: Dish.Cup, x: 4090 },
];

export const CRITTERS: readonly { critter: Critter; x: number }[] = [
  { critter: Critter.Squirrel, x: 640 }, { critter: Critter.Chipmunk, x: 880 },
  { critter: Critter.Squirrel, x: 1330 }, { critter: Critter.Squirrel, x: 1700 }, { critter: Critter.Chipmunk, x: 1880 },
  { critter: Critter.Squirrel, x: 2260 }, { critter: Critter.Chipmunk, x: 2690 },
  { critter: Critter.Squirrel, x: 3160 }, { critter: Critter.Squirrel, x: 3530 }, { critter: Critter.Chipmunk, x: 3650 },
  { critter: Critter.Squirrel, x: 3950 }, { critter: Critter.Chipmunk, x: 4215 },
];

/** All that the rules have to know of a place. */
export interface Layout {
  width: number;
  tables: readonly Span[];
  solids: readonly Solid[];
  puddles: readonly Span[];
  cheeses: readonly Span[];
  dishes: readonly { dish: Dish; x: number }[];
  critters: readonly { critter: Critter; x: number }[];
  /** When the first bee comes, and how long it is from one to the next. */
  bees: { first: number; from: number; to: number };
  /** Where Elfos has come to the end; without one something else must end it. */
  goal: number | null;
}

export const TEA_PARTY: Layout = {
  width: WORLD_WIDTH, tables: TABLES, solids: SOLIDS, puddles: PUDDLES, cheeses: CHEESES, dishes: DISHES, critters: CRITTERS, bees: { first: 7, from: 7, to: 11 }, goal: GOAL_X,
};

/** The end of the last table as one screen; it goes on to the left, where squirrels come from. */
export const HOSTS_TABLE: Layout = { width: 440, tables: [{ from: -80, to: 440 }], solids: [], puddles: [], cheeses: [], dishes: [], critters: [], bees: { first: 14, from: 16, to: 24 }, goal: null };
/** The host from the left end of that screen, and from the left end of the tea party. */
export const HOST = { x: HOST_X - (WORLD_WIDTH - 640), foot: 366 };
