import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { Milestone, milestones } from '../milestones';
import { playEffect } from '../sound/effects';
import { onLanguageChange, texts } from '../text/language';
import { Colour, FontSize, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';
import { fadeTo, isBeingLeft } from './open';
import { paintTexture } from './paintTexture';

// The jam asks for these words, in English, before the game begins

const WARNING = ['THIS GAME WAS MADE', 'WITH HELP OF AI: CLAUDE'];
const NAME = 'CLAUDE';
const ROWS = { name: 92, all: 150, warning: 196, line: 32, notes: 276, note: 14, press: 338 };
/** First the light finds the impostor; then he rolls over the place of the name, and stops behind it. */
const ROLL = { from: 64, to: GAME_WIDTH - 64, waits: 800, ms: 2800, radius: 26 };
const DONE_MS = ROLL.waits + ROLL.ms;
/** The cone of light over him: how wide it is above and at his feet, and how far down these are. */
const LIGHT = { top: 14, foot: 52, feet: 40, colour: 0xfff3c0 };
const LETTER = FontSize.Huge;
const COMES_MS = 500;
const LEAVES_MS = 450;
const CELL = 2;
const SIZE = 38;

const FUR = 0xd97757;
const DARK = 0x2a1410;

/** A round thing with rays that claims to be Claude: cross-eyed, with one tooth, and in the hat of Santa. */
function impostorTexture(scene: Phaser.Scene): string {
  return paintTexture(scene, 'impostor', SIZE * CELL, SIZE * CELL, (rect) => {
    const dot = (colour: number, x: number, y: number, w = 1, h = 1): void => rect(colour, x * CELL, y * CELL, w * CELL, h * CELL);
    const middle = SIZE / 2;
    const isBody = (x: number, y: number): boolean => {
      const [dx, dy] = [x + 0.5 - middle, y + 0.5 - middle];
      return Math.hypot(dx, dy) < 11.5 + 4 * Math.abs(Math.cos(Math.atan2(dy, dx) * 5));
    };
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        if (isBody(x, y)) dot(FUR, x, y);
        else if (isBody(x - 1, y) || isBody(x + 1, y) || isBody(x, y - 1) || isBody(x, y + 1)) dot(DARK, x, y);
      }
    }
    // One eye is bigger than the other, and they look at each other
    dot(DARK, 11, 15, 8, 8);
    dot(0xffffff, 12, 16, 6, 6);
    dot(DARK, 16, 18, 2, 3);
    dot(DARK, 21, 16, 6, 6);
    dot(0xffffff, 22, 17, 4, 4);
    dot(DARK, 22, 18, 2, 2);
    dot(DARK, 13, 25, 13, 2);
    dot(DARK, 12, 24);
    dot(DARK, 26, 24);
    dot(0xffffff, 17, 27, 3, 3);
    // The hat
    for (let row = 0; row < 9; row++) dot(0xc8202c, 13 + Math.round(row * -0.1), 9 - row, Math.max(2, 14 - row), 1);
    dot(0xf4f1de, 10, 10, 18, 3);
    dot(0xf4f1de, 11, 1, 5, 4);
  });
}

/** Before everything else: this game was made with help of AI. */
export class DisclosureScene extends Phaser.Scene {
  private impostor!: Phaser.GameObjects.Image;
  private letters: Phaser.GameObjects.Text[] = [];
  private light!: Phaser.GameObjects.Graphics;
  private all!: Phaser.GameObjects.Text;
  private notes!: Phaser.GameObjects.Text;
  private press!: Phaser.GameObjects.Text;
  private elapsed = 0;

  constructor() {
    super(SceneKey.Disclosure);
  }

