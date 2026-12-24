import type * as Phaser from 'phaser';
import { Suit } from '../cards/CardGame';
import { fileUrl } from '../files';
import { Complaint } from '../race/Race';
import { Language, language } from '../text/language';
import { Line } from '../story/stories';
import { CaterpillarPassage } from '../text/dialogue/caterpillar';
import { lineLength, speak } from './effects';
import { isOn, SoundKind } from './settings';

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
  /** What Santa tells between their words. */
  CatPipe = 'cat-pipe',
  CatSmoke = 'cat-smoke',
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
  DeerTired1 = 'deer-tired-1',
  DeerTired2 = 'deer-tired-2',
  DeerTired3 = 'deer-tired-3',
  DeerTired4 = 'deer-tired-4',
  DeerWhy1 = 'deer-why-1',
  DeerWhy2 = 'deer-why-2',
  DeerWhy3 = 'deer-why-3',
  DeerWhy4 = 'deer-why-4',
  DeerLost1 = 'deer-lost-1',
  DeerLost2 = 'deer-lost-2',
  DeerLost3 = 'deer-lost-3',
  DeerLost4 = 'deer-lost-4',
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
  QueenTreason = 'queen-treason',
  QueenDestroy = 'queen-destroy',
  QueenTake = 'queen-take',
  QueenTakeTwo = 'queen-take-two',
  QueenSkip = 'queen-skip',
  QueenSwap = 'queen-swap',
  QueenHurt = 'queen-hurt',
  QueenHead = 'queen-head',
  QueenWrong = 'queen-wrong',
  QueenHearts = 'queen-hearts',
  QueenSpades = 'queen-spades',
  QueenDiamonds = 'queen-diamonds',
  QueenClubs = 'queen-clubs',
  QueenWait1 = 'queen-wait-1',
  QueenWait2 = 'queen-wait-2',
  QueenWait3 = 'queen-wait-3',
  QueenWait4 = 'queen-wait-4',
  Card1 = 'card-1',
  Card2 = 'card-2',
  Card3 = 'card-3',
  Card4 = 'card-4',
  Card5 = 'card-5',
  Card6 = 'card-6',
  Card7 = 'card-7',
  Card8 = 'card-8',
}

export const WANTS: Record<Suit, Voice> = { [Suit.Hearts]: Voice.QueenHearts, [Suit.Spades]: Voice.QueenSpades, [Suit.Diamonds]: Voice.QueenDiamonds, [Suit.Clubs]: Voice.QueenClubs };

/** In the order of the words in the texts. */
export const WAITS: readonly Voice[] = [Voice.QueenWait1, Voice.QueenWait2, Voice.QueenWait3, Voice.QueenWait4];
export const LAID: readonly Voice[] = [Voice.Card1, Voice.Card2, Voice.Card3, Voice.Card4, Voice.Card5, Voice.Card6, Voice.Card7, Voice.Card8];

/** What is said in a dialogue: by the one who answers and by Santa, by the name of the passage, and by Elfos, by where his choice leads. A passage without a voice is only read. */
interface Spoken {
  answers: ReadonlyMap<string, Voice | readonly Voice[]>;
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
  answers: new Map<string, Voice | readonly Voice[]>([
    [CaterpillarPassage.Start, Voice.CatStart], ['Elfos', Voice.CatElfos], ['Batman', [Voice.CatPipe, Voice.CatBatman]], ['intro_done', Voice.CatDone], [CaterpillarPassage.Attack, Voice.DrAttack], ['way_home', Voice.CatHome], ['finish', Voice.CatSmoke],
  ]),
  choices: new Map([['Elfos', Voice.ElfElfos], ['Batman', Voice.ElfBatman], [CaterpillarPassage.Attack, Voice.ElfAttack], ['way_home', Voice.ElfHome], ['finish', Voice.ElfPath]]),
};

/** What is said in a passage, one after the other. */
export function answersOf({ answers }: Spoken, passage: string): readonly Voice[] {
  return [answers.get(passage) ?? []].flat();
}

/** `says` has a voice for each reindeer. */
export const COMPLAINTS: Record<Complaint, { says: readonly Voice[]; help: readonly Voice[]; harm: readonly Voice[] }> = {
  [Complaint.Tired]: { says: [Voice.DeerTired1, Voice.DeerTired2, Voice.DeerTired3, Voice.DeerTired4], help: [Voice.TiredHelp1, Voice.TiredHelp2], harm: [Voice.TiredHarm1, Voice.TiredHarm2] },
  [Complaint.Why]: { says: [Voice.DeerWhy1, Voice.DeerWhy2, Voice.DeerWhy3, Voice.DeerWhy4], help: [Voice.WhyHelp1, Voice.WhyHelp2], harm: [Voice.WhyHarm1, Voice.WhyHarm2] },
  [Complaint.Lost]: { says: [Voice.DeerLost1, Voice.DeerLost2, Voice.DeerLost3, Voice.DeerLost4], help: [Voice.LostHelp1, Voice.LostHelp2], harm: [Voice.LostHarm1, Voice.LostHarm2] },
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
/** What each scene is saying: until when, by its clock, and how to cut it short. */
const mouths = new WeakMap<Phaser.Scene, { ends: number; stop: () => void }>();

/** Says one voice after the other, instead of what the scene was saying. Returns how long all of it lasts, in ms. */
export function say(scene: Phaser.Scene, ...voices: readonly (Voice | undefined)[]): number {
  hush(scene);
  return sayAfter(scene, ...voices);
}

/** The same, but whoever is speaking in the scene is heard to the end first. Returns when all of it is over, in ms from now. */
export function sayAfter(scene: Phaser.Scene, ...voices: readonly (Voice | undefined)[]): number {
  const before = mouths.get(scene);
  const files = voices.filter((voice) => voice !== undefined).map((voice) => spokenFile(scene, voice));
  const stops: (() => void)[] = [];
  if (before !== undefined) stops.push(before.stop);
  let at = before === undefined ? 0 : Math.max(0, before.ends - scene.time.now);
  for (const file of files) {
    const timer = scene.time.delayedCall(at, () => {
      stops.push(speak(scene, file));
    });
    stops.push(() => timer.remove());
    at += lineLength(scene, file) + PAUSE_MS;
  }
  mouths.set(scene, {
    ends: scene.time.now + at,
    stop: () => {
      for (const stop of stops) stop();
    },
  });
  return at;
}

/** How long the scene still speaks, in ms; nobody waits for a voice that is off. */
export function stillSays(scene: Phaser.Scene): number {
  const said = mouths.get(scene);
  return said === undefined || !isOn(SoundKind.Voices) ? 0 : Math.max(0, said.ends - scene.time.now);
}

export function hush(scene: Phaser.Scene): void {
  const said = mouths.get(scene);
  if (said !== undefined) said.stop();
  mouths.delete(scene);
}
