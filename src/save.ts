import { reportFailure } from './failures';

const STORAGE_KEY = 'elfos-in-wonderland/save';

export interface Save {
  /** When the game was started, in ms since 1970. */
  startedAt: number;
}

function parseSave(text: string): Save {
  const data: unknown = JSON.parse(text);
  if (typeof data !== 'object' || data === null || !('startedAt' in data) || typeof data.startedAt !== 'number') {
    throw new Error('it is not a save of this game');
  }
  return { startedAt: data.startedAt };
}

/** The save, or null when there is none or it cannot be read. */
export function readSave(): Save | null {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    return text === null ? null : parseSave(text);
  } catch (error) {
    reportFailure('reading the save', error);
    return null;
  }
}

export function writeSave(save: Save): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch (error) {
    reportFailure('saving the game', error);
  }
}
