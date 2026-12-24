import * as Phaser from 'phaser';
import { onLanguageChange, texts } from '../text/language';
import { Colour, FontSize, GAME_WIDTH, textStyle } from '../view';
import { holdKeys, KeyName } from './onKey';

/** Pixels in a second, and how many times that while a key or the mouse is held. */
const SPEED = 26;
const FASTER = 6;
const LINE = 14;
const BETWEEN = 26;
/** The title has gone up so far before the first line comes from below. */
const BEHIND = 60;
/** The lines come and go within so many pixels of the edges. */
const FADES = 22;

export interface RollPlace {
  top: number;
  bottom: number;
  /** How long the title stands still, alone in the middle. */
  waits: number;
  /** What comes before the credits. */
  title: () => string;
}

/** The credits, which go up until the last line stands in the middle. */
export class CreditRoll {
  private lines: { text: Phaser.GameObjects.Text; at: number }[] = [];
  private gone = 0;
  private end = 0;
  private waits: number;
  private readonly from: number;
  private readonly hurries: () => boolean;

  constructor(private readonly scene: Phaser.Scene, private readonly place: RollPlace) {
    this.waits = place.waits;
    this.from = (place.top + place.bottom) / 2;
    this.hurries = holdKeys(scene, [KeyName.Space, KeyName.Down, KeyName.S]);
    this.write();
    onLanguageChange(scene, () => this.write());
  }

  /** Nothing moves yet. */
  get isWaiting(): boolean {
    return this.waits > 0;
  }

  get isOver(): boolean {
    return this.gone >= this.end;
  }

  update(ms: number): void {
    const times = this.hurries() || this.scene.input.activePointer.isDown ? FASTER : 1;
    this.waits -= ms * times;
    if (this.waits <= 0) this.gone = Math.min(this.end, this.gone + (SPEED * times * ms) / 1000);
    this.move();
  }

  private write(): void {
    for (const { text } of this.lines) text.destroy();
    this.lines = [];
    let at = 0;
    const add = (words: string, size: FontSize, colour: Colour, height: number): void => {
      this.lines.push({ text: this.scene.add.text(GAME_WIDTH / 2, 0, words, textStyle(size, colour)).setOrigin(0.5, 0), at });
      at += height;
    };
    const { sections, last } = texts().menu.credits;
    add(this.place.title(), FontSize.Title, Colour.Selected, this.place.bottom - this.from + BEHIND);
    for (const { role, names } of sections) {
      add(role, FontSize.Small, Colour.Selected, LINE + 2);
      for (const name of names) add(name, FontSize.Small, Colour.Text, LINE);
      at += BETWEEN;
    }
    at += BETWEEN;
    add(last, FontSize.Normal, Colour.Selected, 0);
    this.end = at;
    this.move();
  }

  private move(): void {
    const { top, bottom } = this.place;
    for (const { text, at } of this.lines) {
      const y = Math.round(this.from - 16 + at - this.gone);
      text.setY(y).setAlpha(Phaser.Math.Clamp(Math.min(y - top, bottom - y - text.height) / FADES, 0, 1));
    }
  }
}
