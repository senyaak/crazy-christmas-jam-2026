import { type Health, START_HP } from './health';
import { forgetSession } from './session';
import { forgetStored, readStored, writeStored } from './storage';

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
  /** On the branch, in sight of the owl. */
  Oak = 'oak',
  /** The story in the hollow of the oak. */
  Hollow = 'hollow',
  /** The dark way down. */
  Burrow = 'burrow',
  /** The fight with the owl. */
  Arena = 'arena',
  /** The story of the roses, after the oak. */
  Roses = 'after-oak',
  /** The game with the Queen. */
  Cards = 'cards',
  /** All has been played. */
  End = 'the-end',
}

/** What is hidden in the game. */
export enum Collectable {
  /** For the winner of the race. */
  Antlers = 'antlers',
  /** The golden pea, which he keeps for himself. */
  Pea = 'golden-pea',
  Dr47 = 'dr47',
  /** Of Alice, in the river. */
  Shoe = 'shoe',
  /** The golden one, in the crowns. */
  Acorn = 'acorn',
  /** The eyes of the cat of whom only the smile is seen, in the oak. */
  Marbles = 'marbles',
  /** Of the Queen, for whoever beats her. */
  Crown = 'crown',
}

/** What the player has managed to do. Nobody tells that there is such a thing, until it is done. */
export enum Achievement {
  /** To earn it in the fight with the skeleton, and to lose it before the caterpillar. */
  LockRespect = 'lock-respect',
  /** To see the game to its end. */
  Finished = 'finished',
  /** To see it to the other one. */
  SecretEnd = 'secret-end',
}

export interface Save {
  /** When the game was started, in ms since 1970. */
  startedAt: number;
  checkpoint: Checkpoint;
  /** The furthest place the player has ever come to; a new game keeps it. */
  furthest: Checkpoint;
  /** What Elfos has found since the new game; when he plays a stage again he still has it. */
  found: readonly Collectable[];
  /** What of it the player has switched off: it is found, but Elfos does not have it with him. */
  off: readonly Collectable[];
  /** DR-47 calls Elfos a meatbag again, after he has called him a master. */
  lostRespect: boolean;
  /** A new game keeps them. */
  achievements: readonly Achievement[];
}

const ORDER = Object.values(Checkpoint);

function further(one: Checkpoint, other: Checkpoint): Checkpoint {
  return ORDER.indexOf(one) > ORDER.indexOf(other) ? one : other;
}

/** What stood in the save when there was no more of the game yet: these go on now. */
const OLD_ENDS: ReadonlyMap<unknown, Checkpoint> = new Map([['end', Checkpoint.Beach], ['after-tea', Checkpoint.Host], ['after-host', Checkpoint.Caterpillar], ['after-clouds', Checkpoint.Oak]]);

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

function parseOff(data: object): Collectable[] {
  if (!('off' in data) || !Array.isArray(data.off)) return [];
  const off: readonly unknown[] = data.off;
  return Object.values(Collectable).filter((one) => off.includes(one));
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
    found: parseFound(data),
    off: parseOff(data),
    lostRespect: 'lostRespect' in data && data.lostRespect === true,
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
  return { startedAt: Date.now(), checkpoint: Checkpoint.Booth, furthest: Checkpoint.Booth, found: [], off: [], lostRespect: false, achievements: [] };
}

export function startNewGame(): void {
  forgetSession();
  const old = readSave();
  writeSave(old === null ? newSave() : { ...newSave(), furthest: old.furthest, achievements: old.achievements });
}

/** As if nobody had ever played; the language and the sound stay as they are set. */
export function eraseAll(): void {
  forgetSession();
  forgetStored(STORAGE_KEY, 'the save');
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

/** To play from there, as if the player had just come there; what is found stays. */
export function jumpTo(checkpoint: Checkpoint): void {
  forgetSession();
  const old = savedOrNew();
  writeSave({ ...old, checkpoint, furthest: further(old.furthest, checkpoint) });
}

/** Whoever takes DR-47 along from the door wants him. */
export function passDoor(takesDr47: boolean): void {
  reach(Checkpoint.River);
  if (!takesDr47) return;
  keep(Collectable.Dr47);
  switchOn(Collectable.Dr47, true);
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

/** Whether a new game would take something from the player. */
export function hasProgress(): boolean {
  const save = readSave();
  return save !== null && (save.checkpoint !== Checkpoint.Booth || save.found.length > 0);
}

/** Whether nothing is left to be found. */
export function hasFoundAll(): boolean {
  return Object.values(Collectable).every(hasFound);
}

export function isOn(what: Collectable): boolean {
  const save = readSave();
  return save !== null && !save.off.includes(what);
}

/** It counts from the beginning of a stage: one that he is in the middle of begins again. */
export function switchOn(what: Collectable, on: boolean): void {
  forgetSession();
  const old = savedOrNew();
  const others = old.off.filter((one) => one !== what);
  writeSave({ ...old, off: on ? others : [...others, what] });
}

/** Whether DR-47 is in the pocket of Elfos. */
export function hasDr47(): boolean {
  return hasFound(Collectable.Dr47) && isOn(Collectable.Dr47);
}

export function setLostRespect(lost: boolean): void {
  writeSave({ ...savedOrNew(), lostRespect: lost });
}

/** Whether DR-47 takes Elfos for his master. */
export function isMaster(): boolean {
  const save = readSave();
  return save !== null && !save.lostRespect;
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

/** Everything he has found gives Elfos a cell of health, unless it is switched off. */
export function fullHp(): number {
  const save = readSave();
  return START_HP + (save === null ? 0 : save.found.filter((one) => !save.off.includes(one)).length);
}

/** For a stage with this collectable, or with none. */
export function healthFor(what: Collectable | null): Health {
  return { full: fullHp(), grows: what !== null && !hasFound(what) };
}
