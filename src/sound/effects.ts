import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { isOn, SoundKind } from './settings';

const BUMPS = [Asset.Bump1, Asset.Bump2, Asset.Bump3];
const VOLUME = 0.35;

/** The thud of Elfos against a wall; no two sound quite the same. */
export function playBump(scene: Phaser.Scene): void {
  // Before the first gesture the browser would hold the sounds back and then play them all at once
  if (!isOn(SoundKind.Effects) || scene.sound.locked) return;
  scene.sound.play(Phaser.Math.RND.pick(BUMPS), { volume: VOLUME, detune: Phaser.Math.RND.between(-150, 150) });
}
