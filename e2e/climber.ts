import { Climb, ClimbEvent, type Controls } from '../src/clouds/Climb';

/** One thing after another: wait, then jump, and run so long to a side. */
interface Move {
  waits: number;
  way: -1 | 0 | 1;
  runs: number;
}

export const FRAMES_PER_SECOND = 60;
const LONGEST = 1.6;
const STILL: Controls = { run: 0, jump: false, held: false };

const MOVES: readonly Move[] = [0, 0.15, 0.3, 0.5, 0.75, 1, 1.4, 1.9].flatMap((waits) =>
  ([-1, 0, 1] as const).flatMap((way) => (way === 0 ? [0] : [0.12, 0.25, 0.4, 0.55, 0.75]).map((runs) => ({ waits, way, runs }))));

function copyOf(climb: Climb): Climb {
  return Object.assign(new Climb(), structuredClone({ ...climb }));
}

/** What is pressed so many frames after the move has begun. */
function controlsAt({ waits, way, runs }: Move, frame: number): Controls {
  const from = Math.round(waits * FRAMES_PER_SECOND);
  if (frame < from) return STILL;
  return { run: frame - from < runs * FRAMES_PER_SECOND ? way : 0, jump: frame === from, held: true };
}

/** To the right is good, up is better; the ground leads nowhere. */
function costOf({ x, y, on, over }: Climb): number {
  if (over) return -100000;
  return y * 3 - x + (on === null && y > 1000 ? 5000 : 0);
}

/** The move until he stands again; null when a pelican gets him, or the fog. */
function tryOut(climb: Climb, move: Move): { cost: number; frames: number } | null {
  const copy = copyOf(climb);
  const jumps = Math.round(move.waits * FRAMES_PER_SECOND);
  for (let frame = 0; frame < (move.waits + LONGEST) * FRAMES_PER_SECOND; frame++) {
    const events = copy.step(1 / FRAMES_PER_SECOND, controlsAt(move, frame));
    if (copy.isCaught || events.includes(ClimbEvent.Lost)) return null;
    if (copy.over) return { cost: costOf(copy), frames: frame + 1 };
    if (frame > jumps + 2 && copy.onGround) {
      const cost = costOf(copy);
      // He must be able to rest there for a moment
      for (let i = 0; i < 12; i++) copy.step(1 / FRAMES_PER_SECOND, STILL);
      return copy.isCaught ? null : { cost, frames: frame + 1 };
    }
  }
  return null;
}

/** On as fast as he can see how; returns what he has pressed in every frame. On the oak he runs to its trunk. */
export function climbUp(climb: Climb, seconds: number): Controls[] {
  const pressed: Controls[] = [];
  const press = (controls: Controls): void => {
    climb.step(1 / FRAMES_PER_SECOND, controls);
    pressed.push(controls);
  };
  while (!climb.over && pressed.length < seconds * FRAMES_PER_SECOND) {
    if (climb.isCaught) {
      press({ run: 0, jump: pressed.length % 6 === 0, held: false });
      continue;
    }
    if (!climb.onGround) {
      press(STILL);
      continue;
    }
    const options = MOVES.map((move) => ({ move, end: tryOut(climb, move) })).flatMap(({ move, end }) => (end === null ? [] : [{ move, frames: end.frames, cost: end.cost + end.frames * 0.6 }]));
    if (options.length === 0) {
      press(STILL);
      continue;
    }
    const best = options.reduce((one, other) => (other.cost < one.cost ? other : one));
    for (let frame = 0; frame < best.frames; frame++) press(controlsAt(best.move, frame));
    if (climb.onGround && climb.on === null && climb.y < 1000) while (!climb.over) press({ run: 1, jump: false, held: false });
  }
  return pressed;
}
