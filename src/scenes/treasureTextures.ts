import * as Phaser from 'phaser';
import { paintTexture } from './paintTexture';

const DOT = 2;
const EDGE = 0x5a3408;
/** What a letter stands for. */
const COLOURS: Readonly<Record<string, number>> = { g: 0xffd23f, l: 0xfff0a0, d: 0xe09a1c, r: 0xe02838, w: 0xffffff };

/** Dots by letters, with a dark edge around them. */
function drawn(scene: Phaser.Scene, key: string, rows: readonly string[]): string {
  return paintTexture(scene, key, (rows[0].length + 2) * DOT, (rows.length + 2) * DOT, (rect) => {
    const dot = (colour: number, x: number, y: number): void => rect(colour, (x + 1) * DOT, (y + 1) * DOT, DOT, DOT);
    const each = (paint: (letter: string, x: number, y: number) => void): void => rows.forEach((row, y) => [...row].forEach((letter, x) => {
      if (letter !== '.') paint(letter, x, y);
    }));
    each((_letter, x, y) => {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) dot(EDGE, x + dx, y + dy);
    });
    each((letter, x, y) => dot(COLOURS[letter], x, y));
  });
}

/** What the winner of the race gets. */
export function antlersTexture(scene: Phaser.Scene): string {
  return drawn(scene, 'golden-antlers', [
    'l..l.......l..l',
    'l..g..l.l..g..l',
    'gl.g..g.g..g.lg',
    '.g.gl.g.g.lg.g.',
    '.gggg.g.g.gggg.',
    '...gggg.gggg...',
    '....ddg.gdd....',
    '......g.g......',
    '.....dd.dd.....',
  ]);
}

/** Of the Queen. */
export function crownTexture(scene: Phaser.Scene): string {
  return drawn(scene, 'queens-crown', [
    'r.....r.....r',
    'l.....l.....l',
    'gl...lgl...lg',
    'ggl.lgggl.lgg',
    'glglgglgglggd',
    'gggggggggggdd',
    'gwgrggwggrgwd',
    'ggggggggggddd',
  ]);
}
