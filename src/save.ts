import { type Health, START_HP } from './health';
import { readStored, writeStored } from './storage';

const STORAGE_KEY = 'elfos-in-wonderland/save';

/** Where "Continue" goes on. */
export enum Checkpoint {
  Booth = 'booth',
  Cellar = 'cellar',
  Landing = 'landing',
  Door = 'door',
  River = 'river',
  Beach = 'beach',
  Tea = 'tea',
  Host = 'host',
  Caterpillar = 'caterpillar',
  Clouds = 'clouds',
  /** All there is has been played. */
  End = 'after-clouds',
}

/** What is hidden in the game. */
export enum Collectable {
  Dr47 = 'dr47',
  /** Of Alice, in the river. */
  Shoe = 'shoe',
  /** The golden one, in the crowns. */
  Acorn = 'acorn',
}

/** What the player has managed to do. Nobody tells that there is such a thing, until it is done. */
export enum Achievement {
  /** To earn it in the fight with the skeleton, and to lose it before the caterpillar. */
  LockRespect = 'lock-respect',
}

export interface Save {
  /** When the game was started, in ms since 1970. */
  startedAt: number;
  checkpoint: Checkpoint;
  /** The furthest place the player has ever come to; a new game keeps it. */
  furthest: Checkpoint;
  /** Whether the panel of the door goes with Elfos. */
  dr47: boolean;
  /** What Elfos has found since the new game; when he plays a stage again he still has it. */
  found: readonly Collectable[];
  /** A new game keeps them. */
  achievements: readonly Achievement[];
}

const ORDER = Object.values(Checkpoint);

function further(one: Checkpoint, other: Checkpoint): Checkpoint {
  return ORDER.indexOf(one) > ORDER.indexOf(other) ? one : other;
}

/** What stood in the save when there was no more of the game yet: these go on now. */
const OLD_ENDS: ReadonlyMap<unknown, Checkpoint> = new Map([['end', Checkpoint.Beach], ['after-tea', Checkpoint.Host], ['after-host', Checkpoint.Caterpillar]]);

function parseCheckpoint(value: unknown): Checkpoint {
  const now = OLD_ENDS.get(value);
  if (now !== undefined) return now;
  const checkpoint = Object.values(Checkpoint).find((known) => known === value);
  if (checkpoint === undefined) throw new Error(`there is no checkpoint ${String(value)}`);
  return checkpoint;
}

function parseFurthest(data: object, checkpoint: Checkpoint): Checkpoint {
  if ('furthest' in data) return further(parseCheckpoint(data.furthest), checkpoint);
  // Older saves know only whether the pit was ever reached
  return 'chaptersDone' in data && data.chaptersDone !== 0 ? further(Checkpoint.Landing, checkpoint) : checkpoint;
}

function parseFound(data: object): Collectable[] {
  if ('found' in data && Array.isArray(data.found)) {
    const found: readonly unknown[] = data.found;
    return Object.values(Collectable).filter((one) => found.includes(one));
  }
  // Older saves have a line for each
  return Object.values(Collectable).filter((one) => Object.entries(data).some(([key, value]) => key === one && value === true));
}

function parseAchievements(data: object): Achievement[] {
  if (!('achievements' in data) || !Array.isArray(data.achievements)) return [];
  const done: readonly unknown[] = data.achievements;
  return Object.values(Achievement).filter((one) => done.includes(one));
}

function parseSave(data: unknown): Save {
  if (typeof data !== 'object' || data === null || !('startedAt' in data) || typeof data.startedAt !== 'number') {
    throw new Error('it is not a save of this game');
  }
  // Older saves have less
  const checkpoint = 'checkpoint' in data ? parseCheckpoint(data.checkpoint) : Checkpoint.Booth;
  return {
    startedAt: data.startedAt,
    checkpoint,
    furthest: parseFurthest(data, checkpoint),
    dr47: 'dr47' in data && data.dr47 === true,
    found: parseFound(data),
    achievements: parseAchievements(data),
  };
}

/** The save, or null when there is none or it cannot be read. */
export function readSave(): Save | null {
  return readStored(STORAGE_KEY, 'the save', parseSave);
}

function writeSave(save: Save): void {
  writeStored(STORAGE_KEY, 'the game', save);
}

function newSave(): Save {
  return { startedAt: Date.now(), checkpoint: Checkpoint.Booth, furthest: Checkpoint.Booth, dr47: false, found: [], achievements: [] };
}

export function startNewGame(): void {
  const old = readSave();
  writeSave(old === null ? newSave() : { ...newSave(), furthest: old.furthest, achievements: old.achievements });
}

function savedOrNew(): Save {
  const save = readSave();
  return save === null ? newSave() : save;
}

export function reach(checkpoint: Checkpoint): void {
  const save = readSave();
  if (save !== null && save.checkpoint === checkpoint) return;
  const old = savedOrNew();
  writeSave({ ...old, checkpoint, furthest: further(old.furthest, checkpoint) });
}

/** To play from there, as if the player had just come there; what is found stays. DR-47 comes along only from the door on. */
export function jumpTo(checkpoint: Checkpoint): void {
  const old = savedOrNew();
  const isBehindDoor = ORDER.indexOf(checkpoint) > ORDER.indexOf(Checkpoint.Door);
  writeSave({ ...old, checkpoint, furthest: further(old.furthest, checkpoint), dr47: old.dr47 && isBehindDoor });
}

export function passDoor(dr47: boolean): void {
  reach(Checkpoint.River);
  writeSave({ ...savedOrNew(), dr47 });
  if (dr47) keep(Collectable.Dr47);
}

export function hasFound(what: Collectable): boolean {
  const save = readSave();
  return save !== null && save.found.includes(what);
}

export function keep(what: Collectable): void {
  if (hasFound(what)) return;
  const old = savedOrNew();
  writeSave({ ...old, found: [...old.found, what] });
}

export function hasDr47(): boolean {
  const save = readSave();
  return save !== null && save.dr47;
}

export function hasAchieved(what: Achievement): boolean {
  const save = readSave();
  return save !== null && save.achievements.includes(what);
}

/** Whether it is new. */
export function achieve(what: Achievement): boolean {
  if (hasAchieved(what)) return false;
  const old = savedOrNew();
  writeSave({ ...old, achievements: [...old.achievements, what] });
  return true;
}

/** Everything he has found gives Elfos a cell of health. */
export function fullHp(): number {
  const save = readSave();
  return START_HP + (save === null ? 0 : save.found.length);
}

/** For a stage with this collectable, or with none. */
export function healthFor(what: Collectable | null): Health {
  return { full: fullHp(), grows: what !== null && !hasFound(what) };
}
