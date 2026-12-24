/** What stands on the tables of the tea party. All places are the middle of the foot of a thing, in game pixels from the left end. */

export const TABLE_TOP = 286;
/** One gets up to the lower branches from the table, and to the upper ones from the lower ones. */
export const LOW = TABLE_TOP - 60;
export const HIGH = TABLE_TOP - 120;

/** Floors over the uppermost branches, in the crowns of the trees; from the second on the table is out of the picture. */
const crown = (floor: number): number => HIGH - 60 * floor;
/** The picture goes up so far. */
const CROWN_TOP = -360;
/** So far from the upper edge of the picture he stands when it goes up with him. */
const HEADROOM = 150;

/** Where the upper edge of the picture is when he stands at that height. */
export const viewTop = (y: number): number => Math.min(0, y - HEADROOM);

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
  /** It burns: he can jump over it, but not stand on it. */
  Candle = 'candle',
  /** What Elfos has drunk from, on its side, and what the juice is made of. */
  Mug = 'mug',
  Plums = 'plums',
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

/** So deep lie the splinters where the table has broken apart. */
export const SPLINTERS = TABLE_TOP + 40;

/** Between two pieces the table is broken, and one can fall down. */
export const TABLES: readonly Span[] = [
  { from: -60, to: 1000 },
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
  [Furniture.Pot]: { width: 50, height: 53 },
  [Furniture.Cake]: { width: 64, height: 51 },
  [Furniture.Candle]: { width: 12, height: 26 },
  [Furniture.Mug]: { width: 48, height: 40 },
  [Furniture.Plums]: { width: 28, height: 17 },
};

/** How far the flame of a candle reaches above it. */
export const FLAME = 12;

const stand = (kind: Furniture, x: number, y = TABLE_TOP): Solid => ({ kind, x, y, ...SIZE[kind] });

/** Where the mug has come down that he drank from. */
export const MUG_X = 180;

export const SOLIDS: readonly Solid[] = [
  stand(Furniture.Mug, MUG_X),
  stand(Furniture.Plums, 316),
  stand(Furniture.Pot, 384),
  stand(Furniture.Cake, 1410),
  stand(Furniture.Pot, 1490),
  stand(Furniture.Cake, 2320),
  stand(Furniture.Pot, 3070),
  stand(Furniture.Pot, 3950),
  stand(Furniture.Candle, 460),
  stand(Furniture.Candle, 800, LOW),
  stand(Furniture.Candle, 1960, LOW),
  stand(Furniture.Candle, 3765, LOW),
];

/** Hot tea that was spilled. */
export const PUDDLES: readonly Span[] = [
  { from: 1220, to: 1275 },
  { from: 2160, to: 2210 },
  { from: 3180, to: 3235 },
];

/** Rotten cheese has run over the cloth, and sticks. */
export const CHEESES: readonly Span[] = [
  { from: 1100, to: 1160 },
  { from: 2940, to: 3010 },
];

/** Eaten chickens lie here so close together that nobody jumps over all their sharp bones: the way goes over the branches. */
export const BONES: readonly Span[] = [
  { from: 610, to: 890 },
  { from: 1560, to: 1930 },
  { from: 2470, to: 2790 },
  { from: 3290, to: 3750 },
];

/** A branch he can stand on, and jump onto from below. */
export interface Branch extends Span {
  y: number;
  /** Dry: it breaks off under him, and grows again. */
  brittle: boolean;
}

const branch = (from: number, to: number, y: number): Branch => ({ from, to, y, brittle: false });
const twig = (from: number, to: number, y: number): Branch => ({ from, to, y, brittle: true });

