import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { lineLength, speak } from '../sound/effects';
import { fadeOutMusic, playMusic } from '../sound/music';
import { type Frame, Line, spoken, STORIES, StoryKey } from '../story/stories';
import { language, onLanguageChange, texts } from '../text/language';
import { KeyName, onKey } from '../ui/onKey';
import { Subtitle } from '../ui/Subtitle';
import { Colour, FontSize, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';

const FADE_MS = 500;
/** How long a frame stays after its line. */
const REST_MS = 900;
/** The pictures stand a little higher, so that the bar hides less of them. */
const PICTURE_Y = -24;

/** Where the house of Santa is in the first picture and in the second, which is the same house from further off. */
const HOUSE_NEAR = { x: 305, y: 190 };
const HOUSE_FAR = { x: 327, y: 265 };
const HOUSE_TIMES = 2.33;
const PULL_BACK_MS = 2200;

/** What the scene is started with. */
export interface StoryStart {
  story: StoryKey;
}

export interface StorySnapshot {
  story: StoryKey;
  /** From 1. */
  frame: number;
}

/** A part of the story: pictures, and Santa who tells it. */
export class StoryScene extends Phaser.Scene {
  private story = StoryKey.Intro;
  private index = 0;
  private left = 0;
  private leaving = false;
  private picture: Phaser.GameObjects.Image | null = null;
  private subtitle!: Subtitle;
  private hint!: Phaser.GameObjects.Text;
  private stopLine: () => void = () => undefined;

  constructor() {
    super(SceneKey.Story);
  }

  snapshot(): StorySnapshot {
    return { story: this.story, frame: this.index + 1 };
  }

  create({ story }: StoryStart): void {
    this.story = story;
    this.leaving = false;
    this.picture = null;
    // The first story opens out of the white light of the pit
    const from = story === StoryKey.Intro ? 255 : 0;
    this.cameras.main.setBackgroundColor('#000000').fadeIn(FADE_MS * 2, from, from, from);
    this.subtitle = new Subtitle(this, 1);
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

  private get frames(): readonly Frame[] {
    return STORIES[this.story].frames;
  }

  private next(): void {
    if (this.index + 1 < this.frames.length) this.show(this.index + 1);
    else this.leave();
  }

  private leave(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.stopLine();
    fadeOutMusic(this, FADE_MS);
    const camera = this.cameras.main;
    camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(STORIES[this.story].next));
    camera.fadeOut(FADE_MS);
  }

  private show(index: number): void {
    if (this.leaving) return;
    this.index = index;
    const old = this.picture;
    const { line, picture } = this.frames[index];
    this.picture = picture === null ? null : this.add.image(0, PICTURE_Y, picture).setOrigin(0);
    if (this.picture !== null && line === Line.Intro2) this.pullBack(this.picture);
    else if (this.picture !== null) this.tweens.add({ targets: this.picture, alpha: { from: 0, to: 1 }, duration: FADE_MS });
    if (old !== null) {
      this.tweens.killTweensOf(old);
      this.tweens.add({ targets: old, alpha: 0, duration: FADE_MS, onComplete: () => old.destroy() });
    }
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

  private tell(): void {
    if (this.leaving) return;
    const { line, picture } = this.frames[this.index];
    this.hint.setText(texts().storyHint);
    this.subtitle.show(texts().santa[line], picture === null);
    this.stopLine();
    const sound = spoken(line, language());
    this.stopLine = speak(this, sound);
    this.left = lineLength(this, sound) + REST_MS;
  }
}
