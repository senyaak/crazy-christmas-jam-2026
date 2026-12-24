import * as Phaser from 'phaser';
import { onLanguageChange } from '../text/language';
import { Colour, FontSize, GAME_WIDTH, textStyle } from '../view';

export enum NotePlace {
  /** At the top right, beside the icon of the collectable. */
  Corner = 'corner',
  /** In the middle at the top. */
  Top = 'top',
}
const PADDING = 8;
const HEIGHT = 22;
const IN_MS = 250;
const STAYS_MS = 2600;
const OUT_MS = 500;
/** Before the giant cards too. */
const DEPTH = 450;

/** A note that comes and goes: what somebody will remember, or what was found. */
export class Note {
  private readonly note: Phaser.GameObjects.Container;
  private readonly back: Phaser.GameObjects.Rectangle;
  private readonly words: Phaser.GameObjects.Text;

  constructor(private readonly scene: Phaser.Scene, private readonly place: NotePlace, private readonly say: () => string) {
    this.back = scene.add.rectangle(0, 0, 0, HEIGHT, 0x05060a, 0.85).setOrigin(1, 0).setStrokeStyle(1, 0x8d8fb8);
    this.words = scene.add.text(-PADDING, HEIGHT / 2 + 1, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(1, 0.5);
    this.note = scene.add.container(0, 14, [this.back, this.words]).setDepth(DEPTH).setScrollFactor(0, 0, true).setVisible(false);
    this.write();
    onLanguageChange(scene, () => this.write());
  }

  /** Comes in from the right, stays a while and fades; a note that is still there starts anew. */
  show(): void {
    this.scene.tweens.killTweensOf(this.note);
    this.note.setVisible(true).setAlpha(0).setX(this.right() + 24);
    this.scene.tweens.add({ targets: this.note, x: this.right(), alpha: 1, duration: IN_MS, ease: 'Quad.easeOut' });
    this.scene.tweens.add({ targets: this.note, alpha: 0, delay: IN_MS + STAYS_MS, duration: OUT_MS, onComplete: () => this.note.setVisible(false) });
  }

  private right(): number {
    return this.place === NotePlace.Corner ? GAME_WIDTH - 50 : Math.round((GAME_WIDTH + this.back.width) / 2);
  }

  private write(): void {
    this.words.setText(this.say());
    this.back.setSize(this.words.width + PADDING * 2, HEIGHT).setOrigin(1, 0);
    if (!this.scene.tweens.isTweening(this.note)) this.note.setX(this.right());
  }
}
