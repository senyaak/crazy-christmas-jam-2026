import { readStored, writeStored } from '../storage';

const STORAGE_KEY = 'elfos-in-wonderland/sound';

export enum SoundKind {
  Music = 'music',
  Effects = 'effects',
}

export type SoundSettings = Record<SoundKind, boolean>;

function parseSettings(data: unknown): SoundSettings {
  if (
    typeof data !== 'object' || data === null
    || !('music' in data) || typeof data.music !== 'boolean'
    || !('effects' in data) || typeof data.effects !== 'boolean'
  ) {
    throw new Error('it is not the sound settings of this game');
  }
  return { [SoundKind.Music]: data.music, [SoundKind.Effects]: data.effects };
}

const settings: SoundSettings = readStored(STORAGE_KEY, 'the sound settings', parseSettings)
  ?? { [SoundKind.Music]: true, [SoundKind.Effects]: true };

export function isOn(kind: SoundKind): boolean {
  return settings[kind];
}

export function setOn(kind: SoundKind, on: boolean): void {
  settings[kind] = on;
  writeStored(STORAGE_KEY, 'the sound settings', settings);
}
