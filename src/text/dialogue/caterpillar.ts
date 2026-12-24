import { type Dialogue, readTwine } from '../../dialogue/Dialogue';
import { Language, language } from '../language';
import de from './caterpillar.de.html?raw';
import en from './caterpillar.en.html?raw';
import ru from './caterpillar.ru.html?raw';

/** The passage that the talk begins with. */
export const CATERPILLAR_STARTS = 'Start';

const DIALOGUES: Record<Language, Dialogue> = {
  [Language.English]: readTwine('caterpillar.en', en, [CATERPILLAR_STARTS]),
  [Language.Russian]: readTwine('caterpillar.ru', ru, [CATERPILLAR_STARTS]),
  [Language.German]: readTwine('caterpillar.de', de, [CATERPILLAR_STARTS]),
};

export function caterpillarDialogue(of: Language = language()): Dialogue {
  return DIALOGUES[of];
}
