import type * as Phaser from 'phaser';
import { paintTexture } from './paintTexture';

export const WATER_TILE = 64;
export const WATER = { deep: 0x1d5fa0, light: 0x3f97cf, foam: 0xe8faff, pale: 0x7ed6f0 };

/** How many pictures of the water there are, until the waves are again as at first. */
export const WATER_FRAMES = 6;

/** Little waves on the water, which can be laid side by side; they rise and sink from frame to frame. */
export function waterTexture(scene: Phaser.Scene, frame = 0): string {
  return paintTexture(scene, `river-water-${frame}`, WATER_TILE, WATER_TILE, (rect) => {
    rect(WATER.deep, 0, 0, WATER_TILE, WATER_TILE);
    [[4, 6], [36, 14], [14, 24], [46, 32], [6, 42], [30, 50], [50, 58]].forEach(([x, y], i) => {
      // Not all of them at once
      const turn = ((frame + i * 2.5) / WATER_FRAMES) * Math.PI * 2;
      const wide = 2 * Math.round(2 + 2 * Math.cos(turn));
      const left = x + 2 * Math.round(Math.sin(turn));
      if (wide === 0) return;
      rect(WATER.light, left + 4 - wide / 2, y, wide, 2);
      rect(WATER.light, left + 1 - wide / 2, y + 2, 4, 2);
      rect(WATER.light, left + 3 + wide / 2, y + 2, 4, 2);
      if (wide === 8) rect(WATER.pale, left + 2, y, 4, 2);
    });
  });
}

/** The surface of high water from the side; it can be laid side by side. The crests are `SWELL.high` over the hollows. */
export const SWELL = { length: 128, high: 20, height: 44 };

export function swellTexture(scene: Phaser.Scene): string {
  return paintTexture(scene, 'flood-swell', SWELL.length, SWELL.height, (rect) => {
    for (let x = 0; x < SWELL.length; x += 4) {
      const top = Math.round(((1 - Math.cos((x / SWELL.length) * Math.PI * 2)) * SWELL.high) / 2 / 2) * 2;
      rect(WATER.foam, x, top, 4, 6);
      rect(WATER.pale, x, top + 6, 4, 6);
      rect(WATER.light, x, top + 12, 4, 4);
      rect(WATER.deep, x, top + 16, 4, SWELL.height - top - 16);
    }
  });
}

/** A ramp of planks, higher towards the top of the picture, with an arrow on it. */
export function rampTexture(scene: Phaser.Scene): string {
  return paintTexture(scene, 'river-ramp', 48, 40, (rect) => {
    // Its shadow and the foam around its lower end
    rect(0x0b1026, 4, 1, 40, 6);
    rect(WATER.pale, 0, 32, 48, 6);
    rect(WATER.foam, 2, 31, 44, 5);
    rect(0x0b1026, 3, 4, 42, 32);
    for (let i = 0; i < 6; i++) {
      rect([0xe0a868, 0xd49a5a, 0xc68c4e, 0xb87e44, 0xa8703a, 0x986432][i], 4, 5 + i * 5, 40, 4);
      rect(0x5f3b1f, 4, 9 + i * 5, 40, 1);
    }
    rect(0xffe2b0, 4, 5, 40, 1);
    for (const x of [6, 41]) for (let i = 0; i < 6; i++) rect(0x3c2414, x, 6 + i * 5, 1, 1);
    for (const top of [8, 18]) {
      for (let i = 0; i < 9; i++) {
        for (const x of [23 - i, 24 + i]) rect(0xfff3c4, x, top + i, 1, 4);
      }
    }
  });
}

/** The door on the water: steel, with its hinges and its handle. */
export function raftTexture(scene: Phaser.Scene): string {
  return paintTexture(scene, 'raft', 28, 48, (rect) => {
    rect(0x0b1026, 0, 0, 28, 48);
    rect(0xb9c9de, 1, 1, 26, 46);
    rect(0x7488a6, 3, 3, 24, 44);
    rect(0x93a7c4, 3, 3, 22, 42);
    rect(0x7488a6, 5, 14, 18, 1);
    rect(0x7488a6, 5, 42, 18, 1);
    for (const y of [6, 38]) rect(0x3c4a63, 0, y, 3, 4);
    rect(0x0b1026, 21, 23, 4, 8);
    rect(0xffd23f, 22, 24, 2, 6);
    // Where DR-47 was: a hole with its wires
    rect(0x0b1026, 9, 5, 10, 7);
    rect(0xff3b5c, 11, 8, 1, 5);
    rect(0xffd23f, 14, 7, 1, 7);
    rect(0x5bff8a, 16, 8, 1, 4);
  });
}

/** DR-47 himself, small: his face and his keys. */
export function displayTexture(scene: Phaser.Scene): string {
  return paintTexture(scene, 'raft-display', 10, 13, (rect) => {
    rect(0x35d6e8, 0, 0, 10, 13);
    rect(0x05060a, 1, 1, 8, 11);
    rect(0x35d6e8, 3, 3, 1, 1);
    rect(0x35d6e8, 6, 3, 1, 1);
    rect(0x35d6e8, 3, 5, 4, 1);
    for (const y of [7, 9]) for (const x of [2, 4, 6]) rect(0xff4fd8, x, y, 1, 1);
  });
}
