import type * as Phaser from 'phaser';
import { fileUrl } from '../files';
import { Complaint } from '../race/Race';
import { Language, language } from '../text/language';
import { Line } from '../story/stories';
import { CaterpillarPassage } from '../text/dialogue/caterpillar';
import { lineLength, speak } from './effects';

/** All that is said outside the pictures of Santa's story; the values are the names of the voice files. */
export enum Voice {
  DoorStart = 'door-start',
  DoorWho = 'door-who',
  DoorPlease = 'door-please',
  DoorCode = 'door-code',
  DoorMaster = 'door-master',
  DoorTopics = 'door-topics',
  DoorSlap1 = 'door-slap-1',
  DoorSlap2 = 'door-slap-2',
  DoorSlap3 = 'door-slap-3',
  DoorShock1 = 'door-shock-1',
  DoorShock2 = 'door-shock-2',
  DoorReset = 'door-reset',
  DrRiver = 'dr-river',
  DrWood = 'dr-wood',
  DrShrunk = 'dr-shrunk',
  DrImpressed = 'dr-impressed',
  DrAttack = 'dr-attack',
  DrMaster = 'dr-master',
  DrMeatbag = 'dr-meatbag',
  DrKiller = 'dr-killer',
  DrMistress = 'dr-mistress',
  CatStart = 'cat-start',
  CatElfos = 'cat-elfos',
  CatBatman = 'cat-batman',
  CatDone = 'cat-done',
  CatHome = 'cat-home',
  ElfWho = 'elf-who',
  ElfOpen = 'elf-open',
  ElfCode = 'elf-code',
  ElfMistress = 'elf-mistress',
  ElfForget = 'elf-forget',
  ElfElfos = 'elf-elfos',
  ElfBatman = 'elf-batman',
  ElfAttack = 'elf-attack',
  ElfHome = 'elf-home',
  ElfPath = 'elf-path',
  WoodLost = 'wood-lost',
  WoodAnswer = 'wood-answer',
  WoodWay = 'wood-way',
  DeerTired = 'deer-tired',
  DeerWhy = 'deer-why',
  DeerLost = 'deer-lost',
  TiredHelp1 = 'race-tired-help-1',
  TiredHelp2 = 'race-tired-help-2',
  TiredHarm1 = 'race-tired-harm-1',
  TiredHarm2 = 'race-tired-harm-2',
  WhyHelp1 = 'race-why-help-1',
  WhyHelp2 = 'race-why-help-2',
  WhyHarm1 = 'race-why-harm-1',
  WhyHarm2 = 'race-why-harm-2',
  LostHelp1 = 'race-lost-help-1',
  LostHelp2 = 'race-lost-help-2',
  LostHarm1 = 'race-lost-harm-1',
  LostHarm2 = 'race-lost-harm-2',
  RaceGo = 'race-go',
  QueenOrder = 'queen-order',
  QueenLeft = 'queen-left',
  QueenRight = 'queen-right',
  QueenDown = 'queen-down',
  QueenLie = 'queen-lie',
  QueenStand = 'queen-stand',
  QueenGood = 'queen-good',
  QueenWrong = 'queen-wrong',
  QueenFaster = 'queen-faster',
}

/** What is said in a dialogue: by the one who answers, by the name of the passage, and by Elfos, by where his choice leads. A passage without a voice is only read. */
interface Spoken {
  answers: ReadonlyMap<string, Voice>;
  choices: ReadonlyMap<string, Voice>;
}

export const DOOR_VOICES: Spoken = {
  answers: new Map([
    ['Start', Voice.DoorStart], ['Who', Voice.DoorWho], ['Please', Voice.DoorPlease], ['Code', Voice.DoorCode], ['Master', Voice.DoorMaster], ['Topics', Voice.DoorTopics],
    ['Slap 1', Voice.DoorSlap1], ['Slap 2', Voice.DoorSlap2], ['Slap 3', Voice.DoorSlap3], ['Shock 1', Voice.DoorShock1], ['Shock 2', Voice.DoorShock2], ['Factory Reset', Voice.DoorReset],
  ]),
  choices: new Map([['Who', Voice.ElfWho], ['Please', Voice.ElfOpen], ['Code', Voice.ElfCode], ['Master', Voice.ElfMistress], ['Topics', Voice.ElfForget]]),
};

export const CATERPILLAR_VOICES: Spoken = {
  answers: new Map([
    [CaterpillarPassage.Start, Voice.CatStart], ['Elfos', Voice.CatElfos], ['Batman', Voice.CatBatman], ['intro_done', Voice.CatDone], [CaterpillarPassage.Attack, Voice.DrAttack], ['way_home', Voice.CatHome],
  ]),
  choices: new Map([['Elfos', Voice.ElfElfos], ['Batman', Voice.ElfBatman], [CaterpillarPassage.Attack, Voice.ElfAttack], ['way_home', Voice.ElfHome], ['finish', Voice.ElfPath]]),
};

export const COMPLAINTS: Record<Complaint, { says: Voice; help: readonly Voice[]; harm: readonly Voice[] }> = {
  [Complaint.Tired]: { says: Voice.DeerTired, help: [Voice.TiredHelp1, Voice.TiredHelp2], harm: [Voice.TiredHarm1, Voice.TiredHarm2] },
  [Complaint.Why]: { says: Voice.DeerWhy, help: [Voice.WhyHelp1, Voice.WhyHelp2], harm: [Voice.WhyHarm1, Voice.WhyHarm2] },
  [Complaint.Lost]: { says: Voice.DeerLost, help: [Voice.LostHelp1, Voice.LostHelp2], harm: [Voice.LostHarm1, Voice.LostHarm2] },
};

/** What is said in one language takes a second to load, so only the language of the game is loaded. */
export function loadSpoken(scene: Phaser.Scene, of: Language): void {
  for (const what of [...Object.values(Line), ...Object.values(Voice)]) {
    const file = `${what}-${of}`;
    if (!scene.cache.audio.exists(file)) scene.load.audio(file, fileUrl(`gen/voice/${file}.mp3`));
  }
}

/** The key of what is said. Right after a change of the language its voices are still on their way: until then the old ones speak. */
export function spokenFile(scene: Phaser.Scene, what: Line | Voice): string {
  const wanted = [language(), ...Object.values(Language)].map((of) => `${what}-${of}`);
  const file = wanted.find((one) => scene.cache.audio.exists(one));
  if (file === undefined) throw new Error(`${what} is not loaded in any language`);
  return file;
}

const PAUSE_MS = 120;
/** What each scene is saying, and how to cut it short. */
const mouths = new WeakMap<Phaser.Scene, () => void>();

/** Says one voice after the other, instead of what the scene was saying. Returns how long all of it lasts, in ms. */
export function say(scene: Phaser.Scene, ...voices: readonly (Voice | undefined)[]): number {
  hush(scene);
  const files = voices.filter((voice) => voice !== undefined).map((voice) => spokenFile(scene, voice));
  const stops: (() => void)[] = [];
  let at = 0;
  for (const file of files) {
    const timer = scene.time.delayedCall(at, () => {
      stops.push(speak(scene, file));
    });
    stops.push(() => timer.remove());
    at += lineLength(scene, file) + PAUSE_MS;
  }
  mouths.set(scene, () => {
    for (const stop of stops) stop();
  });
  return at;
}

export function hush(scene: Phaser.Scene): void {
  const stop = mouths.get(scene);
  if (stop !== undefined) stop();
  mouths.delete(scene);
}