/** The way round, up in the crowns: a ladder of branches that nobody is told of, and then over all the bones. */
export const CROWN: readonly Branch[] = [
  branch(1580, 1650, crown(1)), branch(1660, 1740, crown(2)), branch(1580, 1662, crown(3)), branch(1690, 1940, crown(4)),
  twig(1970, 2050, crown(4)), branch(2080, 2320, crown(5)), branch(2350, 2550, crown(4)), branch(2580, 2800, crown(5)),
  twig(2830, 2910, crown(5)), branch(2940, 3180, crown(4)),
];
/** Only leaves are to be seen here, and the golden acorn is behind them. */
export const NOOK: Branch = branch(2650, 2740, crown(6));
export const GOLDEN = { x: 2695, y: NOOK.y };
/** Leaves before everything, which cover what is behind them; by their middle. The first two hide the ladder, and the like of them hang on all the trees. */
export const LEAVES: readonly { x: number; y: number }[] = [
  { x: 1612, y: 86 }, { x: 1702, y: 22 },
  { x: 770, y: 20 }, { x: 860, y: 52 }, { x: 1935, y: 24 }, { x: 2015, y: 62 }, { x: 2520, y: 26 }, { x: 2875, y: 46 }, { x: 3330, y: 30 }, { x: 3415, y: 14 }, { x: 3735, y: 22 }, { x: 3815, y: 58 },
  { x: 1600, y: -40 }, { x: 1780, y: -110 }, { x: 1905, y: -70 }, { x: 2040, y: -120 }, { x: 2150, y: -170 }, { x: 2290, y: -140 },
  { x: 2440, y: -100 }, { x: 2560, y: -150 }, { x: 2660, y: -215 }, { x: 2735, y: -205 }, { x: 2850, y: -160 }, { x: 2985, y: -100 }, { x: 3130, y: -90 },
];

export const BRANCHES: readonly Branch[] = [
  branch(560, 920, LOW),
  branch(1540, 1690, LOW), branch(1650, 1830, HIGH), branch(1810, 2090, LOW),
  branch(2430, 2580, LOW), twig(2612, 2690, LOW), branch(2540, 2770, HIGH), branch(2740, 2930, LOW),
  branch(3250, 3400, LOW), branch(3370, 3510, HIGH), twig(3550, 3630, HIGH), branch(3650, 3870, LOW),
  ...CROWN, NOOK,
];
/** The trunks these branches grow from; the dry ones hang by themselves. */
export const TREES: readonly number[] = [740, 1672, 1960, 2562, 2830, 3386, 3760];

const dish = (kind: Dish, x: number, y = TABLE_TOP): { dish: Dish; x: number; y: number } => ({ dish: kind, x, y });

/** All of them stand in the way, and cups are high: so there are only plates where it is narrow. */
export const DISHES = [
  dish(Dish.Cup, 260), dish(Dish.Cup, 535), dish(Dish.Plate, 700, LOW),
  dish(Dish.Cup, 1180), dish(Dish.Cup, 1340), dish(Dish.Plate, 1590, LOW), dish(Dish.Plate, 1690, HIGH), dish(Dish.Plate, 1850, LOW),
  dish(Dish.Cup, 2110), dish(Dish.Plate, 2250), dish(Dish.Cup, 2400), dish(Dish.Plate, 2480, LOW), dish(Dish.Plate, 2580, HIGH), dish(Dish.Plate, 2790, LOW),
  dish(Dish.Plate, 2900), dish(Dish.Plate, 3130), dish(Dish.Plate, 3300, LOW), dish(Dish.Plate, 3410, HIGH), dish(Dish.Plate, 3680, LOW),
  // Nothing lies in the last picture: the fight goes on in it
  dish(Dish.Plate, 3862), dish(Dish.Cup, 3904),
  dish(Dish.Plate, 1830, crown(4)), dish(Dish.Plate, 2420, crown(4)),
];

/** Each gives him back a cell. They hang over the uppermost branches, so high that he must jump for them; one is over a dry one. */
export const ACORNS: readonly { x: number; y: number }[] = [{ x: 1745, y: HIGH - 52 }, { x: 2665, y: HIGH - 52 }, { x: 3590, y: HIGH - 52 }];