  create(): void {
    this.elapsed = 0;
    // Out of the colour that the loading leaves behind
    this.cameras.main.fadeIn(COMES_MS, 0x0b, 0x10, 0x26);
    const middle = GAME_WIDTH / 2;
    this.light = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    this.all = this.add.text(middle, ROWS.all, '', textStyle(FontSize.Normal, Colour.Good)).setOrigin(0.5, 0);
    WARNING.forEach((words, i) => this.add.text(middle, ROWS.warning + i * ROWS.line, words, textStyle(FontSize.Large, Colour.Text)).setOrigin(0.5, 0));
    const left = middle - (NAME.length * LETTER) / 2;
    this.letters = [...NAME].map((letter, i) => this.add.text(left + i * LETTER, ROWS.name, letter, textStyle(LETTER, Colour.Selected)).setOrigin(0, 0.5).setShadow(4, 4, '#7a1f3d', 0).setVisible(false));
    this.notes = this.add.text(middle, ROWS.notes, '', { ...textStyle(FontSize.Small, Colour.Muted), align: 'center', lineSpacing: ROWS.note - FontSize.Small }).setOrigin(0.5, 0);
    this.press = this.add.text(middle, ROWS.press, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(0.5, 0);
    onLanguageChange(this, () => this.write());
    this.write();
    this.impostor = this.add.image(ROLL.from, ROWS.name, impostorTexture(this));
    const { keyboard } = this.input;
    if (keyboard === null) console.warn('No keyboard input: only the mouse goes on from the disclosure');
    else keyboard.on('keydown', (event: KeyboardEvent) => {
      if (!event.repeat) this.goOn();
    });
    this.input.on(Phaser.Input.Events.POINTER_UP, () => this.goOn());
    milestones.emit(Milestone.Ready, undefined);
  }

  /** The name stands there. */
  private get isWritten(): boolean {
    return this.elapsed >= DONE_MS;
  }

  private write(): void {
    const { all, notes, press } = texts().disclosure;
    this.all.setText(all);
    this.notes.setText(notes);
    this.press.setText(press);
  }

  override update(_time: number, delta: number): void {
    const wasWritten = this.isWritten;
    const before = this.elapsed;
    this.elapsed += delta;
    const part = Phaser.Math.Easing.Sine.InOut(Phaser.Math.Clamp((this.elapsed - ROLL.waits) / ROLL.ms, 0, 1));
    const x = Phaser.Math.Linear(ROLL.from, ROLL.to, part);
    // He comes to rest on his feet
    this.impostor.setPosition(x, ROWS.name - Math.abs(Math.sin(part * Math.PI * 4)) * 10 * (1 - part)).setRotation((x - ROLL.to) / ROLL.radius);
    this.shine(x);
    if (before < ROLL.waits / 2 && this.elapsed >= ROLL.waits / 2) this.glint(x + 16, ROWS.name - 22, 0);
    for (const letter of this.letters) {
      if (letter.visible || x < letter.x + LETTER / 2) continue;
      letter.setVisible(true);
      playEffect(this, Asset.Key);
    }
    this.press.setVisible(this.isWritten && Math.floor(this.elapsed / 500) % 3 !== 2);
    if (wasWritten || !this.isWritten) return;
    playEffect(this, Asset.Good);
    this.glint(x + 16, ROWS.name - 22, 0);
    this.letters.forEach((letter, i) => this.glint(letter.x + LETTER - 14, ROWS.name - 20 + (i % 3) * 16, 150 + i * 90));
    this.tweens.add({ targets: this.impostor, scaleY: 0.8, scaleX: 1.15, duration: 110, yoyo: true });
  }

  /** The light goes on, flickers once, and follows him. */
  private shine(x: number): void {
    const on = Math.min(1, this.elapsed / (ROLL.waits / 2));
    const strength = this.elapsed < 160 && this.elapsed > 90 ? 0 : on;
    const foot = ROWS.name + LIGHT.feet;
    this.light.clear();
    for (const [wide, alpha] of [[1, 0.1], [0.72, 0.12]]) {
      this.light.fillStyle(LIGHT.colour, alpha * strength);
      this.light.fillPoints([[x - LIGHT.top * wide, 0], [x + LIGHT.top * wide, 0], [x + LIGHT.foot * wide, foot], [x - LIGHT.foot * wide, foot]].map(([px, py]) => new Phaser.Math.Vector2(px, py)), true);
      this.light.fillEllipse(x, foot, LIGHT.foot * 2 * wide, 14 * wide, 24);
    }
  }

  private glint(x: number, y: number, delay: number): void {
    const star = this.add.star(x, y, 4, 3, 15, 0xffffff).setScale(0);
    this.tweens.add({ targets: star, scale: 1, angle: 90, delay, duration: 200, yoyo: true, onComplete: () => star.destroy() });
  }

  /** The first press writes the name to its end, the second opens the menu. */
  private goOn(): void {
    if (isBeingLeft(this)) return;
    if (this.isWritten) fadeTo(this, SceneKey.Menu, { ms: LEAVES_MS }, { comesFromBlack: true });
    else this.elapsed = DONE_MS - 1;
  }
}
