/** The rules of sorting peas, without a picture: time comes in through step(), the player's choices through sort(). */

export enum Bowl {
  Good = 'good',
  Bad = 'bad',
}

export enum Outcome {
  Right = 'right',
  Wrong = 'wrong',
}

export interface Pea {
  bowl: Bowl;
  /** Which of the pictures of its kind. */
  look: 0 | 1;
}

export interface Random {
  /** A whole number between the two, both included. */
  between(min: number, max: number): number;
}

export const PEAS_TO_SORT = 24;
/** How many peas are seen coming. */
export const WAITING = 5;
/** How long a pea waits to be sorted: the first one, and the last. */
const PATIENCE_MS = { first: 2800, last: 1000 };

export class Sorting {
  /** The first one is to be sorted, the others come after it. */
  readonly peas: Pea[];
  sorted = 0;
  /** How long the first pea still waits, in ms. */
  left = PATIENCE_MS.first;

  constructor(private readonly random: Random) {
    this.peas = Array.from({ length: WAITING + 1 }, () => this.pick());
  }

  get done(): boolean {
    return this.sorted >= PEAS_TO_SORT;
  }

  /** How long a pea waits now: the more are sorted, the shorter. */
  get patience(): number {
    return PATIENCE_MS.first + (PATIENCE_MS.last - PATIENCE_MS.first) * (this.sorted / PEAS_TO_SORT);
  }

  /** Null, or what became of a pea that has waited too long. */
  step(ms: number): Outcome | null {
    if (this.done) return null;
    this.left -= ms;
    return this.left > 0 ? null : this.finish(Outcome.Wrong);
  }

  sort(bowl: Bowl): Outcome | null {
    if (this.done) return null;
    return this.finish(this.peas[0].bowl === bowl ? Outcome.Right : Outcome.Wrong);
  }

  /** A mistake costs a pea that was sorted. */
  private finish(outcome: Outcome): Outcome {
    this.sorted = Math.max(0, this.sorted + (outcome === Outcome.Right ? 1 : -1));
    this.peas.shift();
    this.peas.push(this.pick());
    this.left = this.patience;
    return outcome;
  }

  private pick(): Pea {
    return { bowl: this.random.between(0, 1) === 0 ? Bowl.Good : Bowl.Bad, look: this.random.between(0, 1) === 0 ? 0 : 1 };
  }
}
