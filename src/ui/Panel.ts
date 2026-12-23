import type * as Phaser from 'phaser';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';

const WIDTH = 400;
const HEIGHT = 170;
const MIDDLE = GAME_HEIGHT / 2 - 14;

/** A box in the middle of the screen: a title, some lines, and what to press. */
export class Panel {
  private readonly box: Phaser.GameObjects.Rectangle;
  private readonly title: Phaser.GameObjects.Text;
  private readonly lines: Phaser.GameObjects.Text;
  private readonly press: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, depth: number) {
    const x = GAME_WIDTH / 2;
    this.box = scene.add.rectangle(x, MIDDLE, WIDTH, HEIGHT, 0x0b1026, 0.92).setStrokeStyle(2, 0x8d8fb8).setDepth(depth);
    this.title = scene.add.text(x, MIDDLE - 56, '', textStyle(FontSize.Normal, Colour.Selected)).setOrigin(0.5).setDepth(depth);
    this.lines = scene.add
      .text(x, MIDDLE - 12, '', { ...textStyle(FontSize.Small, Colour.Text), align: 'center', lineSpacing: 8 })
      .setOrigin(0.5)
      .setDepth(depth);
    this.press = scene.add.text(x, MIDDLE + 66, '', textStyle(FontSize.Small, Colour.Selected)).setOrigin(0.5).setDepth(depth);
  }

  show(title: string, lines: readonly string[], press: string): void {
    this.title.setText(title);
    this.lines.setText([...lines]);
    this.press.setText(press);
    this.setVisible(true);
  }

  hide(): void {
    this.setVisible(false);
  }

  private setVisible(visible: boolean): void {
    for (const part of [this.box, this.title, this.lines, this.press]) part.setVisible(visible);
  }
}
