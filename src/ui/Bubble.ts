import type * as Phaser from 'phaser';
import { Colour, FontSize, GAME_WIDTH, textStyle } from '../view';

const PADDING = { x: 8, y: 7 };
const TAIL = 6;
const EDGE = 4;

export enum Tail {
  Down = 1,
  Up = -1,
}

/** A speech bubble with a tail to the one who speaks. */
export class Bubble {
  private readonly shape: Phaser.GameObjects.Graphics;
  private readonly text: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, private readonly tail: Tail = Tail.Down, depth = 0) {
    this.shape = scene.add.graphics().setDepth(depth);
    this.text = scene.add
      .text(0, 0, '', { ...textStyle(FontSize.Small, Colour.Night), align: 'center', lineSpacing: 4 })
      .setOrigin(0.5)
      .setDepth(depth);
    this.hide();
  }

  /** The tail ends at the point; the bubble keeps inside the screen. */
  say(words: string, x: number, y: number, edge = 0x0b1026): void {
    this.text.setText(words).setVisible(true);
    const width = this.text.width + PADDING.x * 2;
    const height = this.text.height + PADDING.y * 2;
    const left = Math.round(Math.min(Math.max(x - width / 2, EDGE), GAME_WIDTH - width - EDGE));
    const top = Math.round(this.tail === Tail.Down ? y - TAIL - height : y + TAIL);
    this.text.setPosition(Math.round(left + width / 2), top + Math.round(height / 2));

    const base = this.tail === Tail.Down ? top + height : top;
    this.shape.clear().setVisible(true);
    for (const [grow, colour] of [[2, edge], [0, 0xffffff]] as const) {
      this.shape.fillStyle(colour).fillRect(left - grow, top + 2 - grow, width + grow * 2, height - 4 + grow * 2);
      this.shape.fillRect(left + 2 - grow, top - grow, width - 4 + grow * 2, height + grow * 2);
      // Rows of pixels: a filled triangle would have a ragged edge
      for (let i = 0; i < TAIL; i++) {
        const half = TAIL - i + grow - 1;
        this.shape.fillRect(Math.round(x) - half, this.tail === Tail.Down ? base + i : base - 1 - i, half * 2, 1);
      }
    }
  }

  hide(): void {
    this.shape.setVisible(false);
    this.text.setVisible(false);
  }
}
