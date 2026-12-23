/** Keys of loaded files. */
export enum Asset {
  Elfos = 'elfos',
  ElfosAnimations = 'elfos-anims',
  ElfosFalling = 'elfos-falling',
  PitWall = 'pit-wall',
  PitBack = 'pit-back',
  SoundButtons = 'sound-buttons',
  MenuMusic = 'menu-music',
  Bump1 = 'bump-1',
  Bump2 = 'bump-2',
  Bump3 = 'bump-3',
}

/** The size of one picture in the sheet of the sound buttons. */
export const SOUND_BUTTON = { frameWidth: 36, frameHeight: 32 };

export enum Walk {
  Down = 'elfos/down',
  Left = 'elfos/left',
  Right = 'elfos/right',
  Up = 'elfos/up',
}
