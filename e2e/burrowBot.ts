import type { Burrow, BurrowEvent, Controls } from '../src/oak/Burrow';
import { OwlMood } from '../src/oak/Owl';
import { asideOf, GATES, LEDGES, Side } from '../src/oak/shaft';

export interface Place {
  side: Side;
  x: number;
  y: number;
}

interface Move {
  run: number;
  jump: boolean;
}

const { Inside, Outside } = Side;
const on = (side: Side, places: readonly (readonly [number, number])[]): Place[] => places.map(([x, y]) => ({ side, x, y }));

/** Down through the first flat, and up to its hole. */
const FIRST = on(Inside, [[150, 75], [300, 150], [450, 225], [600, 300], [1000, 360], [1000, 300], [900, 235], [800, 170]]);
/** The way round over the crown of leaves, and the shorter one, which leads past the cat. */
const RIGHT = [...on(Outside, [[930, 110], [1060, 60], [1190, 120], [1310, 190], [1430, 260], [1540, 340], [1440, 420], [1320, 500]]), ...on(Inside, [[1180, 575], [1040, 650], [900, 725]])];
const LEFT = [...on(Outside, [[680, 240], [560, 310], [440, 380], [320, 440], [440, 505]]), ...on(Inside, [[590, 540]])];
const REST = [
  ...on(Inside, [[480, 800], [420, 740], [310, 690], [200, 640]]), ...on(Outside, [[80, 700], [1540, 770], [1420, 840], [1300, 910], [1180, 980]]),
  ...on(Inside, [[1040, 1050], [900, 1120], [760, 1190], [900, 1265], [1040, 1345], [1180, 1420], [1300, 1500]]),
];
export const WAYS = { right: [...FIRST, ...RIGHT, ...REST], left: [...FIRST, ...LEFT, { side: Inside, x: 700, y: 800 }, ...REST] };
export const TO_THE_CAT = [...FIRST, ...LEFT];

/** So high he can jump. */
export const JUMPS = 85;
export const STEP = 1 / 60;

/** One step towards a place: he runs there, and jumps where the ledge under him ends or the next one is higher. */
function moveTo(at: { x: number; y: number; onGround: boolean }, place: Place): Move {
  const aside = asideOf(at.x, place.x);
  const run = Math.abs(aside) < 8 ? 0 : Math.sign(aside);
  if (!at.onGround) return { run, jump: false };
  const under = LEDGES.find(({ side, x, y, width }) => side === place.side && y === at.y && Math.abs(asideOf(x, at.x)) < width / 2 + 8);
  if (under === undefined) return { run, jump: false };
  // Right below: over the nearer edge
  if (place.y > at.y && Math.abs(asideOf(under.x, place.x)) < under.width / 2) return { run: asideOf(under.x, at.x) < 0 ? -1 : 1, jump: false };
  const toEdge = under.width / 2 - run * asideOf(under.x, at.x);
  const isUp = place.y < at.y;
  const target = LEDGES.find(({ side, x, y }) => side === place.side && x === place.x && y === place.y);
  const gap = Math.abs(aside) - (target === undefined ? 0 : target.width / 2);
  return { run, jump: isUp ? gap < 45 && (toEdge < 14 || under.width > 500) : toEdge < 10 && gap > 30 };
}

/** Goes from place to place until he is there or it is over; squirrels nearby are shot. */
export function follow(burrow: Burrow, way: readonly Place[], seconds = 150): { events: BurrowEvent[]; time: number } {
  const events: BurrowEvent[] = [];
  let next = 0;
  let time = 0;
  for (; next < way.length && !burrow.over && time < seconds; time += STEP) {
    const place = way[next];
    // Pushed off somewhere he goes back to where he can jump up from
    if (burrow.onGround && burrow.side === place.side && next > 0 && burrow.y - place.y > JUMPS) {
      next -= 1;
      continue;
    }
    const isThreatened = burrow.squirrels.some(({ x, y }) => Math.abs(asideOf(burrow.x, x)) < 150 && Math.abs(y - burrow.y) < 90);
    const controls: Controls = { run: 0, jump: false, held: true, shoot: burrow.reload === 0 && isThreatened, enter: place.side !== burrow.side && burrow.atDoor };
    if (place.side === burrow.side) Object.assign(controls, moveTo(burrow, place));
    events.push(...burrow.step(STEP, controls));
    if (burrow.side === place.side && burrow.onGround && burrow.y === place.y && Math.abs(asideOf(burrow.x, place.x)) < 30) next += 1;
  }
  return { events, time };
}

/** So far from her hole her head does not get him, and the laser still gets her. */
const SAFE = 125;

/** What to press in the fight with the owl: before a hole until her eyes glow, away from it, and a shot when her head is inside. Nuts are dodged. */
export function fight(at: { x: number; reload: number; nuts: readonly { x: number; y: number }[]; owl: { mood: OwlMood; gate: number } | null }): { run: number; shoot: boolean } {
  const { x, reload, nuts, owl } = at;
  if (owl === null) return { run: 0, shoot: false };
  if (owl.mood === OwlMood.Glares || owl.mood === OwlMood.Bites) {
    const away = asideOf(GATES[owl.gate], x);
    return { run: Math.abs(away) < SAFE ? Math.sign(away) || 1 : 0, shoot: reload === 0 && owl.mood === OwlMood.Bites };
  }
  const [nearest] = GATES.map((gate) => asideOf(x, gate)).sort((one, other) => Math.abs(one) - Math.abs(other));
  // Whoever goes on is missed: to the hole, or through it to its other side
  if (nuts.length > 0) return { run: Math.sign(nearest) || 1, shoot: false };
  // Until the hand is ready he keeps away from the holes
  const isReady = reload < 1.6;
  if (isReady) return { run: Math.abs(nearest) < 40 ? 0 : Math.sign(nearest), shoot: false };
  return { run: Math.abs(nearest) < 90 ? -Math.sign(nearest) || 1 : 0, shoot: false };
}