const critter = (kind: Critter, x: number, y = TABLE_TOP): { critter: Critter; x: number; y: number } => ({ critter: kind, x, y });

export const CRITTERS = [
  critter(Critter.Squirrel, 860, LOW),
  critter(Critter.Squirrel, 1330), critter(Critter.Chipmunk, 1800, HIGH), critter(Critter.Squirrel, 2050, LOW),
  critter(Critter.Squirrel, 2260), critter(Critter.Chipmunk, 2740, HIGH), critter(Critter.Squirrel, 2880, LOW),
  critter(Critter.Squirrel, 3150), critter(Critter.Squirrel, 3480, HIGH), critter(Critter.Chipmunk, 3840, LOW),
  critter(Critter.Squirrel, 4150), critter(Critter.Chipmunk, 4215),
  critter(Critter.Squirrel, 2270, crown(5)), critter(Critter.Chipmunk, 2525, crown(4)), critter(Critter.Squirrel, 3110, crown(4)),
];

/** All that the rules have to know of a place. */
export interface Layout {
  /** Where its left end is in the tea party: what is drawn by chance is the same in both then. */
  startsAt: number;
  width: number;
  tables: readonly Span[];
  solids: readonly Solid[];
  puddles: readonly Span[];
  cheeses: readonly Span[];
  bones: readonly Span[];
  branches: readonly Branch[];
  trees: readonly number[];
  dishes: readonly { dish: Dish; x: number; y: number }[];
  acorns: readonly { x: number; y: number }[];
  golden: { x: number; y: number } | null;
  leaves: readonly { x: number; y: number }[];
  /** How far up the picture goes. */
  top: number;
  critters: readonly { critter: Critter; x: number; y: number }[];
  /** When the first bee comes, and how long it is from one to the next. */
  bees: { first: number; from: number; to: number };
  /** Where Elfos has come to the end; without one something else must end it. */
  goal: number | null;
}

export const TEA_PARTY: Layout = {
  startsAt: 0, width: WORLD_WIDTH, tables: TABLES, solids: SOLIDS, puddles: PUDDLES, cheeses: CHEESES, bones: BONES, branches: BRANCHES, trees: TREES, dishes: DISHES, acorns: ACORNS, golden: GOLDEN, leaves: LEAVES, top: CROWN_TOP, critters: CRITTERS, bees: { first: 7, from: 7, to: 11 }, goal: GOAL_X,
};

/** Where the table is broken, between two pieces of it. */
export function gapsOf(tables: readonly Span[]): Span[] {
  return tables.slice(1).map(({ from }, i) => ({ from: tables[i].to, to: from }));
}

/** What is seen of the tea party when it begins, but for the mug: Elfos drinks from it on this very table. */
export const BEGINNING: Layout = {
  ...TEA_PARTY, tables: TABLES.slice(0, 1), solids: SOLIDS.filter(({ kind, x }) => x < 640 && kind !== Furniture.Mug), dishes: DISHES.filter(({ x }) => x < 640), bones: BONES.slice(0, 1), branches: BRANCHES.slice(0, 1),
  puddles: [], cheeses: [], trees: [],
};

const LAST_SCREEN = WORLD_WIDTH - 640;
const LAST_TABLE = TABLES[TABLES.length - 1];
/** The end of the last table as one screen, and the very same table; it goes on to the left, where squirrels come from. */
export const HOSTS_TABLE: Layout = { startsAt: LAST_SCREEN, width: LAST_TABLE.to - LAST_SCREEN, tables: [{ from: LAST_TABLE.from - LAST_SCREEN, to: LAST_TABLE.to - LAST_SCREEN }], solids: [], puddles: [], cheeses: [], bones: [], branches: [], trees: [], dishes: [], acorns: [], golden: null, leaves: [], top: 0, critters: [], bees: { first: 14, from: 16, to: 24 }, goal: null };
/** The host from the left end of that screen, and from the left end of the tea party. */
export const HOST = { x: HOST_X - LAST_SCREEN, foot: 366 };
