import type * as Phaser from 'phaser';
import { Colour, FontSize, GAME_WIDTH, textStyle } from '../view';

const BAND = { y: 170, height: 62 };
const IN_MS = 220;
const STAYS_MS = 1300;
const DEPTH = 60;

/** A band across the screen that says which stage begins. It is in English in every language, as in the arcades. */
export function showStage(scene: Phaser.Scene, act: number, stage: number): void {
  const parts = [
    scene.add.rectangle(GAME_WIDTH / 2, BAND.y, GAME_WIDTH, BAND.height, 0x05060a, 0.9),
    scene.add.text(GAME_WIDTH / 2, BAND.y - 14, `ACT ${act}`, textStyle(FontSize.Small, Colour.Text)).setOrigin(0.5),
    scene.add.text(GAME_WIDTH / 2, BAND.y + 8, `STAGE ${stage}`, textStyle(FontSize.Normal, Colour.Selected)).setOrigin(0.5),
  ];
  const band = scene.add.container(-GAME_WIDTH, 0, parts).setDepth(DEPTH).setScrollFactor(0);
  scene.tweens.chain({
    targets: band,
    tweens: [
      { x: 0, duration: IN_MS, ease: 'Quad.easeOut' },
      { x: GAME_WIDTH, delay: STAYS_MS, duration: IN_MS, ease: 'Quad.easeIn', onComplete: () => band.destroy() },
    ],
  });
}
