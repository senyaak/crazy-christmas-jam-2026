import type * as Phaser from 'phaser';

const COLOURS: Record<string, string> = { k: '#1a0f0a', w: '#a8692e', l: '#d29a52', p: '#8e3fb8', d: '#4a2a16' };
/** A wooden mug; `p` is the juice. */
const MUG = [
  'kkkkkk..',
  'kppppk..',
  'kppppkk.',
  'kwlwwk.k',
  'kwlwwk.k',
  'kwlwwkk.',
  'kwwwwk..',
  'kkkkkk..',
];

/** The key of the picture of a mug, which is drawn at its first use. */
export function mugTexture(scene: Phaser.Scene, full: boolean): string {
  const key = full ? 'mug-full' : 'mug-empty';
  if (scene.textures.exists(key)) return key;
  const canvas = scene.textures.createCanvas(key, MUG[0].length, MUG.length);
  if (canvas === null) throw new Error(`cannot create the texture ${key}`);
  for (const [y, row] of MUG.entries()) {
    for (const [x, pixel] of [...row].entries()) {
      if (pixel === '.') continue;
      canvas.context.fillStyle = COLOURS[pixel === 'p' && !full ? 'd' : pixel];
      canvas.context.fillRect(x, y, 1, 1);
    }
  }
  canvas.refresh();
  return key;
}
