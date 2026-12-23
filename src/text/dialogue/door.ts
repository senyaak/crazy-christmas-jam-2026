import { type Dialogue, readTwine } from '../../dialogue/Dialogue';
import { Language, language } from '../language';
import de from './door.de.html?raw';
import en from './door.en.html?raw';
import ru from './door.ru.html?raw';

/** The passages that the game itself opens. Slaps and shocks are numbered from 1. */
export enum DoorPassage {
  Start = 'Start',
  Slap = 'Slap',
  Shock = 'Shock',
  FactoryReset = 'Factory Reset',
}

const NEEDED = [DoorPassage.Start, `${DoorPassage.Slap} 1`, `${DoorPassage.Shock} 1`, DoorPassage.FactoryReset];

const DIALOGUES: Record<Language, Dialogue> = {
  [Language.English]: readTwine('door.en', en, NEEDED),
  [Language.Russian]: readTwine('door.ru', ru, NEEDED),
  [Language.German]: readTwine('door.de', de, NEEDED),
};

export function doorDialogue(of: Language = language()): Dialogue {
  return DIALOGUES[of];
}

/** How many numbered passages of a kind there are. */
export function countOf(kind: DoorPassage.Slap | DoorPassage.Shock): number {
  let count = 0;
  while (doorDialogue().has(`${kind} ${count + 1}`)) count += 1;
  return count;
}
