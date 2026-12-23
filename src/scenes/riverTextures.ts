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
  return draw(scene, 'river-boost', 24, 24, (rect) => {
    for (const [colour, grow] of [[0x0b1026, 1], [0xffd23f, 0]]) {
      for (const top of [2, 12]) {
        for (let i = 0; i < 9; i++) {
          for (const x of [11 - i, 12 + i]) rect(colour, x - grow, top + i - grow, 1 + grow * 2, 4 + grow * 2);
        }
      }
    }
  });
}

/** The door on the water: steel, with its hinges and its handle. */
export function raftTexture(scene: Phaser.Scene): string {
  return draw(scene, 'raft', 28, 48, (rect) => {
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
  return draw(scene, 'raft-display', 10, 13, (rect) => {
    rect(0x35d6e8, 0, 0, 10, 13);
    rect(0x05060a, 1, 1, 8, 11);
    rect(0x35d6e8, 3, 3, 1, 1);
    rect(0x35d6e8, 6, 3, 1, 1);
    rect(0x35d6e8, 3, 5, 4, 1);
    for (const y of [7, 9]) for (const x of [2, 4, 6]) rect(0xff4fd8, x, y, 1, 1);
  });
}
