import type * as Phaser from 'phaser';
import { type Span } from '../tea/layout';
import { paintTexture, type Rect } from './paintTexture';

/** The cloth from its far edge to the bottom of the picture; feet stand `SURFACE.feet` below the far edge. */
export const SURFACE = { feet: 14, front: 30, height: 92 };
const CHECK = 14;
const CLOTH = { light: 0xe6d9b8, dark: 0xb8475a, shade: 0xa8966e, darkShade: 0x7c2c40, edge: 0x2a1626, stain: 0xb99a5c };

const hash = (n: number): number => ((Math.sin(n * 127.1) * 43758.5) % 1 + 1) % 1;

/** A long table with a chequered cloth that has seen better years. */
export function tableTexture(scene: Phaser.Scene, { from, to }: Span, dark = true): string {
  const width = to - from;
  return paintTexture(scene, `tea-table-${from}-${to}`, width, SURFACE.height, (rect) => {
    paintTop(rect, width);
    paintFront(rect, width, dark);
    for (let i = 0; i < width / 130; i++) stain(rect, 20 + hash(from + i) * (width - 60), SURFACE.front + 3 + hash(from + i + 50) * 10);
  });
}

function paintTop(rect: Rect, width: number): void {
  rect(CLOTH.edge, 0, 0, width, SURFACE.front + 2);
  for (let row = 0; row < 3; row++) {
    for (let x = 1; x < width - 1; x += CHECK) {
      const dark = (Math.floor(x / CHECK) + row) % 2 === 0;
      rect(dark ? CLOTH.dark : CLOTH.light, x, 1 + row * 9 + row, Math.min(CHECK, width - 1 - x), 10);
    }
  }
}

/** The cloth hangs down in folds and ends in scallops; near by there is the dark under the table below. */
function paintFront(rect: Rect, width: number, dark: boolean): void {
  const top = SURFACE.front + 1;
  for (let x = 0; x < width; x += 2) {
    const fold = Math.sin(x / 9 + Math.sin(x / 41) * 2);
    const length = 24 + Math.round((Math.abs(Math.sin((x * Math.PI) / 40)) * 10) / 2) * 2;
    if (dark) rect(0x120a18, x, top, 2, SURFACE.height - top);
    for (let y = 0; y < length; y += 2) {
      const red = (Math.floor(x / CHECK) + Math.floor(y / 14)) % 2 === 1;
      const shaded = fold < -0.3;
      rect(red ? (shaded ? CLOTH.darkShade : CLOTH.dark) : shaded ? CLOTH.shade : CLOTH.light, x, top + y, 2, 2);
    }
    rect(CLOTH.edge, x, top + length, 2, 2);
  }
  rect(0xfff3d6, 0, SURFACE.front, width, 2);
}

function stain(rect: Rect, x: number, y: number): void {
  const at = Math.round(x / 2) * 2;
  const from = Math.round(y / 2) * 2;
  rect(CLOTH.stain, at, from + 2, 18, 6);
  rect(CLOTH.stain, at + 4, from, 10, 10);
  rect(0x8f6f38, at + 6, from + 4, 6, 2);
}

/** Spilled tea or molten cheese on the cloth, `width` long, seen from the side. */
export function poolTexture(scene: Phaser.Scene, key: string, width: number, colours: { rim: number; body: number; shine: number }): string {
  const height = 14;
  return paintTexture(scene, `${key}-${width}`, width, height, (rect) => {
    for (let x = 0; x < width; x += 2) {
      const round = Math.sqrt(Math.max(0, 1 - ((x - width / 2) / (width / 2)) ** 2));
      const half = Math.round(((height / 2 - 1) * round + Math.sin(x / 5) * round) / 2) * 2;
      if (half <= 0) continue;
      rect(colours.rim, x, height / 2 - half, 2, half * 2);
      if (half > 2) rect(colours.body, x, height / 2 - half + 2, 2, half * 2 - 4);
    }
    rect(colours.shine, Math.round(width * 0.3), 4, Math.round(width * 0.2), 2);
    rect(colours.shine, Math.round(width * 0.6), 8, Math.round(width * 0.12), 2);
  });
}

export function nutTexture(scene: Phaser.Scene): string {
  return paintTexture(scene, 'tea-nut', 12, 14, (rect) => {
    rect(0x24120a, 2, 2, 8, 11);
    rect(0x24120a, 0, 3, 12, 6);
    rect(0xc9803c, 3, 7, 6, 5);
    rect(0xe8a860, 3, 7, 2, 3);
    rect(0x6b3d1c, 1, 4, 10, 3);
    rect(0x24120a, 5, 0, 2, 3);
  });
}

export function plumTexture(scene: Phaser.Scene): string {
  return paintTexture(scene, 'plum', 7, 8, (rect) => {
    rect(0x1c0a26, 1, 2, 5, 6);
    rect(0x1c0a26, 0, 3, 7, 4);
    rect(0x6d2c96, 1, 3, 5, 4);
    rect(0xb476dc, 2, 3, 1, 2);
    rect(0x2f7a34, 3, 0, 2, 2);
  });
}
