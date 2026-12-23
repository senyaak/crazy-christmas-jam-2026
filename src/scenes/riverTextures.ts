import * as Phaser from 'phaser';

export const WATER_TILE = 64;
export const WATER = { deep: 0x1d5fa0, light: 0x3f97cf, foam: 0xe8faff, pale: 0x7ed6f0 };

function draw(scene: Phaser.Scene, key: string, width: number, height: number, paint: (rect: (colour: number, x: number, y: number, w: number, h: number) => void) => void): string {
  if (scene.textures.exists(key)) return key;
  const canvas = scene.textures.createCanvas(key, width, height);
  if (canvas === null) throw new Error(`cannot create the texture ${key}`);
  paint((colour, x, y, w, h) => {
    canvas.context.fillStyle = Phaser.Display.Color.IntegerToColor(colour).rgba;
    canvas.context.fillRect(x, y, w, h);
  });
  canvas.refresh();
  return key;
}

/** Little waves on the water, which can be laid side by side. */
export function waterTexture(scene: Phaser.Scene): string {
  return draw(scene, 'river-water', WATER_TILE, WATER_TILE, (rect) => {
    rect(WATER.deep, 0, 0, WATER_TILE, WATER_TILE);
    for (const [x, y] of [[4, 6], [36, 14], [14, 24], [46, 32], [6, 42], [30, 50], [50, 58]]) {
      rect(WATER.light, x, y, 8, 2);
      rect(WATER.light, x - 3, y + 2, 4, 2);
      rect(WATER.light, x + 7, y + 2, 4, 2);
    }
  });
}

/** Two arrows ahead: here the water is faster. */
export function boostTexture(scene: Phaser.Scene): string {
  return draw(scene, 'river-boost', 40, 40, (rect) => {
    for (const top of [2, 20]) {
      for (let i = 0; i < 9; i++) {
        for (const x of [18 - i * 2, 20 + i * 2]) rect(0x0b1026, x - 2, top + i - 2, 6, 12);
      }
      for (let i = 0; i < 9; i++) {
        for (const x of [18 - i * 2, 20 + i * 2]) rect(0xffd23f, x, top + i, 2, 8);
      }
    }
  });
}

/** The door on the water: steel, with its hinges and its handle. */
export function raftTexture(scene: Phaser.Scene): string {
  return draw(scene, 'raft', 54, 96, (rect) => {
    rect(0x0b1026, 0, 0, 54, 96);
    rect(0xb9c9de, 2, 2, 50, 92);
    rect(0x7488a6, 5, 5, 47, 89);
    rect(0x93a7c4, 5, 5, 44, 86);
    rect(0x7488a6, 9, 26, 36, 2);
    rect(0x7488a6, 9, 84, 36, 2);
    for (const y of [12, 78]) rect(0x3c4a63, 0, y, 6, 8);
    rect(0x0b1026, 42, 46, 6, 14);
    rect(0xffd23f, 43, 47, 4, 12);
    // Where DR-47 was: a hole with its wires
    rect(0x0b1026, 18, 10, 18, 13);
    rect(0xff3b5c, 21, 16, 2, 9);
    rect(0xffd23f, 26, 14, 2, 12);
    rect(0x5bff8a, 31, 16, 2, 8);
  });
}

/** DR-47 himself, small: his face and his keys. */
export function displayTexture(scene: Phaser.Scene): string {
  return draw(scene, 'raft-display', 18, 24, (rect) => {
    rect(0x35d6e8, 0, 0, 18, 24);
    rect(0x05060a, 1, 1, 16, 22);
    for (const y of [13, 17]) for (const x of [4, 8, 12]) rect(0xff4fd8, x, y, 2, 2);
    rect(0x35d6e8, 4, 4, 2, 2);
    rect(0x35d6e8, 12, 4, 2, 2);
    rect(0x35d6e8, 5, 9, 8, 1);
  });
}
