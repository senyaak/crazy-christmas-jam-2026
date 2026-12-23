import type { Complaint } from '../race/Race';
import type { Line } from '../story/stories';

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
  door: {
    hint: string;
    next: string;
    joined: string;
  };
  toBeContinued: {
    title: string;
    hint: string;
  };
  chapterEnd: {
    title: string;
    hint: string;
  };
}
