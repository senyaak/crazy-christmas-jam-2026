import type { Language } from './text/language';

/** Keys of loaded files. */
export enum Asset {
  Elfos = 'elfos',
  ElfosAnimations = 'elfos-anims',
  ElfosFalling = 'elfos-falling',
  PitWall = 'pit-wall',
  PitBack = 'pit-back',
  SoundButtons = 'sound-buttons',
  Booth = 'booth',
  Stand = 'race-stand',
  Reindeer = 'reindeer',
  Shouting = 'elfos-shouting',
  MenuMusic = 'menu-music',
  IntroMusic = 'intro-music',
  LobbyMusic = 'lobby-music',
  RaceMusic = 'race-music',
  Crowd = 'crowd',
  Chatter = 'chatter',
  Gallop = 'gallop',
  Good = 'good',
  Bad = 'bad',
  Won = 'won',
  Bump1 = 'bump-1',
  Bump2 = 'bump-2',
  Bump3 = 'bump-3',
}

/** The size of one picture in the sheet of the sound buttons. */
export const SOUND_BUTTON = { frameWidth: 36, frameHeight: 32 };

/** The size of one reindeer in its sheet: a row for each number, two steps of the gallop. */
export const REINDEER = { frameWidth: 64, frameHeight: 60 };

/** The frames of the story, one for each line of Santa; the fifth stays dark. */
export const INTRO_PICTURES = ['intro-1', 'intro-2', 'intro-3', 'intro-4', null, 'intro-6', 'intro-7'] as const;

export function introLine(frame: number, language: Language): string {
  return `intro-${frame + 1}-${language}`;
}

export enum Walk {
  Down = 'elfos/down',
  Left = 'elfos/left',
  Right = 'elfos/right',
  Up = 'elfos/up',
}
