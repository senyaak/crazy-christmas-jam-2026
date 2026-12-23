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

function widthOf(full: number): number {
  return full * (CELL.width + GAP) + GAP;
}

/** What Elfos or an enemy has left: a strip cut into cells. */
export class HealthBar {
  private readonly title: Phaser.GameObjects.Text;
  private readonly back: Phaser.GameObjects.Rectangle;
  private readonly cells: Phaser.GameObjects.Rectangle[] = [];
  private left: number;
  private readonly colour: number;

  constructor(private readonly scene: Phaser.Scene, full: number, right: number | null = null) {
    this.left = full;
    const x = right === null ? PLACE.x : right - widthOf(full);
    this.colour = right === null ? FULL : ENEMY;
    this.title = scene.add.text(x, PLACE.y - 12, 'HP', textStyle(FontSize.Small, Colour.Text)).setStroke(Colour.Night, 4).setScrollFactor(0).setDepth(DEPTH);
    this.back = scene.add.rectangle(x, PLACE.y, 0, CELL.height + GAP * 2, 0x000000).setOrigin(0).setScrollFactor(0).setDepth(DEPTH);
    this.grow(full, this.colour);
  }

  setVisible(visible: boolean): this {
    for (const part of [this.title, this.back, ...this.cells]) part.setVisible(visible);
    return this;
  }

  /**
   * The cells that are lost blink before they go dark; those that he gets back light up. The strip gets longer when he has more
   * cells than before.
   */
  show(hp: number, full = this.cells.length): void {
    this.grow(full, EMPTY);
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

  private grow(full: number, colour: number): void {
    const { back, cells, scene } = this;
    back.setSize(widthOf(full), back.height);
    while (cells.length < full) {
      const x = back.x + GAP + cells.length * (CELL.width + GAP);
      cells.push(scene.add.rectangle(x, PLACE.y + GAP, CELL.width, CELL.height, colour).setOrigin(0).setScrollFactor(0).setDepth(DEPTH));
    }
  }
}
