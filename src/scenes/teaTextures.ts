import type * as Phaser from 'phaser';
import { type Branch, type Span } from '../tea/layout';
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

/** Big and golden, with a green leaf: not to be taken for a nut that a chipmunk throws. */
export function acornTexture(scene: Phaser.Scene): string {
  return paintTexture(scene, 'tea-acorn', 22, 26, (rect) => {
    const edge = 0x3a1c08;
    rect(edge, 10, 0, 4, 6);
    rect(0x1d5a22, 12, 0, 10, 6);
    rect(0x5fc94a, 14, 2, 6, 2);
    rect(edge, 2, 4, 18, 10);
    rect(edge, 0, 6, 22, 6);
    rect(0x9a5a26, 2, 6, 18, 6);
    for (const x of [4, 10, 16]) rect(0xc98444, x, 6, 2, 2);
    for (const x of [6, 12]) rect(0x6b3a16, x, 10, 2, 2);
    rect(edge, 2, 12, 18, 6);
    rect(edge, 4, 18, 14, 4);
    rect(edge, 8, 22, 6, 4);
    rect(0xffb52e, 4, 14, 14, 4);
    rect(0xffb52e, 6, 18, 10, 2);
    rect(0xffb52e, 8, 20, 6, 2);
    rect(0xffb52e, 10, 22, 2, 2);
    rect(0xfff0a0, 6, 14, 2, 4);
    rect(0xd97f12, 14, 14, 4, 4);
    rect(0xd97f12, 12, 18, 4, 2);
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

/** Feet stand so far below the upper end of the picture of a branch. */
export const BRANCH = { feet: 8, height: 40 };
const BARK = { edge: 0x170d18, dark: 0x3c2433, body: 0x5f3b3c, light: 0x8d5f45, moss: 0x4f9a4a, mossLight: 0x8fd06a };
const DRY = { edge: 0x241a14, dark: 0x6e5638, body: 0xa5865a, light: 0xd8bd88 };

/** A mossy branch, thicker in the middle, or a dry one that hangs by two threads. */
export function branchTexture(scene: Phaser.Scene, { from, to, brittle }: Branch): string {
  const width = to - from;
  return paintTexture(scene, `tea-branch-${from}`, width, BRANCH.height, (rect) => {
    const bark = brittle ? DRY : BARK;
    for (let x = 0; x < width; x += 2) {
      const end = Math.min(x, width - 2 - x);
      const thick = 6 + Math.round(((Math.min(end, 60) / 60) * (brittle ? 2 : 8) + Math.sin((x + from) / 13)) / 2) * 2;
      rect(bark.edge, x, 6, 2, thick + 4);
      if (end < 2) continue;
      rect(bark.dark, x, 8, 2, thick);
      rect(bark.body, x, 8, 2, Math.max(2, thick - 4));
      rect(bark.light, x, 8, 2, 2);
      if (brittle && hash(x + from) > 0.86) rect(bark.edge, x, 8, 2, thick - 2);
      if (!brittle && hash(x + from) > 0.8) rect(bark.dark, x, 12, 2, 2);
    }
    if (brittle) return;
    for (let x = 4; x < width - 4; x += 2) {
      if (Math.sin((x + from) / 17) < -0.5) continue;
      rect(BARK.moss, x, 6, 2, 4 + Math.round(hash(x * 3 + from)) * 2);
      rect(BARK.mossLight, x, 6, 2, 2);
    }
    for (let i = 0; i < width / 46; i++) leaf(rect, 10 + hash(from + i * 7) * (width - 24), 20 + hash(from + i) * 6);
  });
}

function leaf(rect: Rect, x: number, y: number): void {
  const at = Math.round(x / 2) * 2;
  const top = Math.round(y / 2) * 2;
  rect(BARK.edge, at, top - 6, 2, 6);
  rect(BARK.edge, at - 4, top, 10, 8);
  rect(BARK.moss, at - 2, top, 6, 6);
  rect(BARK.mossLight, at - 2, top, 4, 2);
}

/** The trunk behind the table, from the top of the picture to the bottom. */
export function trunkTexture(scene: Phaser.Scene): string {
  const width = 72;
  return paintTexture(scene, 'tea-trunk', width, 360, (rect) => {
    for (let y = 0; y < 360; y += 2) {
      const left = 10 + Math.round((Math.sin(y / 31) * 4 - Math.max(0, y - 240) / 14) / 2) * 2;
      const right = width - 10 + Math.round((Math.sin(y / 37 + 2) * 4 + Math.max(0, y - 240) / 14) / 2) * 2;
      rect(BARK.edge, left - 2, y, right - left + 4, 2);
      rect(0x2c1a2a, left, y, right - left, 2);
      rect(0x44293a, left + 6, y, Math.round((right - left) * 0.24) * 2, 2);
      for (let line = 0; line < 4; line++) {
        const x = left + 8 + line * 11 + Math.round(Math.sin(y / 23 + line * 2) * 1.5) * 2;
        if (hash(line * 40 + Math.floor(y / 16)) > 0.35) rect(0x1f1220, x, y, 2, 2);
      }
      if (hash(Math.floor(y / 10) + 9) > 0.7) rect(0x6b4348, left + 4, y, 2, 2);
    }
  });
}

/** A stump of a candle on a small plate, with the wax running down. */
export function candleTexture(scene: Phaser.Scene): string {
  return paintTexture(scene, 'tea-candle', 24, 34, (rect) => {
    const edge = 0x2a1626;
    rect(edge, 0, 26, 24, 8);
    rect(0xb98a2e, 2, 28, 20, 4);
    rect(0xf2cc62, 2, 28, 20, 2);
    rect(edge, 4, 4, 16, 24);
    rect(0xd23b46, 6, 6, 12, 22);
    rect(0x932838, 14, 6, 4, 22);
    rect(0xf0767a, 6, 6, 2, 20);
    rect(0xffe9d0, 6, 6, 12, 2);
    rect(0xffe9d0, 8, 8, 2, 8);
    rect(0xffe9d0, 14, 8, 2, 4);
    rect(edge, 11, 0, 2, 6);
  });
}

export function flameTexture(scene: Phaser.Scene): string {
  return paintTexture(scene, 'tea-flame', 10, 16, (rect) => {
    rect(0xf0641e, 4, 0, 2, 16);
    rect(0xf0641e, 2, 4, 6, 12);
    rect(0xf0641e, 0, 8, 10, 6);
    rect(0xffc23c, 2, 8, 6, 6);
    rect(0xfff6c0, 4, 10, 2, 4);
  });
}

/** The dark under a cup, and two eyes in it. */
export function peepTexture(scene: Phaser.Scene, open = true): string {
  return paintTexture(scene, open ? 'tea-peep' : 'tea-peep-shut', 30, 12, (rect) => {
    rect(0x140a14, 0, 0, 30, 12);
    for (const x of [6, 18]) {
      if (open) {
        rect(0xffffff, x, 2, 6, 6);
        rect(0x140a14, x + 2, 4, 2, 4);
      } else rect(0xc98a68, x, 6, 6, 2);
    }
  });
}

/** The boards of the broken table reach so far over its ends. */
export const SPLINTER = { stub: 8 };
const BOARD = { edge: 0x1f100c, dark: 0x64391f, body: 0x9a6233, light: 0xd09a58 };

/** What is left of the table where it broke: boards that end in points, a row behind him and a lower one before him. */
export function splinterTexture(scene: Phaser.Scene, gap: number, behind: boolean): string {
  const width = gap + SPLINTER.stub * 2;
  return paintTexture(scene, `tea-splinters-${gap}-${behind ? 'behind' : 'before'}`, width, SURFACE.height, (rect) => {
    if (behind) {
      rect(0x0c0610, SPLINTER.stub, 40, gap, SURFACE.height - 40);
      for (const [y, long] of [[3, 14], [13, 20], [23, 12]]) {
        stub(rect, 0, y, long + SPLINTER.stub, 1);
        stub(rect, width, y + 1, long + SPLINTER.stub - 3, -1);
      }
    }
    const step = behind ? 10 : 12;
    for (let x = SPLINTER.stub + (behind ? 0 : 3); x < width - SPLINTER.stub - 6; x += step) {
      spike(rect, x, (behind ? 38 : 58) + Math.round(hash(x + (behind ? 3 : 71)) * 6) * 2, hash(x * 5 + 1) > 0.5);
    }
  });
}

/** A board on end, 10 wide, whose point is at its left or right side. */
function spike(rect: Rect, x: number, top: number, leansRight: boolean): void {
  for (let i = 0; i < 5; i++) {
    const from = leansRight ? 8 - i * 2 : i * 2;
    rect(BOARD.edge, x + from - 1, top + i * 4 - 2, 4, SURFACE.height);
  }
  for (let i = 0; i < 4; i++) {
    const at = leansRight ? 6 - i * 2 : 2 + i * 2;
    const y = top + i * 4 + 2;
    rect(i === 0 ? BOARD.light : i === 3 ? BOARD.dark : BOARD.body, x + at, y, 2, SURFACE.height - y);
  }
}

/** A board that broke off and still sticks out from the end of the table. */
function stub(rect: Rect, x: number, y: number, long: number, way: number): void {
  for (let i = 0; i < 4; i++) {
    const reach = long - Math.abs(i - 1) * 4;
    rect(BOARD.edge, way > 0 ? x : x - reach - 2, y + i * 2 - 1, reach + 2, 4);
  }
  for (let i = 0; i < 3; i++) {
    const reach = long - Math.abs(i - 1) * 4;
    rect(i === 0 ? BOARD.light : i === 1 ? BOARD.body : BOARD.dark, way > 0 ? x : x - reach, y + i * 2, reach, 2);
  }
}
