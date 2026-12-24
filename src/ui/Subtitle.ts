import type * as Phaser from 'phaser';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';

/** So high it is at least, and so much room is over and under the words. */
const BAR_HEIGHT = 66;
const ROOM = 5;

/** What Santa says, on a dark bar at the bottom. */
export class Subtitle {
  private readonly bar: Phaser.GameObjects.Rectangle;
  private readonly text: Phaser.GameObjects.Text;

  /** `shade` is how dark the bar is, 0 to 1. */
  constructor(scene: Phaser.Scene, depth: number, shade = 0.78) {
    this.bar = scene.add.rectangle(0, GAME_HEIGHT - BAR_HEIGHT, GAME_WIDTH, BAR_HEIGHT, 0x000000, shade).setOrigin(0).setDepth(depth);
    this.text = scene.add
      .text(GAME_WIDTH / 2, 0, '', { ...textStyle(FontSize.Normal, Colour.Text), align: 'center', lineSpacing: 4 })
      .setOrigin(0.5)
      .setDepth(depth);
    this.hide();
  }

  /** In the dark there is nothing to look at but the words: they stand in the middle. */
  show(words: string, dark = false): void {
    this.breakEvenly(words);
    const height = Math.max(BAR_HEIGHT, this.text.height + ROOM * 2);
    this.bar.setVisible(!dark).setPosition(0, GAME_HEIGHT - height).setSize(GAME_WIDTH, height);
    this.text.setVisible(true).setY(dark ? GAME_HEIGHT / 2 : GAME_HEIGHT - height / 2);
  }

  hide(): void {
    this.bar.setVisible(false);
    this.text.setVisible(false);
  }

  /** Breaks the words into as few lines as they need, and those as even as can be. */
  private breakEvenly(words: string): void {
    const linesAt = (width: number): string[] => this.text.basicWordWrap(words, this.text.context, width).split('\n');
    let width = GAME_WIDTH - 24;
    const fewest = linesAt(width).length;
    while (linesAt(width - FontSize.Normal).length === fewest && width > GAME_WIDTH / 3) width -= FontSize.Normal;
    // The space at the end of a line would push it out of the middle
    const lines = linesAt(width).map((line) => line.trimEnd());
    this.text.setWordWrapCallback(() => lines).setText(words);
  }
}
