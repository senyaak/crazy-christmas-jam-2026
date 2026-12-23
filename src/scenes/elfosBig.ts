import type * as Phaser from 'phaser';
import { Asset } from '../assets';

/** The frames of the big Elfos. All look to the right. */
export enum BigElfos {
  Stand = 0,
  Step1 = 1,
  Pass = 2,
  Step2 = 3,
  Lie = 4,
  Sit = 5,
  Slap = 6,
  Shock = 7,
}

export const BIG_WALK = 'elfos-big/walk';

export function createBigWalk(scene: Phaser.Scene): void {
  if (scene.anims.exists(BIG_WALK)) return;
  const frames = [BigElfos.Step1, BigElfos.Pass, BigElfos.Step2, BigElfos.Pass].map((frame) => ({ key: Asset.ElfosBig, frame }));
  scene.anims.create({ key: BIG_WALK, frames, frameRate: 7, repeat: -1 });
}
