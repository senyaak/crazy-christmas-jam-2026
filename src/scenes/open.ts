import * as Phaser from 'phaser';
import { fadeOutMusic } from '../sound/music';
import { keepNow } from '../session';
import { SceneKey } from './keys';
import { DROP_MS, type PitScene } from './PitScene';

// The only way from one screen to the next. A screen that is being left takes no input any more, so nobody can leave it a
// second time in another direction, and the next one is always alone.

/** The screens with the pit behind them. */
const OVER_PIT: readonly string[] = [SceneKey.Menu, SceneKey.Stages, SceneKey.Collection];

export interface Fade {
  ms: number;
  /** Black, if left out. */
  colour?: readonly [red: number, green: number, blue: number];
}

/** Opens the next screen at once. */
export function open(from: Phaser.Scene, to: SceneKey, data?: object): void {
  if (takeControls(from)) show(from, to, data);
}

/** Opens the next screen once the picture has faded. Tells whether the screen was not being left already. */
export function fadeTo(from: Phaser.Scene, to: SceneKey, { ms, colour: [red, green, blue] = [0, 0, 0] }: Fade, data?: object): boolean {
  if (!takeControls(from)) return false;
  const camera = from.cameras.main;
  camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => show(from, to, data));
  // Forced: else the camera ignores it while the screen is still fading in, and the next one never comes
  camera.fade(ms, red, green, blue, true);
  return true;
}

/** Drops Elfos into the light behind a menu, and opens the next screen out of the white. */
export function openThroughPit(from: Phaser.Scene, to: SceneKey, data?: object): void {
  if (!takeControls(from)) return;
  fadeOutMusic(from, DROP_MS);
  from.tweens.add({ targets: from.children.getAll(), alpha: 0, duration: DROP_MS / 2 });
  from.scene.get<PitScene>(SceneKey.Pit).dropIntoLight(() => show(from, to, data));
}

export function isBeingLeft(scene: Phaser.Scene): boolean {
  return !scene.input.enabled;
}

/** Phaser gives the controls back when the scene starts anew. */
function takeControls(scene: Phaser.Scene): boolean {
  if (isBeingLeft(scene)) return false;
  scene.input.enabled = false;
  return true;
}

/** Stops a game where it is, and lays the pause over it. */
export function pause(game: Phaser.Scene): void {
  if (isBeingLeft(game)) return;
  keepNow(game.game);
  game.scene.pause();
  game.scene.launch(SceneKey.Pause, { game: game.scene.key });
}

/** From the pause back into the game. */
export function resume(from: Phaser.Scene, game: SceneKey): void {
  if (!takeControls(from)) return;
  from.scene.resume(game);
  from.scene.stop();
}

/** From one screen over a paused game to another; the game goes on standing still. */
export function swap(from: Phaser.Scene, to: SceneKey, data: { game: SceneKey }): void {
  if (takeControls(from)) from.scene.start(to, data);
}

function show(from: Phaser.Scene, to: SceneKey, data?: object): void {
  for (const { scene } of from.scene.manager.getScenes(false)) {
    if (!scene.isActive() && !scene.isPaused()) continue;
    const stays = scene.key === SceneKey.SoundButtons || (scene.key === SceneKey.Pit && OVER_PIT.includes(to));
    if (!stays && scene.key !== from.scene.key) from.scene.stop(scene.key);
  }
  from.scene.start(to, data);
}
