import type * as Phaser from 'phaser';
import { Bowl, type Pea } from '../cellar/Sorting';

export const PEA_SIZE = 24;
const RADIUS = 11;

interface Look {
  body: string;
  shade: string;
  shine: string;
  /** Dark spots: x, y, width, height. */
  spots: readonly (readonly [number, number, number, number])[];
  /** Bites out of the edge: x, y, radius. */
  dents: readonly (readonly [number, number, number])[];
  spot: string;
}

const LOOKS: Record<Bowl, readonly [Look, Look]> = {
  [Bowl.Good]: [
    { body: '#6fd04a', shade: '#3f9a34', shine: '#d8ffb0', spots: [], dents: [], spot: '' },
    { body: '#8fdc3c', shade: '#5aa62c', shine: '#f0ffb8', spots: [], dents: [], spot: '' },
  ],
  // Bad ones differ in shape too, not only in colour
  [Bowl.Bad]: [
    { body: '#8a6a3a', shade: '#5a4226', shine: '#b8935a', spots: [[8, 8, 3, 3], [14, 11, 4, 3], [9, 15, 3, 2]], dents: [[1, 9, 4], [21, 4, 4], [15, 24, 4]], spot: '#2e2014' },
    { body: '#6c6474', shade: '#443e50', shine: '#948ca0', spots: [[7, 11, 10, 2], [10, 6, 2, 4], [14, 15, 2, 4]], dents: [[23, 12, 4], [4, 2, 4], [6, 23, 4]], spot: '#231d2e' },
  ],
};

const GOLDEN: Look = { body: '#ffd23f', shade: '#e09a1c', shine: '#ffffff', spots: [], dents: [], spot: '' };

function draw(context: CanvasRenderingContext2D, look: Look): void {
  const inside = (x: number, y: number, radius: number): boolean => {
    const middle = (PEA_SIZE - 1) / 2;
    return Math.hypot(x - middle, y - middle) <= radius && look.dents.every(([dx, dy, dr]) => Math.hypot(x - dx, y - dy) > dr);
  };
  for (let y = 0; y < PEA_SIZE; y++) {
    for (let x = 0; x < PEA_SIZE; x++) {
      if (!inside(x, y, RADIUS)) continue;
      const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => !inside(x + i, y + j, RADIUS));
      const dark = x + y > 27;
      const shine = Math.hypot(x - 8, y - 7) < 2.5;
      const spot = look.spots.some(([sx, sy, width, height]) => x >= sx && x < sx + width && y >= sy && y < sy + height);
      context.fillStyle = edge ? '#16240f' : spot ? look.spot : shine ? look.shine : dark ? look.shade : look.body;
      context.fillRect(x, y, 1, 1);
    }
  }
}

/** The key of the picture of a pea, which is drawn at its first use. */
export function peaTexture(scene: Phaser.Scene, { bowl, look, isGolden }: Pea): string {
  const key = isGolden ? 'pea-golden' : `pea-${bowl}-${look}`;
  if (scene.textures.exists(key)) return key;
  const canvas = scene.textures.createCanvas(key, PEA_SIZE, PEA_SIZE);
  if (canvas === null) throw new Error(`cannot create the texture ${key}`);
  draw(canvas.context, isGolden ? GOLDEN : LOOKS[bowl][look]);
  canvas.refresh();
  return key;
}

const GLOW_TEXTURE = 'cellar-glow';
export const GLOW_RADIUS = 90;

/** The light from behind the barrel, in the steps of pixel art. */
export function glowTexture(scene: Phaser.Scene): string {
  if (scene.textures.exists(GLOW_TEXTURE)) return GLOW_TEXTURE;
  const canvas = scene.textures.createCanvas(GLOW_TEXTURE, GLOW_RADIUS * 2, GLOW_RADIUS * 2);
  if (canvas === null) throw new Error('cannot create the texture of the glow');
  const steps = [[90, 0.16], [68, 0.24], [48, 0.34], [30, 0.55]] as const;
  for (let y = 0; y < GLOW_RADIUS * 2; y += 2) {
    for (let x = 0; x < GLOW_RADIUS * 2; x += 2) {
      const away = Math.hypot(x + 1 - GLOW_RADIUS, y + 1 - GLOW_RADIUS);
      const inner = steps.filter(([radius]) => away < radius).at(-1);
      if (inner === undefined) continue;
      canvas.context.fillStyle = `rgba(214, 190, 255, ${inner[1]})`;
      canvas.context.fillRect(x, y, 2, 2);
    }
  }
  canvas.refresh();
  return GLOW_TEXTURE;
}
