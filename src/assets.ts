/** Keys of loaded files. */
export enum Asset {
  Elfos = 'elfos',
  ElfosAnimations = 'elfos-anims',
  ElfosFalling = 'elfos-falling',
  ElfosPoke = 'elfos-poke',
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
  RiverRock = 'river-rock',
  RiverCrab = 'river-crab',
  RiverGull = 'river-gull',
  RiverBoulders = 'river-boulders',
  RiverDodo = 'river-dodo',
  RiverShoe = 'river-shoe',
  Beach = 'beach',
  Wood = 'wood',
  TeaWood = 'tea-wood',
  TeaCup = 'tea-cup',
  TeaPlate = 'tea-plate',
  TeaSquirrel = 'tea-squirrel',
  TeaChipmunk = 'tea-chipmunk',
  TeaBee = 'tea-bee',
  TeaCheese = 'tea-cheese',
  TeaPot = 'tea-pot',
  TeaCake = 'tea-cake',
  TeaChicken = 'tea-chicken',
  TeaBones = 'tea-bones',
  TeaBody = 'tea-body',
  TeaHead = 'tea-head',
  /** Without the hat. */
  TeaSkull = 'tea-skull',
  TeaHat = 'tea-hat',
  /** The armchair with nothing but dust in it, as `TeaBody` else. */
  TeaChair = 'tea-chair',
  Caterpillar = 'caterpillar',
  Pelican = 'pelican',
  /** Of the pelican, blown up; it hangs from the whole length of his beak. */
  Pouch = 'pouch',
  /** A cloud to stand on, and a puff of smoke. */
  Cloud = 'cloud',
  SmallCloud = 'cloud-small',
  Smoke = 'smoke',
  Fog = 'fog',
  /** From the wood up to the stars; the moon is a picture of its own. */
  Sky = 'sky',
  Moon = 'moon',
  Trunk = 'trunk',
  /** It grows to the left, from the trunk. */
  Branch = 'branch',
  /** A straight branch, which lies across the trunk. */
  Log = 'log',
  /** A short branch, for the sides. */
  Twig = 'twig',
  /** The way into the oak. */
  Hollow = 'hollow',
  /** She strikes to the left. */
  Owl = 'owl',
  /** The old toy of Elfos. */
  OakLedge = 'oak-ledge',
  OakLeaves = 'oak-leaves',
  OwlHead = 'owl-head',
  OakBed = 'oak-bed',
  OakTable = 'oak-table',
  OakDresser = 'oak-dresser',
  OakArmchair = 'oak-armchair',
  OakPortrait = 'oak-portrait',
  OakPortrait2 = 'oak-portrait-2',
  /** Portraits of a cat without a face. */
  Cat1 = 'cat-1',
  Cat2 = 'cat-2',
  /** The face of the cat without the cat, and the frame it is in. */
  CatFrame = 'cat-frame',
  CatEyes = 'cat-eyes',
  CatSmile = 'cat-smile',
  ElfosDrowning = 'elfos-drowning',
  MenuMusic = 'menu-music',
  IntroMusic = 'intro-music',
  LobbyMusic = 'lobby-music',
  RaceMusic = 'race-music',
  CellarMusic = 'cellar-music',
  SurfMusic = 'surf-music',
  TeaMusic = 'tea-music',
  WonderlandMusic = 'wonderland-music',
  CaterpillarMusic = 'caterpillar-music',
  SkyMusic = 'sky-music',
  JingleMusic = 'jingle-music',
  OakMusic = 'oak-music',
  BossMusic = 'boss-music',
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
  Smash = 'smash',
  Squeak = 'squeak',
  Buzz = 'buzz',
  Sizzle = 'sizzle',
  Hop = 'hop',
  Kettle = 'kettle',
  Pop = 'pop',
  Hoot = 'hoot',
  Claws = 'claws',
  Laser = 'laser',
  Bump1 = 'bump-1',
  Bump2 = 'bump-2',
  Bump3 = 'bump-3',
}

/** The size of one picture in the sheet of the sound buttons. */
export const SOUND_BUTTON = { frameWidth: 36, frameHeight: 32 };

/** The size of one reindeer in its sheet: a row for each number, two steps of the gallop. */
export const REINDEER = { frameWidth: 64, frameHeight: 60 };

/** The caterpillar as she looks and as she blows, and a pelican with his wings up, half way and down. */
export const SMOKER = { frameWidth: 109, frameHeight: 114 };
export const BIRD = { frameWidth: 123, frameHeight: 121 };

export enum Walk {
  Down = 'elfos/down',
  Left = 'elfos/left',
  Right = 'elfos/right',
  Up = 'elfos/up',
}
