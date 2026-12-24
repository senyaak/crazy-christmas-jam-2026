import type * as Phaser from 'phaser';
import { readStored, writeStored } from '../storage';

const STORAGE_KEY = 'elfos-in-wonderland/sound';

export enum SoundKind {
  Music = 'music',
  Effects = 'effects',
  Voices = 'voices',
}

export interface SoundSettings extends Record<SoundKind, boolean> {
  /** How loud everything is, from 0 to 1. */
  volume: number;
}

const FIRST_VOLUME = 0.5;

function parseSettings(data: unknown): SoundSettings {
  if (
    typeof data !== 'object' || data === null
    || !('music' in data) || typeof data.music !== 'boolean'
    || !('effects' in data) || typeof data.effects !== 'boolean'
  ) {
    throw new Error('it is not the sound settings of this game');
  }
  // Older settings have no volume
  const loud = 'volume' in data && typeof data.volume === 'number' ? Math.min(Math.max(data.volume, 0), 1) : FIRST_VOLUME;
  // In older ones the voices are effects
  const voices = 'voices' in data && typeof data.voices === 'boolean' ? data.voices : data.effects;
  return { [SoundKind.Music]: data.music, [SoundKind.Effects]: data.effects, [SoundKind.Voices]: voices, volume: loud };
}

const settings: SoundSettings = readStored(STORAGE_KEY, 'the sound settings', parseSettings)
  ?? { [SoundKind.Music]: true, [SoundKind.Effects]: true, [SoundKind.Voices]: true, volume: FIRST_VOLUME };

export function isOn(kind: SoundKind): boolean {
  return settings[kind];
}

export function setOn(kind: SoundKind, on: boolean): void {
  settings[kind] = on;
  writeStored(STORAGE_KEY, 'the sound settings', settings);
}

export function volume(): number {
  return settings.volume;
}

export function setVolume(scene: Phaser.Scene, loud: number): void {
  settings.volume = loud;
  applyVolume(scene);
  writeStored(STORAGE_KEY, 'the sound settings', settings);
}

/** The ear hears half the volume as nearly as loud: squared, the steps sound even. */
export function applyVolume(scene: Phaser.Scene): void {
  scene.sound.volume = settings.volume ** 2;
}
