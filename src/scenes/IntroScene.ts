import * as Phaser from 'phaser';
import { Asset, INTRO_PICTURES, introLine } from '../assets';
import { lineLength, speak } from '../sound/effects';
import { fadeOutMusic, playMusic } from '../sound/music';
import { language, onLanguageChange, texts } from '../text/language';
import { KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';

const FADE_MS = 500;
/** How long a frame stays after its line. */
const REST_MS = 900;
const BAR_HEIGHT = 66;
/** The pictures stand a little higher, so that the bar hides less of them. */
const PICTURE_Y = -24;

/** Where the house of Santa is in the first picture and in the second, which is the same house from further off. */
const HOUSE_NEAR = { x: 305, y: 190 };
const HOUSE_FAR = { x: 327, y: 265 };
const HOUSE_TIMES = 2.33;
const PULL_BACK_MS = 2200;

/** The story before the game: pictures, and Santa who tells it. */
export class IntroScene extends Phaser.Scene {
  private frame = 0;
  private left = 0;
  private leaving = false;
  private picture: Phaser.GameObjects.Image | null = null;
  private bar!: Phaser.GameObjects.Rectangle;
  private subtitle!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private stopLine: () => void = () => undefined;

  constructor() {
    super(SceneKey.Intro);
  }

  get frameNumber(): number {
    return this.frame + 1;
  }

  create(): void {
    this.leaving = false;
    this.picture = null;
    this.cameras.main.setBackgroundColor('#000000').fadeIn(FADE_MS * 2, 255, 255, 255);
    this.bar = this.add.rectangle(0, GAME_HEIGHT - BAR_HEIGHT, GAME_WIDTH, BAR_HEIGHT, 0x000000, 0.78).setOrigin(0).setDepth(1);
    this.subtitle = this.add
      .text(GAME_WIDTH / 2, 0, '', {
        ...textStyle(FontSize.Normal, Colour.Text),
        align: 'center',
        lineSpacing: 4,
      })
      .setOrigin(0.5)
      .setDepth(1);
    this.hint = this.add
      .text(GAME_WIDTH - 8, 38, '', textStyle(FontSize.Small, Colour.Text))
      .setOrigin(1, 0)
      .setStroke(Colour.Night, 4)
      .setDepth(1);

    playMusic(this, Asset.IntroMusic);
    this.show(0);
    onKey(this, [KeyName.Space, KeyName.Enter], () => this.next());
    this.input.on(Phaser.Input.Events.POINTER_UP, () => this.next());
    onKey(this, KeyName.Escape, () => this.leave());
    // The line is told anew in the other language
    onLanguageChange(this, () => this.tell());
  }

  override update(_time: number, delta: number): void {
    this.left -= delta;
    if (this.left <= 0) this.next();
  }

  private next(): void {
    if (this.frame + 1 < INTRO_PICTURES.length) this.show(this.frame + 1);
    else this.leave();
  }

  private leave(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.stopLine();
    fadeOutMusic(this, FADE_MS);
    const camera = this.cameras.main;
    camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(SceneKey.Booth));
    camera.fadeOut(FADE_MS);
  }

  private show(frame: number): void {
    if (this.leaving) return;
    this.frame = frame;
    const old = this.picture;
    const key = INTRO_PICTURES[frame];
    this.picture = key === null ? null : this.add.image(0, PICTURE_Y, key).setOrigin(0);
    if (this.picture !== null && frame === 1) this.pullBack(this.picture);
    else if (this.picture !== null) this.tweens.add({ targets: this.picture, alpha: { from: 0, to: 1 }, duration: FADE_MS });
    if (old !== null) {
      this.tweens.killTweensOf(old);
      this.tweens.add({ targets: old, alpha: 0, duration: FADE_MS, onComplete: () => old.destroy() });
    }

    // In the dark there is nothing to look at but the words
    const dark = this.picture === null;
    this.bar.setVisible(!dark);
    this.subtitle.setY(dark ? GAME_HEIGHT / 2 : GAME_HEIGHT - BAR_HEIGHT / 2);
    this.tell();
  }

  /** The camera moves away from the house, and there is a factory behind it. */
  private pullBack(picture: Phaser.GameObjects.Image): void {
    this.tweens.add({
      targets: picture,
      scale: { from: HOUSE_TIMES, to: 1 },
      x: { from: HOUSE_NEAR.x - HOUSE_FAR.x * HOUSE_TIMES, to: 0 },
      y: { from: PICTURE_Y + HOUSE_NEAR.y - HOUSE_FAR.y * HOUSE_TIMES, to: PICTURE_Y },
      duration: PULL_BACK_MS,
      ease: 'Sine.easeInOut',
    });
  }

  /** Breaks the words into as few lines as they need, and those as even as can be. */
  private setSubtitle(words: string): void {
    const linesAt = (width: number): string[] => this.subtitle.setWordWrapWidth(width).getWrappedText(words);
    let width = GAME_WIDTH - 24;
    const fewest = linesAt(width).length;
    while (linesAt(width - FontSize.Normal).length === fewest && width > GAME_WIDTH / 3) width -= FontSize.Normal;
    this.subtitle.setWordWrapWidth(width).setText(words);
  }

  private tell(): void {
    if (this.leaving) return;
    const { lines, hint } = texts().intro;
    this.hint.setText(hint);
    this.setSubtitle(lines[this.frame]);
    this.stopLine();
    const line = introLine(this.frame, language());
    this.stopLine = speak(this, line);
    this.left = lineLength(this, line) + REST_MS;
  }
}
