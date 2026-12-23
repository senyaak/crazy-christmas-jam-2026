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
  Cellar = 'cellar-room',
  Landing = 'landing',
  DoorOpen = 'door-open',
  DoorLeaf = 'door-leaf',
  FloodWave = 'flood-wave',
  RiverFire = 'river-fire',
  RiverTree = 'river-tree',
  RiverDodo = 'river-dodo',
  RiverShoe = 'river-shoe',
  ElfosDrowning = 'elfos-drowning',
  MenuMusic = 'menu-music',
  IntroMusic = 'intro-music',
  LobbyMusic = 'lobby-music',
  RaceMusic = 'race-music',
  CellarMusic = 'cellar-music',
  SurfMusic = 'surf-music',
  WonderlandMusic = 'wonderland-music',
  Crowd = 'crowd',
  Chatter = 'chatter',
  Gallop = 'gallop',
  Good = 'good',
  Bad = 'bad',
  Won = 'won',
  Fall = 'fall',
  Slap = 'slap',
  Shock = 'shock',
  Key = 'key',
  Robot = 'robot',
  Hatch = 'hatch',
  Clank = 'clank',
  Splash = 'splash',
  Rumble = 'rumble',
  Wave = 'wave',
  River = 'river',
  Whoosh = 'whoosh',
  Bump1 = 'bump-1',
  Bump2 = 'bump-2',
  Bump3 = 'bump-3',
}

/** The size of one picture in the sheet of the sound buttons. */
export const SOUND_BUTTON = { frameWidth: 36, frameHeight: 32 };

/** The size of one reindeer in its sheet: a row for each number, two steps of the gallop. */
export const REINDEER = { frameWidth: 64, frameHeight: 60 };

export enum Walk {
  Down = 'elfos/down',
  Left = 'elfos/left',
  Right = 'elfos/right',
  Up = 'elfos/up',
}
