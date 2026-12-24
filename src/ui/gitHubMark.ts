import * as Phaser from 'phaser';
import { paintTexture } from '../scenes/paintTexture';

const MARK = [
  '........######........',
  '.....############.....',
  '....##############....',
  '...################...',
  '..##################..',
  '.####...#....#...####.',
  '.####............####.',
  '.####............####.',
  '####..............####',
  '####..............####',
  '####..............####',
  '####..............####',
  '####..............####',
  '#####............#####',
  '.####............####.',
  '.##.###........######.',
  '.###.####....########.',
  '..###.##......######..',
  '...##.........#####...',
  '....####......####....',
  '.....###......###.....',
  '......................',
];

/** The mark of GitHub in the pixels of the game, white with a dark edge; it opens a page in a new tab. */
export function addGitHubMark(scene: Phaser.Scene, right: number, bottom: number, url: string): Phaser.GameObjects.Image {
  const size = MARK.length;
  const texture = paintTexture(scene, 'github-mark', size, size, (rect) => {
    MARK.forEach((row, y) => [...row].forEach((pixel, x) => {
      if (pixel === '#') rect(0xffffff, x, y, 1, 1);
    }));
  });
  const shadow = scene.add.image(right + 1, bottom + 1, texture).setOrigin(1).setTint(0x000000);
  const mark = scene.add.image(right, bottom, texture).setOrigin(1).setTint(0xf4f1de);
  mark.setInteractive({ hitArea: new Phaser.Geom.Rectangle(0, 0, size, size), hitAreaCallback: Phaser.Geom.Rectangle.Contains, useHandCursor: true });
  mark.on(Phaser.Input.Events.POINTER_OVER, () => mark.setTint(0xffd23f));
  mark.on(Phaser.Input.Events.POINTER_OUT, () => mark.setTint(0xf4f1de));
  mark.on(Phaser.Input.Events.POINTER_UP, () => window.open(url, '_blank', 'noopener'));
  mark.once(Phaser.GameObjects.Events.DESTROY, () => shadow.destroy());
  return mark;
}
