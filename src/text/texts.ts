import type { Rank, Suit } from '../cards/CardGame';
import type { Complaint } from '../race/Race';
import type { Achievement, Collectable } from '../save';
import type { Line } from '../story/stories';

/** What can be chosen in the menu, the stages and the credits. */
/** The two lists of the collection. */
export enum CollectionTab {
  Things = 'things',
  Achievements = 'achievements',
}

export enum MenuItem {
  NewGame = 'newGame',
  Continue = 'continue',
  Stages = 'stages',
  Collection = 'collection',
  Credits = 'credits',
  EraseAll = 'eraseAll',
  EraseSurely = 'eraseSurely',
  Exit = 'exit',
  StageRaces = 'stageRaces',
  StageCellar = 'stageCellar',
  StageRiver = 'stageRiver',
  StageTea = 'stageTea',
  StageClouds = 'stageClouds',
  StageOak = 'stageOak',
  StageCards = 'stageCards',
  Back = 'back',
  Booth = 'booth',
  Cellar = 'cellar',
  Pit = 'pit',
  Door = 'door',
  River = 'river',
  Beach = 'beach',
  Tea = 'tea',
  Skeleton = 'skeleton',
  Caterpillar = 'caterpillar',
  Clouds = 'clouds',
  Owl = 'owl',
  Hollow = 'hollow',
  Burrow = 'burrow',
  Arena = 'arena',
  Roses = 'roses',
  Cards = 'cards',
  Epilogue = 'epilogue',
  Secret = 'secret',
  /** The two answers to whether the game is to begin anew. */
  KeepGame = 'keep-game',
  StartOver = 'start-over',
  Resume = 'resume',
  ToMenu = 'toMenu',
}

export interface Answers {
  /** What the reindeer says. */
  says: string;
  /** Two ways to help it, and two ways to throw it off. */
  help: readonly [string, string];
  harm: readonly [string, string];
}

/** All that the game says in the player's language. */
export interface Texts {
  santa: Record<Line, string>;
  /** Before a number of percent. */
  loading: string;
  /** On the first screen, under the English words that the jam asks for. */
  disclosure: { all: string; notes: string; press: string };
  menu: {
    items: Record<MenuItem, string>;
    technicalInfo: string;
    cannotExit: string;
    startOver: string;
    /** Before all that is kept is erased. */
    eraseAll: string;
    levels: string;
    collection: {
      things: Record<Collectable, { name: string; about: string }>;
      /** Instead of it, as long as it is not found. */
      missing: string;
      /** Instead of an achievement, as long as it is not done. */
      locked: string;
      tabs: Record<CollectionTab, string>;
      achievements: Record<Achievement, { name: string; about: string }>;
    };
    /** Also the AI disclosure that rule 7 of the jam asks for. */
    credits: {
      sections: readonly { role: string; names: readonly string[] }[];
      last: string;
    };
  };
  storyHint: string;
  booth: {
    question: string;
    bet(number: number): string;
    hint: string;
  };
  race: {
    complaints: Record<Complaint, Answers>;
    you: string;
    fans: string;
    cheer: string;
    /** What Elfos shouts on the home stretch, one after another. */
    cheers(number: number): readonly string[];
    homeStretch: string;
    howTo: readonly string[];
    start: string;
    wins(number: number): string;
    won: string;
    lost: string;
    next: string;
  };
  cellar: {
    howTo: readonly string[];
    start: string;
    good: string;
    bad: string;
    chase: string;
  };
  landingHint: string;
  /** For any of them; it does not say which. */
  collectableFound: string;
  achieved(name: string): string;
  river: {
    hint: string;
    /** DR-47, when he has come along. */
    fromPocket: string;
    /** DR-47 calls for the Mistress when the wave takes him off the door. */
    lost: string;
  };
  /** Between the beach and the tea party. */
  wood: {
    /** Santa. */
    lost: string;
    /** DR-47, when he has come along: he takes the voice of Santa for one in the head of Elfos. */
    dr47: string;
    /** Santa to DR-47. */
    answer: string;
    /** Santa, when nobody disturbs him. */
    onlyWay: string;
  };
  /** DR-47, when Elfos has become small. */
  shrunk: string;
  teaHint: string;
  /** Added to it where there are branches. */
  branchHint: string;
  /** In place of both, when he has a cup in his hands. */
  cupHint: string;
  /** DR-47, when the skeleton is dust: from now on Elfos is his master. */
  impressed: string;
  clouds: {
    hint: string;
    /** In the beak of a pelican. */
    struggle: string;
  };
  oak: {
    hint: string;
    /** At the beginning of the fight with the owl. */
    lure: string;
    /** At a hole in the wall, seen from outside and from inside. */
    inside: string;
    outside: string;
    /** DR-47, while Elfos cries: it asks for its master, or for a meatbag. */
    master: string;
    meatbag: string;
    /** DR-47, when Rudolph has shot. */
    killer: string;
  };
  /** What the Queen says, and what the keys do. */
  cards: {
    /** She cries for her guard. */
    treason: string;
    destroy: string;
    take: string;
    takeTwo: string;
    skip: string;
    swap: string;
    /** He has laid something that hurts her. */
    hurt: string;
    /** She has won. */
    head: string;
    /** She has lost. */
    wrong: string;
    yourTurn: string;
    /** What she says while he thinks, as many as there are voices for it. */
    waits: readonly string[];
    /** What a card says when it is laid, as many as there are voices for it. */
    laid: readonly string[];
    /** He has laid a queen. */
    whichSuit: string;
    /** She has laid one. */
    wants: Record<Suit, string>;
    letters: Record<Rank.Jack | Rank.Queen | Rank.King | Rank.Ace, string>;
    ranks: string;
    /** What the cards do; the words at the edge say how to see it. */
    rules: { hold: string; title: string; skip: string };
    hint: string;
  };
  door: {
    hint: string;
    next: string;
    /** As in the games of Telltale. */
    remembered: string;
  };
  gameOver: {
    hint: string;
  };
  toBeContinued: {
    title: string;
    hint: string;
  };
  /** While he falls from the cellar down the pit. */
  fallHint: string;
}
