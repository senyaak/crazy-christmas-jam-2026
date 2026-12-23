import type * as Phaser from 'phaser';
import { Asset } from '../assets';

/** The frames of the big Elfos. All look to the right. */
export enum BigElfos {
  Stand = 0,
  /** The first of the frames of a step with each leg. */
  Walk = 1,
  Lie = 9,
  Sit = 10,
  Slap = 11,
  Shock = 12,
}

const WALK_FRAMES = 8;
/** So fast the feet stay where they are on the floor. */
const WALK_FPS = 17;

export const BIG_WALK = 'elfos-big/walk';

export function createBigWalk(scene: Phaser.Scene): void {
  if (scene.anims.exists(BIG_WALK)) return;
  const frames = Array.from({ length: WALK_FRAMES }, (_, i) => ({ key: Asset.ElfosBig, frame: BigElfos.Walk + i }));
  scene.anims.create({ key: BIG_WALK, frames, frameRate: WALK_FPS, repeat: -1 });
}
