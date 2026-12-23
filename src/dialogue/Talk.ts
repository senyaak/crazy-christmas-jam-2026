import type { Choice, Dialogue, Passage } from './Dialogue';

/** Where a talk is. It knows only names, so that it goes on in another language. */
export class Talk {
  passage: string;
  /** The passage whose choices come back after one without any. */
  private choosing: string;

  constructor(start: string) {
    this.passage = start;
    this.choosing = start;
  }

  at(dialogue: Dialogue): Passage {
    const passage = dialogue.get(this.passage);
    if (passage === undefined) throw new Error(`the dialogue has no ${this.passage}`);
    return passage;
  }

  choices(dialogue: Dialogue): readonly Choice[] {
    const own = this.at(dialogue).choices;
    if (own.length > 0) return own;
    const before = dialogue.get(this.choosing);
    return before === undefined ? [] : before.choices;
  }

  goTo(passage: string, dialogue: Dialogue): void {
    this.passage = passage;
    if (this.at(dialogue).choices.length > 0) this.choosing = passage;
  }
}
