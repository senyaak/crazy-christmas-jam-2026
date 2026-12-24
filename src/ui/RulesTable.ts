import * as Phaser from 'phaser';
import { Rank, Suit } from '../cards/CardGame';
import { onLanguageChange, texts } from '../text/language';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { paintTexture } from '../scenes/paintTexture';
import { eightTexture } from './CardSoldier';
import { holdKeys, KeyName } from './onKey';
import { suitImage } from './SuitChoice';

const PANEL = { width: 312, height: 246 };
const ROW = { first: 56, every: 36, card: 34, sign: 70, text: 92 };
const CARD = { width: 24, height: 28 };
const SUIT_EVERY = 34;
const RED = '#d01818';
const HOLD = { x: GAME_WIDTH - 8, y: 346 };

/** What the cards do, as long as Alt or the words at the edge of the picture are held. */
export class RulesTable {
  private readonly table: Phaser.GameObjects.Container;
  private readonly isHeld: () => boolean;
  private isPointed = false;

  constructor(private readonly scene: Phaser.Scene, depth: number) {
    this.table = scene.add.container((GAME_WIDTH - PANEL.width) / 2, (GAME_HEIGHT - PANEL.height) / 2).setDepth(depth + 1).setVisible(false);
    this.isHeld = holdKeys(scene, [KeyName.AltLeft, KeyName.AltRight]);
    const { keyboard } = scene.input;
    // Alone, Alt opens the menu of the browser
    const keep = (event: KeyboardEvent): void => {
      if (event.key === 'Alt') event.preventDefault();
    };
    if (keyboard !== null) keyboard.on('keydown', keep).on('keyup', keep);
    const words = scene.add.text(HOLD.x, HOLD.y, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(1, 0.5).setStroke(Colour.Night, 4).setDepth(depth).setInteractive({ useHandCursor: true });
    words.on(Phaser.Input.Events.POINTER_OVER, () => this.point(true)).on(Phaser.Input.Events.POINTER_OUT, () => this.point(false));
    const write = (): void => {
      words.setText(texts().cards.rules.hold);
      this.write();
    };
    write();
    onLanguageChange(scene, write);
  }

  get isOpen(): boolean {
    return this.table.visible;
  }

  update(): void {
    this.table.setVisible(this.isHeld() || this.isPointed);
  }

  private point(on: boolean): void {
    this.isPointed = on;
  }

  private write(): void {
    const { scene, table } = this;
    const { letters, rules } = texts().cards;
    table.removeAll(true);
    table.add(scene.add.rectangle(0, 0, PANEL.width, PANEL.height, 0x0b1026, 0.94).setOrigin(0).setStrokeStyle(2, 0xffd23f));
    table.add(scene.add.text(PANEL.width / 2, 14, rules.title, textStyle(FontSize.Normal, Colour.Selected)).setOrigin(0.5, 0));
    const words = (text: string) => (y: number): void => {
      table.add(scene.add.text(ROW.text, y, text, textStyle(FontSize.Normal, Colour.Text)).setOrigin(0, 0.5));
    };
    const rows: readonly [string | null, (y: number) => void][] = [
      [Rank.Six, words('+1')],
      [Rank.Seven, words('+2')],
      // The eight of the font looks like an S
      [null, (y) => table.add(scene.add.image(ROW.text, y, swapTexture(scene)).setOrigin(0, 0.5))],
      [letters[Rank.Queen], (y) => this.addSuits(y)],
      [letters[Rank.Ace], words(rules.skip)],
    ];
    rows.forEach(([rank, addWhat], i) => {
      const y = ROW.first + 8 + i * ROW.every;
      table.add(scene.add.rectangle(ROW.card, y, CARD.width, CARD.height, 0xffffff).setStrokeStyle(2, 0x8d8fb8));
      const at = { x: ROW.card + 1, y: y + 1 };
      table.add(rank === null
        ? scene.add.image(at.x, at.y, eightTexture(scene, RED)).setScale(2)
        : scene.add.text(at.x, at.y, rank, { ...textStyle(FontSize.Normal, Colour.Text), color: RED }).setOrigin(0.5));
      table.add(scene.add.text(ROW.sign, y, '=', textStyle(FontSize.Normal, Colour.Muted)).setOrigin(0.5));
      addWhat(y);
    });
  }

  private addSuits(y: number): void {
    Object.values(Suit).forEach((suit, i) => {
      const x = ROW.text + 14 + i * SUIT_EVERY;
      this.table.add(this.scene.add.rectangle(x, y, 30, 30, 0xffffff));
      this.table.add(suitImage(this.scene, suit).setPosition(x, y));
    });
  }
}

/** Two arrows, one to each side. */
function swapTexture(scene: Phaser.Scene): string {
  return paintTexture(scene, 'cards-swap', 44, 26, (rect) => {
    const arrow = (colour: number, top: number, toRight: boolean): void => {
      const put = (x: number, y: number, w: number, h: number): void => rect(colour, toRight ? x : 44 - x - w, top + y, w, h);
      put(0, 4, 34, 4);
      for (let i = 0; i < 6; i++) put(32 + i * 2, i, 2, 12 - i * 2);
    };
    arrow(0xffd23f, 0, true);
    arrow(0x37e6ff, 14, false);
  });
}
