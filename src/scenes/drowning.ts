import type * as Phaser from 'phaser';
import { Asset } from '../assets';

const DROWNING = 'elfos/drowning';
/** The water in a frame: what is above is the head and an arm. */
export const WATER_LINE = 25 / 32;

/** Elfos in the water, splashing about: his head and one arm at a time. */
export function addDrowning(scene: Phaser.Scene, x: number, y: number, scale: number): Phaser.GameObjects.Sprite {
  if (!scene.anims.exists(DROWNING)) {
    scene.anims.create({ key: DROWNING, frames: scene.anims.generateFrameNumbers(Asset.ElfosDrowning, { start: 0, end: 3 }), frameRate: 7, repeat: -1 });
  }
  return scene.add.sprite(x, y, Asset.ElfosDrowning).setOrigin(0.5, WATER_LINE).setScale(scale).play(DROWNING);
}
