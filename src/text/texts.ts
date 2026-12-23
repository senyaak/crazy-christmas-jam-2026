import type { Complaint } from '../race/Race';

export interface Answers {
  /** What the reindeer says. */
  says: string;
  /** Two ways to help it, and two ways to throw it off. */
  help: readonly [string, string];
  harm: readonly [string, string];
}

/** All that the game says in the player's language. */
export interface Texts {
  intro: {
    /** What Santa tells, a line for each frame. */
    lines: readonly [string, string, string, string, string, string, string];
    hint: string;
  };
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
    again: string;
  };
}
