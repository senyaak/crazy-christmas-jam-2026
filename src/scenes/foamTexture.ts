import * as Phaser from 'phaser';
import type { Asset } from '../assets';
import { WATER } from './riverTextures';

/** So many pictures until the waves are again as at first; each has the darker foam, and `FOAM_FRAMES` later the white one above it. */
export const FOAM_FRAMES = 8;
/** The foam reaches so far beyond the picture. */
export const FOAM_EDGE = 12;
/** How wide it is where it lies on the thing, and how much of that comes and goes. */
const WHITE = { width: 1.7, waves: 1 };
const PALE = { width: 3.6, waves: 1.4 };
/** A ripple runs away from the thing, and is gone there. */
const RIPPLE = { from: 3, to: FOAM_EDGE - 1, width: 1.1 };

/** Which points of a picture stand in the water. */
type Shape = (x: number, y: number) => boolean;

/** The outline of a picture in the water, which is below `waterline`: a part of its height, from its top. */
export function foamOf(scene: Phaser.Scene, asset: Asset, waterline: number, frame: number | string = 0): string {
  const { width, height } = scene.textures.getFrame(asset, frame);
  const opaque = (x: number, y: number): boolean => (scene.textures.getPixelAlpha(x, y, asset, frame) ?? 0) > 128;
  return paintFoam(scene, `foam-${asset}-${frame}`, width, height, (x, y) => y >= height * waterline && opaque(x, y));
}

export function foamOfEllipse(scene: Phaser.Scene, width: number, height: number): string {
  return paintFoam(scene, `foam-${width}x${height}`, width, height, (x, y) => ((x + 0.5) / width - 0.5) ** 2 + ((y + 0.5) / height - 0.5) ** 2 <= 0.25);
}

function paintFoam(scene: Phaser.Scene, key: string, width: number, height: number, isIn: Shape): string {
  if (scene.textures.exists(key)) return key;
  const w = width + 2 * FOAM_EDGE;
  const h = height + 2 * FOAM_EDGE;
  const canvas = scene.textures.createCanvas(key, w * FOAM_FRAMES, h * 2);
  if (canvas === null) throw new Error(`cannot create the texture ${key}`);
  const inside: { x: number; y: number }[] = [];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (isIn(x, y)) inside.push({ x: x + FOAM_EDGE, y: y + FOAM_EDGE });
  const middle = { x: w / 2, y: inside.reduce((sum, { y }) => sum + y, 0) / inside.length };
  const [white, pale] = [WATER.foam, WATER.pale].map((colour) => Phaser.Display.Color.IntegerToColor(colour).rgba);
  const { context } = canvas;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const far = Math.sqrt(inside.reduce((least, one) => Math.min(least, (one.x - x) ** 2 + (one.y - y) ** 2), Infinity));
      if (far > FOAM_EDGE) continue;
      const angle = Math.atan2(y - middle.y, x - middle.x);
      for (let i = 0; i < FOAM_FRAMES; i++) {
        const turn = (i / FOAM_FRAMES) * Math.PI * 2;
        // Two waves run around it, one against the other
        const wave = (Math.sin(angle * 5 + turn) + Math.sin(angle * 3 - turn + 1)) / 2;
        const ripple = RIPPLE.from + ((RIPPLE.to - RIPPLE.from) * i) / FOAM_FRAMES;
        const isRipple = Math.abs(far - ripple) < RIPPLE.width / 2 && Math.sin(angle * 4 + 0.6) > -0.2 + (i / FOAM_FRAMES) * 0.9;
        context.fillStyle = pale;
        if (far <= PALE.width + PALE.waves * wave || isRipple) context.fillRect(i * w + x, y, 1, 1);
        context.fillStyle = white;
        if (far <= WHITE.width + WHITE.waves * wave) context.fillRect(i * w + x, h + y, 1, 1);
      }
    }
  }
  for (let i = 0; i < 2 * FOAM_FRAMES; i++) canvas.add(i, 0, (i % FOAM_FRAMES) * w, i < FOAM_FRAMES ? 0 : h, w, h);
  canvas.refresh();
  return key;
}
