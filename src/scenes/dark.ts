import type * as Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../view';

const KEY = 'oak-dark';
const CELL = 4;
/** Big enough to cover the picture wherever the light is, also while it is smaller. */
const SIZE = { width: GAME_WIDTH * 2, height: GAME_HEIGHT * 2.6 };
/** It is light so near, and dark so far away; between them it gets dark in steps. */
export const LIGHT = { near: 105, far: 235, steps: 7, darkest: 0.985 };
/** Which cell of four times four gets dark first. */
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Darkness with a round hole of light in the middle. */
/** How dark it is so far from the middle of the light, from 0 to 1. */
export const darkAt = (away: number): number => Math.min(1, Math.max(0, (away - LIGHT.near) / (LIGHT.far - LIGHT.near)));

export function darkTexture(scene: Phaser.Scene): string {
  if (scene.textures.exists(KEY)) return KEY;
  const canvas = scene.textures.createCanvas(KEY, SIZE.width, SIZE.height);
  if (canvas === null) throw new Error('cannot paint the dark');
  for (let y = 0; y < SIZE.height; y += CELL) {
    for (let x = 0; x < SIZE.width; x += CELL) {
      const away = Math.hypot(x - SIZE.width / 2, y - SIZE.height / 2);
      const part = darkAt(away);
      const early = (DITHER[((y / CELL) % 4) * 4 + ((x / CELL) % 4)] + 0.5) / 16;
      const step = Math.min(LIGHT.steps, Math.floor(part * LIGHT.steps + early));
      canvas.context.fillStyle = `rgba(4, 2, 8, ${(LIGHT.darkest * step) / LIGHT.steps})`;
      canvas.context.fillRect(x, y, CELL, CELL);
    }
  }
  canvas.refresh();
  return KEY;
}
