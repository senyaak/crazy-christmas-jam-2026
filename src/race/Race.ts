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
  /** Another player has shouted the right thing at their own reindeer, or the wrong one. */
  RivalHelped = 'rivalHelped',
  RivalHarmed = 'rivalHarmed',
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

/** Whoever has bet on another reindeer. They are not seen, only what their shouts do. */
interface Rival {
  /** How many of a hundred answers are right. */
  skill: number;
  /** How long until their next answer, in ms. */
  answersIn: number;
  /** How full their bar is on the home stretch, 0 to 1, where they are taking it, and how long until they change their mind, in ms. */
  cheer: number;
  nextCheer: number;
  cheerFor: number;
}

interface Racer {
  progress: number;
  /** Pixels per second when nobody shouts. */
  pace: number;
  /** What the shouts add to the pace; it wears off. */
  spirit: number;
  /** What the reindeer adds to the pace by itself: it runs in spurts. */
  spurt: number;
  /** The spurt it is changing to, and how long until it wants another, in ms. */
  nextSpurt: number;
  spurtLeft: number;
  /** How far the spurts have brought it ahead of an even run, in pixels. */
  ahead: number;
}

export const RACERS = 4;
/** In pixels. */
export const RACE_LENGTH = 5600;
/** Where the questions end and the cheering begins. */
const HOME_STRETCH = 4100;

const PACE = 140;
/** The others are a little faster by themselves: a race that is only watched is lost. */
const RIVAL_LEAD = { min: 1, max: 3 };
const SPIRIT_WEARS_OFF_MS = 2000;
/** For an answer at once: much, as there are only about seven questions in a race while everybody is heard to the end. One in the last moment is worth LATE of it. */
const ANSWERED = 42;
const LATE = 0.2;
const UNANSWERED = -18;

/** The players of the other reindeer: how good each is comes out anew in every race. */
const RIVAL_SKILL = { min: 40, max: 75 };
const RIVAL_ANSWERS_MS = { min: 3000, max: 6000 };
/** How fast they answer, as a part of ANSWER_MS in percent. */
const RIVAL_THINKS = { min: 20, max: 90 };

/** The reindeer pass each other now and then, but what one sees must come from the shouts, not from luck: the further ahead one is, the more likely it eases off. */
const SPURT = 6;
const SPURT_MS = { min: 2000, max: 4500 };
const SPURT_CHANGES_MS = 400;
const EASES_OFF = 0.5;

export const ANSWER_MS = 4500;
const PAUSE_MS = { min: 700, max: 1700 };
const FIRST_QUESTION_MS = 1500;

/** On the home stretch the cheering is speed: a reindeer runs so much faster while its bar is full, and by its part while it is not. */
const CHEER_SPEED = 35;
const CHEER_PER_PRESS = 0.12;
/** The part of the bar that is lost in a second: the fuller it is, the more has to be pressed to keep it so. */
const CHEER_LOSS = 0.85;
/** From here on the bar counts as full, and below the other as no longer full. */
const FULL = 0.97;
const NOT_FULL = 0.8;
/** How full the other players keep their bars, in percent; each wants another height now and then. */
const RIVAL_CHEER = { min: 25, max: 70 };
const RIVAL_CHEER_MS = { min: 900, max: 2200 };
const RIVAL_CHEER_CHANGES_MS = 600;

export class Race {
  readonly racers: Racer[];
  question: Question | null = null;
  /** How full the bar of the player is, 0 to 1. */
  cheer = 0;
  private isFull = false;
  winner: number | null = null;
  onHomeStretch = false;
  private pause = FIRST_QUESTION_MS;
  /** How long somebody is still heard, in ms. */
  talking = 0;
  /** By the number of their reindeer; null for that of the player. */
  private rivals: (Rival | null)[];

  /** `own` is the reindeer the player has bet on. */
  constructor(readonly own: number, private readonly random: Random) {
    this.racers = Array.from({ length: RACERS }, (_, i) => ({
      progress: 0,
      pace: i === own ? PACE : PACE + random.between(RIVAL_LEAD.min, RIVAL_LEAD.max),
      spirit: 0,
      spurt: 0,
      nextSpurt: 0,
      spurtLeft: 0,
      ahead: 0,
    }));
    this.rivals = this.racers.map((_, i) =>
      i === own ? null : { skill: random.between(RIVAL_SKILL.min, RIVAL_SKILL.max), answersIn: random.between(FIRST_QUESTION_MS, RIVAL_ANSWERS_MS.max), cheer: 0, nextCheer: 0, cheerFor: 0 },
    );
  }

