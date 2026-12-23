import type * as Phaser from 'phaser';
import { fadeOutMusic } from '../sound/music';
import { SceneKey } from './keys';
import { DROP_MS, type PitScene } from './PitScene';

/** Drops Elfos into the light behind a menu, and opens the next scene out of the white. */
export function leaveThroughPit(from: Phaser.Scene, to: SceneKey, data?: object): void {
  fadeOutMusic(from, DROP_MS);
  from.tweens.add({ targets: from.children.getAll(), alpha: 0, duration: DROP_MS / 2 });
  const pit = from.scene.get<PitScene>(SceneKey.Pit);
  pit.dropIntoLight(() => {
    from.scene.stop(SceneKey.Pit);
    from.scene.start(to, data);
  });
}
