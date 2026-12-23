import { SceneKey } from '../scenes/keys';
import type { Language } from '../text/language';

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
}

export enum StoryKey {
  Intro = 'intro',
  Won = 'won',
  Lost = 'lost',
}

export interface Frame {
  line: Line;
  /** The key of the picture; without one the screen is dark. */
  picture: string | null;
}

export interface Story {
  frames: readonly Frame[];
  /** The scene that opens after it. */
  next: SceneKey;
}

const withOwnPicture = (line: Line): Frame => ({ line, picture: line });

/** However the bet ends, the morning after is the same. */
const morning = (line: Line): Frame[] => [{ line, picture: 'morning' }, withOwnPicture(Line.Boss)];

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
};

/** The key of the sound of a line. */
export function spoken(line: Line, language: Language): string {
  return `${line}-${language}`;
}
