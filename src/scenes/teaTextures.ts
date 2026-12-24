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
  return paintTexture(scene, `tea-table-${from}-${to}${dark ? '' : '-light'}`, width, SURFACE.height, (rect) => {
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

/** Big, with a green leaf: not to be taken for a nut that a chipmunk throws. The golden one is golden all over. */
export function acornTexture(scene: Phaser.Scene, golden = false): string {
  const [cap, capLight, capDark, body, light, dark] = golden ? [0xe09a1c, 0xffe27a, 0xb06a10, 0xffd23f, 0xffffff, 0xf0a020] : [0x7a4a26, 0xa8703c, 0x54301a, 0xd9803a, 0xffc890, 0xa85a22];
  return paintTexture(scene, golden ? 'tea-acorn-golden' : 'tea-acorn', 22, 26, (rect) => {
    const edge = 0x3a1c08;
    rect(edge, 10, 0, 4, 6);
    rect(0x1d5a22, 12, 0, 10, 6);
    rect(0x5fc94a, 14, 2, 6, 2);
    rect(edge, 2, 4, 18, 10);
    rect(edge, 0, 6, 22, 6);
    rect(cap, 2, 6, 18, 6);
    for (const x of [4, 10, 16]) rect(capLight, x, 6, 2, 2);
    for (const x of [6, 12]) rect(capDark, x, 10, 2, 2);
    rect(edge, 2, 12, 18, 6);
    rect(edge, 4, 18, 14, 4);
    rect(edge, 8, 22, 6, 4);
    rect(body, 4, 14, 14, 4);
    rect(body, 6, 18, 10, 2);
    rect(body, 8, 20, 6, 2);
    rect(body, 10, 22, 2, 2);
    rect(light, 6, 14, 2, 4);
    rect(dark, 14, 14, 4, 4);
    rect(dark, 12, 18, 4, 2);
  });
}

/** A glowing ball with a dark slit, like a cat's eye. */
export function glareTexture(scene: Phaser.Scene): string {
  return paintTexture(scene, 'tea-glare', 18, 18, (rect) => {
    const [edge, body, light, white] = [0x4a1478, 0xb05cff, 0xe3b8ff, 0xffffff];
    rect(edge, 6, 0, 6, 18);
    rect(edge, 2, 2, 14, 14);
    rect(edge, 0, 6, 18, 6);
    rect(body, 6, 2, 6, 14);
    rect(body, 4, 4, 10, 10);
    rect(body, 2, 6, 14, 6);
    rect(light, 6, 4, 6, 10);
    rect(light, 4, 6, 10, 6);
    rect(white, 6, 4, 4, 4);
    rect(edge, 8, 6, 2, 6);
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
  return paintTexture(scene, `tea-branch-${from}-${to}`, width, BRANCH.height, (rect) => {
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

/** Two yellow balls with slits: the eyes of a cat. */
export function marblesTexture(scene: Phaser.Scene): string {
  return paintTexture(scene, 'cat-marbles', 28, 16, (rect) => {
    for (const x of [0, 14]) {
      rect(0x5a3a08, x + 2, 1, 10, 14);
      rect(0x5a3a08, x, 3, 14, 10);
      rect(0xe8b820, x + 2, 3, 10, 10);
      rect(0xffe27a, x + 3, 4, 3, 3);
      rect(0x140a14, x + 6, 4, 2, 8);
    }
  });
}

/** Two eyes, which look out of the middle of a cup. */
export function peepTexture(scene: Phaser.Scene, open = true): string {
  return paintTexture(scene, open ? 'tea-peep' : 'tea-peep-shut', 24, 12, (rect) => {
    const dark = 0x140a14;
    for (const x of [0, 14]) {
      if (open) {
        rect(dark, x + 2, 0, 6, 12);
        rect(dark, x, 2, 10, 8);
        rect(0xffffff, x + 2, 2, 6, 8);
        rect(dark, x + 4, 4, 2, 4);
      } else rect(dark, x, 6, 10, 2);
    }
  });
}

/** Both arms stretched up, from the shoulders to what he carries. */
export function armsTexture(scene: Phaser.Scene): string {
  return paintTexture(scene, 'tea-arms', 36, 28, (rect) => {
    const [edge, sleeve, shade, skin] = [0x0c1410, 0x2f8a3c, 0x1f5f2c, 0xe8a27a];
    for (const [x, inner] of [[2, 4], [26, -4]]) {
      rect(edge, x, 0, 8, 20);
      rect(edge, x + inner, 16, 8, 12);
      rect(sleeve, x + 2, 8, 4, 12);
      rect(sleeve, x + inner + 2, 18, 4, 8);
      rect(shade, x + (inner > 0 ? 2 : 4), 8, 2, 12);
      rect(skin, x + 2, 2, 4, 6);
    }
  });
}

export const FOLIAGE = { width: 190, height: 116, kinds: 3 };
const LEAF = { edge: 0x0d1f18, colours: [0x1c4428, 0x28592f, 0x3a7a3a, 0x56a046], berry: 0xd8343f };

/** A thick bunch of leaves and a few red berries, which hides what is behind it. */
export function foliageTexture(scene: Phaser.Scene, kind: number): string {
  const { width, height } = FOLIAGE;
  return paintTexture(scene, `tea-foliage-${kind}`, width, height, (rect) => {
    const count = 190;
    for (let i = 0; i < count; i++) {
      const seed = kind * 1000 + i;
      const way = hash(seed) * Math.PI * 2;
      // The dark ones first and all over, the light ones last and nearer to the light
      const layer = Math.floor((i / count) * 4);
      const far = Math.sqrt(hash(seed + 0.3)) * (1 - layer * 0.1);
      const x = width / 2 + Math.cos(way) * far * (width / 2 - 14);
      const y = height / 2 + Math.sin(way) * far * (height / 2 - 12) - layer * 4;
      bigLeaf(rect, x, y, LEAF.colours[layer], LEAF.colours[Math.min(layer + 1, 3)], hash(seed + 0.7) > 0.5 ? 1 : -1);
      if (i > count * 0.6 && hash(seed + 0.9) > 0.93) berry(rect, x, y);
    }
  });
}

const even = (n: number): number => Math.round(n / 2) * 2;

/** It hangs aslant, with a light upper side. */
function bigLeaf(rect: Rect, x: number, y: number, colour: number, light: number, way: number): void {
  const rows = [[-6, 4], [-8, 8], [-8, 12], [-6, 14], [-4, 14], [0, 12], [4, 6]];
  const [left, top] = [even(x), even(y) - 6];
  const at = (from: number, long: number): number => (way > 0 ? left + from : left - from - long);
  rows.forEach(([from, long], row) => rect(LEAF.edge, at(from - 2, long + 4), top + row * 2 - 2, long + 4, 6));
  rows.forEach(([from, long], row) => {
    rect(colour, at(from, long), top + row * 2, long, 2);
    if (row < 3) rect(light, at(from, long), top + row * 2, Math.max(2, even(long / 2)), 2);
  });
}

function berry(rect: Rect, x: number, y: number): void {
  const [left, top] = [even(x), even(y)];
  rect(LEAF.edge, left - 2, top, 12, 8);
  rect(LEAF.edge, left, top - 2, 8, 12);
  rect(LEAF.berry, left, top, 8, 8);
  rect(0xff9a94, left + 2, top + 2, 2, 2);
}

export const CANOPY = { width: 256, height: 180, over: 26 };

/** The crowns of the trees far behind, over the picture of the wood; it hangs a little into it. */
export function canopyTexture(scene: Phaser.Scene): string {
  const { width, height, over } = CANOPY;
  return paintTexture(scene, 'tea-canopy', width, height, (rect) => {
    rect(0x0b1122, 0, 0, width, height - over);
    for (let i = 0; i < 420; i++) {
      const [x, y] = [even(hash(i + 0.1) * width), even(hash(i + 0.5) * (height - 16))];
      const colour = y > height - over - 6 ? 0x0b1122 : [0x0f1a30, 0x14233a, 0x1a3044][i % 3];
      // Over the edge it goes on at the other side
      for (const at of [x, x - width]) {
        rect(colour, at, y, 14, 6);
        rect(colour, at + 4, y - 2, 8, 10);
      }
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
