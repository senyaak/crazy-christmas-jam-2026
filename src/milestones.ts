export enum Milestone {
  /** All is loaded, and the first screen is open. */
  Ready = 'ready',
  /** The browser lets the game be heard: it does not before the first gesture. */
  SoundOn = 'soundOn',
  /** The voices of another language, which the player has chosen, are there. */
  Voices = 'voices',
  /** Something was reported as a failure. */
  Failed = 'failed',
}

export interface MilestonePayloads {
  [Milestone.Ready]: undefined;
  [Milestone.SoundOn]: undefined;
  [Milestone.Voices]: undefined;
  [Milestone.Failed]: string;
}

type Waiter = { resolve(payload: unknown): void };

/** Things that happened, as promises: the game emits them, tests await them instead of sleeping. */
class Milestones {
  private readonly fired = new Map<Milestone, unknown>();
  private readonly waiters = new Map<Milestone, Waiter[]>();

  emit<M extends Milestone>(milestone: M, payload: MilestonePayloads[M]): void {
    this.fired.set(milestone, payload);
    const waiting = this.waiters.get(milestone) ?? [];
    this.waiters.delete(milestone);
    for (const waiter of waiting) waiter.resolve(payload);
  }

  /** Resolves when the milestone fires, or at once if it already has. */
  when<M extends Milestone>(milestone: M): Promise<MilestonePayloads[M]> {
    return new Promise<MilestonePayloads[M]>((resolve) => {
      if (this.fired.has(milestone)) {
        resolve(this.fired.get(milestone) as MilestonePayloads[M]);
        return;
      }
      const waiter: Waiter = { resolve: (payload) => resolve(payload as MilestonePayloads[M]) };
      this.waiters.set(milestone, [...(this.waiters.get(milestone) ?? []), waiter]);
    });
  }
}

export const milestones = new Milestones();
