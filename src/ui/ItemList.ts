import * as Phaser from 'phaser';
import { onLanguageChange, texts } from '../text/language';
import type { MenuItem } from '../text/texts';
import { Colour, FontSize, textStyle } from '../view';
import { KeyName, onKey } from './onKey';

export interface ListItem {
  item: MenuItem;
  press(): void;
}

const LINE = 24;

/** `wanted` is called when the mouse comes to an item. A column of items worked with the mouse or with the arrow keys and Enter. */
export class ItemList {
  private readonly texts: Phaser.GameObjects.Text[];
  private index = 0;
  private enabled = true;
  private focused = true;

  constructor(scene: Phaser.Scene, x: number, y: number, private readonly items: readonly ListItem[], private readonly wanted: () => void = () => undefined, line = LINE) {
    this.texts = items.map((_item, i) => {
      const text = scene.add
        .text(x, y + i * line, '', textStyle(FontSize.Normal, Colour.Text))
        .setOrigin(0.5, 0)
        .setShadow(2, 2, '#000000', 0)
        .setInteractive({ useHandCursor: true });
      text.on(Phaser.Input.Events.POINTER_OVER, () => {
        this.wanted();
        this.select(i);
      });
      text.on(Phaser.Input.Events.POINTER_UP, () => {
        this.select(i);
        this.press();
      });
      return text;
    });
    this.select(0);
    onLanguageChange(scene, () => this.select(this.index));

    onKey(scene, KeyName.Up, () => this.select(this.index - 1));
    onKey(scene, KeyName.Down, () => this.select(this.index + 1));
    onKey(scene, KeyName.Enter, () => {
      if (this.focused) this.press();
    });
  }

  get selected(): MenuItem {
    return this.items[this.index].item;
  }

  /** Something else on the screen is selected, or the list again. */
  focus(on: boolean): void {
    this.focused = on;
    this.select(this.index);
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
      const isSelected = this.focused && i === this.index;
      text.setColor(isSelected ? Colour.Selected : Colour.Text);
      const words = texts().menu.items[this.items[i].item];
      text.setText(isSelected ? `> ${words} <` : words);
    });
  }

  private press(): void {
    if (this.enabled) this.items[this.index].press();
  }
}
