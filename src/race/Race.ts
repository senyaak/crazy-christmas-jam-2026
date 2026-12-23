/** The rules of a race, without a picture: time comes in through step(), shouts and cheers as the player makes them. */

export enum Complaint {
  Tired = 'tired',
  Why = 'why',
  Lost = 'lost',
}

export enum Side {
  Left = 0,
  Right = 1,
}

export enum RaceEventKind {
  /** A reindeer got no answer in time. */
  Unanswered = 'unanswered',
  /** The last part has begun: no more questions, only cheering. */
  HomeStretch = 'homeStretch',
  /** The other fans filled their bar first. */
  OutCheered = 'outCheered',
  Finished = 'finished',
}

export interface RaceEvent {
  kind: RaceEventKind;
  /** The reindeer it happened to; for the home stretch the leader, for the finish the winner. */
  racer: number;
}

export interface Option {
  helps: boolean;
  /** Which of the two ways to say it. */
  variant: 0 | 1;
}

export interface Question {
  racer: number;
  complaint: Complaint;
  options: Record<Side, Option>;
  /** How long the reindeer still waits, in ms. */
  left: number;
}

export interface Random {
  /** A whole number between the two, both included. */
  between(min: number, max: number): number;
}

interface Racer {
  progress: number;
  /** Pixels per second when nobody shouts. */
  pace: number;
  /** What the shouts add to the pace; it wears off. */
  spirit: number;
}

export const RACERS = 4;
/** In pixels. */
export const RACE_LENGTH = 5600;
/** Where the questions end and the cheering begins. */
const HOME_STRETCH = 4100;

const PACE = 140;
/** The others are a little faster by themselves: a race that is only watched is lost. */
const RIVAL_LEAD = { min: 1, max: 8 };
const SPIRIT_WEARS_OFF_MS = 2000;
const ANSWERED = 45;
const UNANSWERED = -35;
const OUT_CHEERED = 45;

export const ANSWER_MS = 4500;
const PAUSE_MS = { min: 700, max: 1700 };
const FIRST_QUESTION_MS = 1500;

/** Presses that fill the player's bar, and what it loses in a second. */
const CHEERS_TO_FILL = 12;
const CHEER_LOSS = 0.06;
const FANS_FILL_MS = { min: 2600, max: 3400 };

export class Race {
  readonly racers: Racer[];
  question: Question | null = null;
  /** How full the two bars are, 0 to 1. */
  cheer = 0;
  fans = 0;
  winner: number | null = null;
  onHomeStretch = false;
  private pause = FIRST_QUESTION_MS;
  private fansFillMs: number;

  /** `own` is the reindeer the player has bet on. */
  constructor(readonly own: number, private readonly random: Random) {
    this.racers = Array.from({ length: RACERS }, (_, i) => ({
      progress: 0,
      pace: i === own ? PACE : PACE + random.between(RIVAL_LEAD.min, RIVAL_LEAD.max),
      spirit: 0,
    }));
    this.fansFillMs = random.between(FANS_FILL_MS.min, FANS_FILL_MS.max);
  }

  step(ms: number): RaceEvent[] {
    if (this.winner !== null) return [];
    for (const racer of this.racers) {
      racer.progress += ((racer.pace + racer.spirit) * ms) / 1000;
      racer.spirit *= Math.exp(-ms / SPIRIT_WEARS_OFF_MS);
    }
    const events = this.onHomeStretch ? this.stepFans(ms) : this.stepQuestion(ms);

    const leader = this.leader(() => true);
    if (!this.onHomeStretch && this.racers[leader].progress >= HOME_STRETCH) {
      this.onHomeStretch = true;
      this.question = null;
      events.push({ kind: RaceEventKind.HomeStretch, racer: leader });
    }
    if (this.racers[leader].progress >= RACE_LENGTH) {
      this.winner = leader;
      this.question = null;
      events.push({ kind: RaceEventKind.Finished, racer: leader });
    }
    return events;
  }

  /** Shouts one of the two answers. Null when nobody asks; else whom it helped or threw off, and whether that suits the player. */
  shout(side: Side): { racer: number; helps: boolean; good: boolean } | null {
    if (this.question === null) return null;
    const { racer, options } = this.question;
    const { helps } = options[side];
    this.racers[racer].spirit += helps ? ANSWERED : -ANSWERED;
    this.endQuestion();
    return { racer, helps, good: helps === (racer === this.own) };
  }

  /** One press of the cheering key, which counts on the home stretch. True when it filled the bar. */
  cheerOn(): boolean {
    if (this.winner !== null || !this.onHomeStretch) return false;
    this.cheer += 1 / CHEERS_TO_FILL;
    if (this.cheer < 1) return false;
    this.racers[this.own].spirit += OUT_CHEERED;
    this.restartCheering();
    return true;
  }

  private stepQuestion(ms: number): RaceEvent[] {
    if (this.question === null) {
      this.pause -= ms;
      if (this.pause <= 0) this.question = this.ask();
      return [];
    }
    this.question.left -= ms;
    if (this.question.left > 0) return [];
    const { racer } = this.question;
    this.endQuestion();
    // The others have fans of their own to answer them
    if (racer !== this.own) return [];
    this.racers[racer].spirit += UNANSWERED;
    return [{ kind: RaceEventKind.Unanswered, racer }];
  }

  private stepFans(ms: number): RaceEvent[] {
    this.cheer = Math.max(0, this.cheer - (CHEER_LOSS * ms) / 1000);
    this.fans += ms / this.fansFillMs;
    if (this.fans < 1) return [];
    const racer = this.leader((i) => i !== this.own);
    this.racers[racer].spirit += OUT_CHEERED;
    this.restartCheering();
    return [{ kind: RaceEventKind.OutCheered, racer }];
  }

  private restartCheering(): void {
    this.cheer = 0;
    this.fans = 0;
    this.fansFillMs = this.random.between(FANS_FILL_MS.min, FANS_FILL_MS.max);
  }

  /** Every other question, more or less, is from the player's own reindeer. */
  private ask(): Question {
    const rivals = this.racers.map((_, i) => i).filter((i) => i !== this.own);
    const racer = this.random.between(0, 1) === 0 ? this.own : rivals[this.random.between(0, rivals.length - 1)];
    const complaints = [Complaint.Tired, Complaint.Why, Complaint.Lost];
    const leftHelps = this.random.between(0, 1) === 0;
    return {
      racer,
      complaint: complaints[this.random.between(0, complaints.length - 1)],
      options: { [Side.Left]: this.option(leftHelps), [Side.Right]: this.option(!leftHelps) },
      left: ANSWER_MS,
    };
  }

  private option(helps: boolean): Option {
    return { helps, variant: this.random.between(0, 1) === 0 ? 0 : 1 };
  }

  private endQuestion(): void {
    this.question = null;
    this.pause = this.random.between(PAUSE_MS.min, PAUSE_MS.max);
  }

  private leader(counts: (racer: number) => boolean): number {
    return this.racers
      .map((_, i) => i)
      .filter(counts)
      .reduce((best, i) => (this.racers[i].progress > this.racers[best].progress ? i : best));
  }
}
