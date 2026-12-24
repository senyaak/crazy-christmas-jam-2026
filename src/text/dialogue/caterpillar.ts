import { type Dialogue, readTwine } from '../../dialogue/Dialogue';
import { Language, language } from '../language';
import de from './caterpillar.de.html?raw';
import en from './caterpillar.en.html?raw';
import ru from './caterpillar.ru.html?raw';

/** The passages that the game knows; the others can have any name. */
export enum CaterpillarPassage {
  Start = 'Start',
  /** Elfos sends DR-47 to attack her, and DR-47 answers. */
  Attack = 'attack',
}

const NEEDED = Object.values(CaterpillarPassage);

const DIALOGUES: Record<Language, Dialogue> = {
  [Language.English]: readTwine('caterpillar.en', en, NEEDED),
  [Language.Russian]: readTwine('caterpillar.ru', ru, NEEDED),
  [Language.German]: readTwine('caterpillar.de', de, NEEDED),
};

export function caterpillarDialogue(of: Language = language()): Dialogue {
  return DIALOGUES[of];
}
