import { SceneKey } from '../scenes/keys';

/** All that Santa says; the values are the names of the voice files. */
export enum Line {
  Intro1 = 'intro-1',
  Intro2 = 'intro-2',
  Intro3 = 'intro-3',
  Intro4 = 'intro-4',
  Intro5 = 'intro-5',
  Intro6 = 'intro-6',
  Intro7 = 'intro-7',
  Won1 = 'won-1',
  Won2 = 'won-2',
  Won3 = 'won-3',
  Won4 = 'won-4',
  Lost1 = 'lost-1',
  Lost2 = 'lost-2',
  Lost3 = 'lost-3',
  Lost4 = 'lost-4',
  Boss = 'boss',
  Cellar = 'cellar',
  Pea = 'pea',
  Hollow1 = 'hollow-1',
  Hollow2 = 'hollow-2',
  Roses1 = 'roses-1',
  Roses2 = 'roses-2',
  Roses3 = 'roses-3',
  Roses4 = 'roses-4',
  Epilogue1 = 'epilogue-1',
  Epilogue2 = 'epilogue-2',
  Epilogue3 = 'epilogue-3',
  Epilogue4 = 'epilogue-4',
  Epilogue5 = 'epilogue-5',
  Epilogue6 = 'epilogue-6',
  Epilogue7 = 'epilogue-7',
  Crown = 'crown',
  Secret1 = 'secret-1',
  Secret2 = 'secret-2',
  Secret3 = 'secret-3',
}

export enum StoryKey {
  Intro = 'intro',
  Won = 'won',
  Lost = 'lost',
  Hollow = 'hollow',
  Roses = 'roses',
  Epilogue = 'epilogue',
  /** Instead of the epilogue, when everything has been found. */
  Secret = 'secret',
}

/** What else happens while a frame is seen. */
export enum Beat {
  /** The owl shoots past outside. */
  Owl = 'owl',
  /** Eyes blink in the dark. */
  Eyes = 'eyes',
  /** DR-47 is worried. */
  Worries = 'worries',
  /** A quiet music box begins to play. */
  Hope = 'hope',
  /** A squirrel out of the dark. */
  Leaps = 'leaps',
  Laser = 'laser',
  /** The Queen cries for her guard. */
  Treason = 'treason',
  /** The cards line up. */
  March = 'march',
  Smokes = 'smokes',
  /** The earth shakes, and all that he has found flies around Elfos. */
  Chaos = 'chaos',
  /** He is golden. */
  Super = 'super',
}

export interface Frame {
  /** Null when there is nothing to say. */
  line: Line | null;
  beat?: Beat;
  /** The key of the picture; without one the screen is dark. */
  picture: string | null;
  /** The same picture before its light is there. */
  dim?: string;
}

export interface Story {
  frames: readonly Frame[];
  /** The scene that opens after it. */
  next: SceneKey;
}

const withOwnPicture = (line: Line): Frame => ({ line, picture: line });

/** However the bet ends, the morning after is the same. */
const morning = (line: Line): Frame[] => [{ line, picture: 'morning' }, withOwnPicture(Line.Boss)];

const silent = (picture: string, beat?: Beat): Frame => ({ line: null, picture, ...(beat === undefined ? {} : { beat }) });

export const STORIES: Record<StoryKey, Story> = {
  [StoryKey.Intro]: {
    frames: [
      withOwnPicture(Line.Intro1),
      withOwnPicture(Line.Intro2),
      withOwnPicture(Line.Intro3),
      withOwnPicture(Line.Intro4),
      { line: Line.Intro5, picture: null },
      withOwnPicture(Line.Intro6),
      withOwnPicture(Line.Intro7),
    ],
    next: SceneKey.Booth,
  },
  [StoryKey.Won]: {
    frames: [...[Line.Won1, Line.Won2, Line.Won3].map(withOwnPicture), ...morning(Line.Won4)],
    next: SceneKey.Cellar,
  },
  [StoryKey.Lost]: {
    frames: [...[Line.Lost1, Line.Lost2, Line.Lost3].map(withOwnPicture), ...morning(Line.Lost4)],
    next: SceneKey.Cellar,
  },
  [StoryKey.Hollow]: {
    frames: [
      silent('hollow-out', Beat.Owl),
      silent('hollow-down', Beat.Eyes),
      { line: Line.Hollow1, picture: 'hollow-cry', beat: Beat.Worries },
      { ...silent('hollow-glow', Beat.Hope), dim: 'hollow-dim' },
      { line: Line.Hollow2, picture: 'hollow-rudolph' },
      silent('hollow-wipe'),
      silent('hollow-leap', Beat.Leaps),
      silent('hollow-laser', Beat.Laser),
      silent('hollow-burnt', Beat.Smokes),
    ],
    next: SceneKey.Burrow,
  },
  [StoryKey.Roses]: {
    frames: [...[Line.Roses1, Line.Roses2, Line.Roses3, Line.Roses4].map(withOwnPicture), silent('roses-5', Beat.Treason), silent('roses-6', Beat.March)],
    next: SceneKey.Cards,
  },
  [StoryKey.Epilogue]: {
    frames: [Line.Crown, Line.Epilogue1, Line.Epilogue2, Line.Epilogue3, Line.Epilogue4, Line.Epilogue5, Line.Epilogue6, Line.Epilogue7].map(withOwnPicture),
    next: SceneKey.ToBeContinued,
  },
  [StoryKey.Secret]: {
    frames: [withOwnPicture(Line.Crown), silent('secret-glow', Beat.Chaos), silent('secret-super', Beat.Super), ...[Line.Secret1, Line.Secret2, Line.Secret3].map(withOwnPicture)],
    next: SceneKey.ToBeContinued,
  },
};

