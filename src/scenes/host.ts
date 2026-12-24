import type * as Phaser from 'phaser';
import { Asset } from '../assets';
import { HOST_SCALE } from './PartyScene';
import { DEPTH } from './tables';

/** Where the neck is in the picture of the body, and in that of the head, as a part of its size. */
const NECK = { x: 42 / 99, y: 41 / 109 };
export const HEAD = { x: 22 / 40, y: 41 / 46 };

export interface Host {
  body: Phaser.GameObjects.Image;
  head: Phaser.GameObjects.Image;
  /** Where the neck is on the screen. */
  neck: { x: number; y: number };
}

/** The skeleton in his armchair, with a head that comes off. */
export function addHost(scene: Phaser.Scene, x: number, foot: number): Host {
  const body = scene.add.image(x, foot, Asset.TeaBody).setOrigin(0.5, 1).setScale(HOST_SCALE).setDepth(DEPTH.host);
  const neck = { x: x + (NECK.x - 0.5) * body.displayWidth, y: foot + (NECK.y - 1) * body.displayHeight };
  const head = scene.add.image(neck.x, neck.y, Asset.TeaHead).setOrigin(HEAD.x, HEAD.y).setScale(HOST_SCALE).setDepth(DEPTH.host);
  return { body, head, neck };
}