  /** How full the bar of the best of the others is, 0 to 1. */
  get fans(): number {
    const rival = this.rivals[this.leader((i) => i !== this.own)];
    return rival === null ? 0 : rival.cheer;
  }

  /** Nobody asks before what is being said has been heard to its end. */
  listen(ms: number): void {
    this.talking = ms;
  }

  step(ms: number): RaceEvent[] {
    if (this.winner !== null) return [];
    this.talking = Math.max(0, this.talking - ms);
    this.racers.forEach((racer, i) => {
      const rival = this.rivals[i];
      const cheer = rival === null ? this.cheer : rival.cheer;
      this.stepSpurt(racer, ms);
      racer.progress += ((racer.pace + racer.spirit + racer.spurt + CHEER_SPEED * cheer) * ms) / 1000;
      racer.spirit *= Math.exp(-ms / SPIRIT_WEARS_OFF_MS);
    });
    if (this.onHomeStretch) this.stepCheers(ms);
    const events = this.onHomeStretch ? [] : [...this.stepQuestion(ms), ...this.stepRivals(ms)];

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
    const { racer, options, left } = this.question;
    const { helps } = options[side];
    this.answer(racer, helps, left);
    this.endQuestion();
    return { racer, helps, good: helps === (racer === this.own) };
  }

  /** One press of the cheering key, which counts on the home stretch. True when the bar has just become full. */
  cheerOn(): boolean {
    if (this.winner !== null || !this.onHomeStretch) return false;
    this.cheer = Math.min(1, this.cheer + CHEER_PER_PRESS);
    if (this.isFull || this.cheer < FULL) return false;
    this.isFull = true;
    return true;
  }

  private answer(racer: number, helps: boolean, left: number): void {
    const effect = ANSWERED * (LATE + (1 - LATE) * (left / ANSWER_MS));
    this.racers[racer].spirit += helps ? effect : -effect;
  }

  /** The other players answer their own reindeer by the same rules as the player. */
  private stepRivals(ms: number): RaceEvent[] {
    const events: RaceEvent[] = [];
    this.rivals.forEach((rival, racer) => {
      // While a reindeer asks aloud, the player answers it
      if (rival === null || (this.question !== null && this.question.racer === racer)) return;
      rival.answersIn -= ms;
      if (rival.answersIn > 0) return;
      const helps = this.random.between(1, 100) <= rival.skill;
      const thinks = this.random.between(RIVAL_THINKS.min, RIVAL_THINKS.max) / 100;
      this.answer(racer, helps, ANSWER_MS * (1 - thinks));
      rival.answersIn = this.random.between(RIVAL_ANSWERS_MS.min, RIVAL_ANSWERS_MS.max);
      events.push({ kind: helps ? RaceEventKind.RivalHelped : RaceEventKind.RivalHarmed, racer });
    });
    return events;
  }

  private stepSpurt(racer: Racer, ms: number): void {
    racer.spurtLeft -= ms;
    if (racer.spurtLeft <= 0) {
      racer.nextSpurt = this.random.between(-SPURT, SPURT) - racer.ahead * EASES_OFF;
      racer.spurtLeft = this.random.between(SPURT_MS.min, SPURT_MS.max);
    }
    racer.spurt += (racer.nextSpurt - racer.spurt) * (1 - Math.exp(-ms / SPURT_CHANGES_MS));
    racer.ahead += (racer.spurt * ms) / 1000;
  }

  private stepQuestion(ms: number): RaceEvent[] {
    if (this.question === null) {
      this.pause -= ms;
      if (this.pause <= 0 && this.talking === 0) this.question = this.ask();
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

  private stepCheers(ms: number): void {
    this.cheer *= Math.exp((-CHEER_LOSS * ms) / 1000);
    if (this.cheer < NOT_FULL) this.isFull = false;
    for (const rival of this.rivals) {
      if (rival === null) continue;
      rival.cheerFor -= ms;
      if (rival.cheerFor <= 0) {
        rival.nextCheer = this.random.between(RIVAL_CHEER.min, RIVAL_CHEER.max) / 100;
        rival.cheerFor = this.random.between(RIVAL_CHEER_MS.min, RIVAL_CHEER_MS.max);
      }
      rival.cheer += (rival.nextCheer - rival.cheer) * (1 - Math.exp(-ms / RIVAL_CHEER_CHANGES_MS));
    }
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
