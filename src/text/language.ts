import type * as Phaser from 'phaser';
import { readStored, writeStored } from '../storage';
import { de } from './de';
import { en } from './en';
import { ru } from './ru';
import type { Texts } from './texts';

const STORAGE_KEY = 'elfos-in-wonderland/language';
const CHANGED = 'language-changed';

export enum Language {
  English = 'en',
  Russian = 'ru',
  German = 'de',
}

const LANGUAGES = [Language.English, Language.Russian, Language.German];
const TEXTS: Record<Language, Texts> = { [Language.English]: en, [Language.Russian]: ru, [Language.German]: de };

function parseLanguage(data: unknown): Language {
  const found = LANGUAGES.find((language) => language === data);
  if (found === undefined) throw new Error('it is not a language of this game');
  return found;
}

/** The language of the browser when the game speaks it, else English. */
function browserLanguage(): Language {
  return LANGUAGES.find((language) => navigator.language.toLowerCase().startsWith(language)) ?? Language.English;
}

let current = readStored(STORAGE_KEY, 'the language', parseLanguage) ?? browserLanguage();

export function language(): Language {
  return current;
}

export function texts(): Texts {
  return TEXTS[current];
}

export function chooseLanguage(game: Phaser.Game, chosen: Language): void {
  if (chosen === current) return;
  current = chosen;
  writeStored(STORAGE_KEY, 'the language', current);
  game.events.emit(CHANGED);
}

/** Calls back on every change of the language until the scene shuts down. */
export function onLanguageChange(scene: Phaser.Scene, changed: () => void): void {
  scene.game.events.on(CHANGED, changed);
  scene.events.once('shutdown', () => scene.game.events.off(CHANGED, changed));
}
