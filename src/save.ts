import { readStored, writeStored } from './storage';

const STORAGE_KEY = 'elfos-in-wonderland/save';

/** Where "Continue" goes on. */
export enum Checkpoint {
  Booth = 'booth',
  Cellar = 'cellar',
  /** All there is has been played. */
  End = 'end',
}

export interface Save {
  /** When the game was started, in ms since 1970. */
  startedAt: number;
  checkpoint: Checkpoint;
  /** How many chapters were ever finished; a new game keeps it. */
  chaptersDone: number;
}

function parseCheckpoint(value: unknown): Checkpoint {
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
    // The first saves had neither
    checkpoint: 'checkpoint' in data ? parseCheckpoint(data.checkpoint) : Checkpoint.Booth,
    chaptersDone: 'chaptersDone' in data && typeof data.chaptersDone === 'number' ? data.chaptersDone : 0,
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
  return { startedAt: Date.now(), checkpoint: Checkpoint.Booth, chaptersDone };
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

export function finishChapter(chapter: number): void {
  const save = readSave();
  const old = save === null ? newSave(0) : save;
  writeSave({ ...old, checkpoint: Checkpoint.End, chaptersDone: Math.max(old.chaptersDone, chapter) });
}
