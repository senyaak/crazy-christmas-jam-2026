import * as Phaser from 'phaser';
import { Colour, FontSize, textStyle } from '../view';
import { KeyName, onKey } from './onKey';

export interface ListItem<Label extends string> {
  label: Label;
  press(): void;
}

const LINE = 24;

/** A column of items worked with the mouse or with the arrow keys and Enter. */
export class ItemList<Label extends string> {
  private readonly texts: Phaser.GameObjects.Text[];
  private index = 0;
  private enabled = true;

  constructor(scene: Phaser.Scene, x: number, y: number, private readonly items: readonly ListItem<Label>[]) {
    this.texts = items.map((item, i) => {
      const text = scene.add
        .text(x, y + i * LINE, item.label, textStyle(FontSize.Normal, Colour.Text))
        .setOrigin(0.5, 0)
        .setShadow(2, 2, '#000000', 0)
        .setInteractive({ useHandCursor: true });
      text.on(Phaser.Input.Events.POINTER_OVER, () => this.select(i));
      text.on(Phaser.Input.Events.POINTER_UP, () => {
        this.select(i);
        this.press();
      });
      return text;
    });
    this.select(0);

    onKey(scene, KeyName.Up, () => this.select(this.index - 1));
    onKey(scene, KeyName.Down, () => this.select(this.index + 1));
    onKey(scene, KeyName.Enter, () => this.press());
  }

  get selected(): Label {
    return this.items[this.index].label;
  }

  /** Hides the items and stops them from being pressed. */
  close(): void {
    this.enabled = false;
    for (const text of this.texts) text.setVisible(false).disableInteractive();
  }

  private select(index: number): void {
    if (!this.enabled) return;
    this.index = Phaser.Math.Wrap(index, 0, this.items.length);
    this.texts.forEach((text, i) => {
      text.setColor(i === this.index ? Colour.Selected : Colour.Text);
      text.setText(i === this.index ? `> ${this.items[i].label} <` : this.items[i].label);
    });
  }

  private press(): void {
    if (this.enabled) this.items[this.index].press();
  }
}
