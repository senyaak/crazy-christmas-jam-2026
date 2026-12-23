import type * as Phaser from 'phaser';
import { Colour, FontSize, textStyle } from '../view';

const PLACE = { x: 8, y: 20 };
/** The bar of an enemy ends at the right edge, and is of another colour. */
const ENEMY = 0xb05cff;
const CELL = { width: 22, height: 10 };
/** The black between the cells and around them. */
const GAP = 2;
const FULL = 0xff4a4a;
const EMPTY = 0x3a1626;
const LOST_MS = 90;
/** Before all that is in the game. */
const DEPTH = 20;

/** What Elfos or an enemy has left: a strip cut into cells. */
export class HealthBar {
  private readonly parts: Phaser.GameObjects.Components.Visible[];
  private readonly cells: Phaser.GameObjects.Rectangle[];
  private left: number;
  private readonly colour: number;

  constructor(private readonly scene: Phaser.Scene, full: number, right: number | null = null) {
    this.left = full;
    const x = right === null ? PLACE.x : right - full * (CELL.width + GAP) - GAP;
    const colour = right === null ? FULL : ENEMY;
    const title = scene.add.text(x, PLACE.y - 12, 'HP', textStyle(FontSize.Small, Colour.Text)).setStroke(Colour.Night, 4).setScrollFactor(0);
    const back = scene.add
      .rectangle(x, PLACE.y, full * (CELL.width + GAP) + GAP, CELL.height + GAP * 2, 0x000000)
      .setOrigin(0)
      .setScrollFactor(0);
    this.cells = Array.from({ length: full }, (_, i) =>
      scene.add
        .rectangle(x + GAP + i * (CELL.width + GAP), PLACE.y + GAP, CELL.width, CELL.height, colour)
        .setOrigin(0)
        .setScrollFactor(0));
    this.colour = colour;
    this.parts = [title, back, ...this.cells];
    for (const part of [title, back, ...this.cells]) part.setDepth(DEPTH);
  }

  setVisible(visible: boolean): this {
    for (const part of this.parts) part.setVisible(visible);
    return this;
  }

  /** The cells that are lost blink before they go dark; those that he gets back light up. */
  show(hp: number): void {
    const lost = this.cells.slice(hp, this.left);
    const won = this.cells.slice(this.left, hp);
    for (const cell of won) {
      this.scene.tweens.killTweensOf(cell);
      cell.setAlpha(1).setFillStyle(0xffffff);
      this.scene.tweens.add({ targets: cell, scaleY: 1.6, duration: 140, yoyo: true, onComplete: () => cell.setScale(1).setFillStyle(this.colour) });
    }
    this.left = hp;
    for (const cell of lost) {
      cell.setFillStyle(0xffffff);
      this.scene.tweens.add({ targets: cell, alpha: 0.2, duration: LOST_MS, yoyo: true, repeat: 2, onComplete: () => cell.setAlpha(1).setFillStyle(EMPTY) });
    }
  }
}
