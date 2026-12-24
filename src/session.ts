import * as Phaser from 'phaser';
import { SceneKey } from './scenes/keys';
import { forgetStored, readStored, writeStored } from './storage';

// The save knows the stage; this knows where in it Elfos is. It is written again and again while the player plays, so that a page
// loaded anew goes on where it was.

const STORAGE_KEY = 'elfos-in-wonderland/session';
/** Goes up when the state of a scene gets another shape: older states are not read then. */
const VERSION = 1;
const EVERY_MS = 5000;
/** Not a part of the state: where chance comes from, and what never changes. */
const LEFT_OUT: readonly string[] = ['random', 'layout', 'gaps'];

/** A scene that can go on from the middle. */
export interface Keeps {
  /** Null while something runs by itself: then the state from before that stays. */
  keepState(): object | null;
}

interface Session {
  version: number;
  /** The player was in it when he left, and not in the menu. */
  isOpen: boolean;
  scene: SceneKey;
  /** What the scene was started with. */
  data: object;
  state: object | null;
}

const MENUS: readonly string[] = [SceneKey.Boot, SceneKey.Disclosure, SceneKey.Pit, SceneKey.Menu, SceneKey.Credits, SceneKey.Stages, SceneKey.Collection, SceneKey.Levels, SceneKey.Pause, SceneKey.SoundButtons];
/** Nothing is to be gone on with there: the save knows what comes next. */
const ENDS: readonly string[] = [SceneKey.Fall, SceneKey.GameOver, SceneKey.ToBeContinued];

/** What the next scene is to go on from. */
let pending: { scene: SceneKey; state: object } | null = null;
/** What is stored. */
let stored: Session | null = null;

function isObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null;
}

function isKeeper(scene: Phaser.Scene): scene is Phaser.Scene & Keeps {
  return 'keepState' in scene;
}

/** JSON knows no infinite numbers. */
function pack(key: string, value: unknown): unknown {
  if (LEFT_OUT.includes(key)) return undefined;
  return typeof value === 'number' && !Number.isFinite(value) ? { number: String(value) } : value;
}

function unpack(_key: string, value: unknown): unknown {
  return isObject(value) && 'number' in value && typeof value.number === 'string' ? Number(value.number) : value;
}

/** Whether it is of a class, so that it has to stay what it is and only gets other contents. */
function isInstance(value: unknown): value is object {
  return isObject(value) && !Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype;
}

function fill(target: object, state: object): void {
  for (const [key, value] of Object.entries(state)) {
    const old: unknown = Reflect.get(target, key);
    if (isInstance(old) && isObject(value)) fill(old, value);
    else if (key in target) Reflect.set(target, key, value);
  }
}

function parseSession(data: unknown): Session | null {
  if (!isObject(data) || !('version' in data) || data.version !== VERSION) return null;
  const packed: unknown = JSON.parse(JSON.stringify(data), unpack);
  if (!isObject(packed) || !('scene' in packed) || !('data' in packed) || !('state' in packed) || !('isOpen' in packed)) throw new Error('it is not a session of this game');
  const scene = Object.values(SceneKey).find((key) => key === packed.scene);
  if (scene === undefined || !isObject(packed.data)) throw new Error(`there is no scene ${String(packed.scene)}`);
  return { version: VERSION, isOpen: packed.isOpen === true, scene, data: packed.data, state: isObject(packed.state) ? packed.state : null };
}

/** Where the player has left the game, or null. */
export function readSession(): { scene: SceneKey; data: object; isOpen: boolean } | null {
  stored = readStored(STORAGE_KEY, 'where the game was left', parseSession);
  return stored;
}

/** The scene of the session, which is started next, goes on from its state. */
export function goOn(): void {
  pending = stored === null || stored.state === null ? null : { scene: stored.scene, state: stored.state };
}

export function forgetSession(): void {
  stored = pending = null;
  forgetStored(STORAGE_KEY, 'where the game was left');
}

/** Puts the state that was kept into what the scene has just made. Tells whether there was one. */
export function restore(scene: Phaser.Scene, made: object): boolean {
  if (pending === null || pending.scene !== scene.scene.key) return false;
  const { state } = pending;
  pending = null;
  fill(made, state);
  return true;
}

function write(session: Session): void {
  // Without its links to the game, which goes on
  const text = JSON.stringify(session, pack);
  const copy: Session = JSON.parse(text);
  writeStored(STORAGE_KEY, 'where the game is', copy);
  stored = { ...copy, state: JSON.parse(JSON.stringify(copy.state), unpack) };
}

function played(game: Phaser.Game): Phaser.Scene | null {
  const scene = game.scene.getScenes(false).find((one) => (one.scene.isActive() || one.scene.isPaused()) && !MENUS.includes(one.scene.key));
  return scene === undefined ? null : scene;
}

/** Keeps what is played now. */
export function keepNow(game: Phaser.Game): void {
  const scene = played(game);
  if (scene === null || ENDS.includes(scene.scene.key)) return;
  const key = Object.values(SceneKey).find((one) => one === scene.scene.key);
  if (key === undefined) return;
  const state = isKeeper(scene) ? scene.keepState() : null;
  const before = stored !== null && stored.scene === key ? stored.state : null;
  const data: unknown = scene.scene.settings.data;
  write({ version: VERSION, isOpen: true, scene: key, data: isObject(data) ? data : {}, state: state === null ? before : state });
}

/** From now on the game is kept every few seconds, whenever a scene begins, and when the page goes. */
export function keepSessions(game: Phaser.Game): void {
  let last: Phaser.Scene | null = null;
  let since = 0;
  game.events.on(Phaser.Core.Events.POST_STEP, (_time: number, delta: number) => {
    const scene = played(game);
    since += delta;
    if (scene === last && since < EVERY_MS) return;
    if (scene === null) {
      // In the menu: it is not to be opened by itself next time
      if (last !== null && stored !== null) write({ ...stored, isOpen: false });
    } else if (ENDS.includes(scene.scene.key)) {
      if (scene !== last) forgetSession();
    } else keepNow(game);
    last = scene;
    since = 0;
  });
  window.addEventListener('pagehide', () => keepNow(game));
}
