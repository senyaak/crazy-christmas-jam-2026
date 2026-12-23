import { Milestone, milestones } from './milestones';

/** The game's one failure reporter: console, a bar on the page, and the milestone tests listen to. */
export function reportFailure(doing: string, error: unknown): void {
  const reason = error instanceof Error ? error.message : String(error);
  const text = `Failed while ${doing}: ${reason}`;
  console.error(text, error);

  const bar = document.getElementById('failure');
  if (bar === null) {
    console.warn('No #failure element on the page to show the failure in');
  } else {
    bar.textContent = text;
    bar.hidden = false;
  }
  milestones.emit(Milestone.Failed, text);
}

export function watchUncaught(): void {
  window.addEventListener('error', (e) => reportFailure('running the game', e.error ?? e.message));
  window.addEventListener('unhandledrejection', (e) => reportFailure('running the game', e.reason));
}
