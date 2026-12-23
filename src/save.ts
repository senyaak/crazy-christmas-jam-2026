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
  /** All there is has been played. */
  End = 'after-host',
}

export interface Save {
  /** When the game was started, in ms since 1970. */
  startedAt: number;
  checkpoint: Checkpoint;
  /** How many acts were ever finished; a new game keeps it. */
  chaptersDone: number;
  /** Whether the panel of the door goes with Elfos. */
  dr47: boolean;
  /** Whether Elfos has found the shoe of Alice. */
  shoe: boolean;
  /** Whether he has found the golden acorn in the crowns. */
  acorn: boolean;
}

/** What stood in the save when there was no more of the game yet: these go on now. */
const OLD_ENDS: ReadonlyMap<unknown, Checkpoint> = new Map([['end', Checkpoint.Beach], ['after-tea', Checkpoint.Host]]);

function parseCheckpoint(value: unknown): Checkpoint {
  const further = OLD_ENDS.get(value);
  if (further !== undefined) return further;
  const checkpoint = Object.values(Checkpoint).find((known) => known === value);
  if (checkpoint === undefined) throw new Error(`there is no checkpoint ${String(value)}`);
  return checkpoint;
}

function parseSave(data: unknown): Save {
  if (typeof data !== 'object' || data === null || !('startedAt' in data) || typeof data.startedAt !== 'number') {
    throw new Error('it is not a save of this game');
  }
  return {
    startedAt: data.startedAt,
    // Older saves have less
    checkpoint: 'checkpoint' in data ? parseCheckpoint(data.checkpoint) : Checkpoint.Booth,
    chaptersDone: 'chaptersDone' in data && typeof data.chaptersDone === 'number' ? data.chaptersDone : 0,
    dr47: 'dr47' in data && data.dr47 === true,
    shoe: 'shoe' in data && data.shoe === true,
    acorn: 'acorn' in data && data.acorn === true,
  };
}

/** The save, or null when there is none or it cannot be read. */
export function readSave(): Save | null {
  return readStored(STORAGE_KEY, 'the save', parseSave);
}

function writeSave(save: Save): void {
  writeStored(STORAGE_KEY, 'the game', save);
}

function newSave(chaptersDone: number): Save {
  return { startedAt: Date.now(), checkpoint: Checkpoint.Booth, chaptersDone, dr47: false, shoe: false, acorn: false };
}

export function startNewGame(): void {
  const old = readSave();
  writeSave(newSave(old === null ? 0 : old.chaptersDone));
}

export function reach(checkpoint: Checkpoint): void {
  const save = readSave();
  if (save !== null && save.checkpoint === checkpoint) return;
  writeSave({ ...(save === null ? newSave(0) : save), checkpoint });
}

/** Act one is over, and the next one is there to go on with. */
export function finishActOne(): void {
  const save = readSave();
  const old = save === null ? newSave(0) : save;
  writeSave({ ...old, checkpoint: Checkpoint.Landing, chaptersDone: Math.max(old.chaptersDone, 1) });
}

export function startActTwo(): void {
  finishActOne();
  const save = readSave();
  if (save !== null) writeSave({ ...save, dr47: false, shoe: false, acorn: false });
}

export function passDoor(dr47: boolean): void {
  const save = readSave();
  writeSave({ ...(save === null ? newSave(1) : save), checkpoint: Checkpoint.River, dr47 });
}

export function takeShoe(): void {
  const save = readSave();
  writeSave({ ...(save === null ? newSave(1) : save), shoe: true });
}

export function takeAcorn(): void {
  const save = readSave();
  writeSave({ ...(save === null ? newSave(1) : save), acorn: true });
}
