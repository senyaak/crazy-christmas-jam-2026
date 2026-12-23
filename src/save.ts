import { readStored, writeStored } from './storage';

const STORAGE_KEY = 'elfos-in-wonderland/save';

export interface Save {
  /** When the game was started, in ms since 1970. */
  startedAt: number;
}

function parseSave(data: unknown): Save {
  if (typeof data !== 'object' || data === null || !('startedAt' in data) || typeof data.startedAt !== 'number') {
    throw new Error('it is not a save of this game');
  }
  return { startedAt: data.startedAt };
}

/** The save, or null when there is none or it cannot be read. */
export function readSave(): Save | null {
  return readStored(STORAGE_KEY, 'the save', parseSave);
}

export function writeSave(save: Save): void {
  writeStored(STORAGE_KEY, 'the game', save);
}
