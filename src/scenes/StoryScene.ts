import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { lineLength, playEffect, speak } from '../sound/effects';
import { hush, say, spokenFile, Voice } from '../sound/voices';
import { fadeOutMusic, isMusicOn, playMusic, type Track } from '../sound/music';
import { Collectable, hasDr47, isMaster } from '../save';
import { pictureOf } from '../ui/CollectableIcon';
import { Beat, type Frame, Line, STORIES, StoryKey } from '../story/stories';
import { Bubble } from '../ui/Bubble';
import { onLanguageChange, texts } from '../text/language';
import { KeyName, onKey } from '../ui/onKey';
import { TapOrHold } from '../ui/TapOrHold';
import { Subtitle } from '../ui/Subtitle';
import { Colour, CORNER_HINT, FontSize, GAME_HEIGHT, GAME_WIDTH, NEON, textStyle } from '../view';
import { restore } from '../session';
import { SceneKey } from './keys';
import { fadeTo, isBeingLeft, pause } from './open';

const MUSIC: Record<StoryKey, Track | null> = {
  [StoryKey.Intro]: Asset.IntroMusic,
  [StoryKey.Won]: Asset.IntroMusic,
  [StoryKey.Lost]: Asset.IntroMusic,
  // What played before plays on
  [StoryKey.Hollow]: null,
  [StoryKey.Roses]: Asset.RosesMusic,
  [StoryKey.Epilogue]: Asset.EpilogueMusic,
  [StoryKey.Secret]: Asset.EpilogueMusic,
};
const FADE_MS = 500;
/** How long a frame stays after its line. */
const REST_MS = 900;
/** A frame without words stays so long, and one that Santa does not say as long as it takes to read. */
const SILENT_MS = 3200;
/** Eyes in the dark shaft, and what of the picture is dark. */
const EYES = { count: 15, x: 445, y: 240, width: 150, height: 74 };
const CRIES = { x: 330, y: 106 };
/** Where the opening to the outside is in the picture, and how the owl passes there, too fast to be looked at. */
const OPENING = { x: 240, y: 8, width: 174, height: 280, sky: 0x2f4596 };
const PASSES = [{ at: 900, from: 560, to: 80, high: 90, scale: 1.3, sound: Asset.Hoot }, { at: 2100, from: 80, to: 560, high: 130, scale: 1.9, sound: Asset.Whoosh }] as const;
const PASS_MS = 420;
const BEHIND = -1;
/** DR-47 waits until Santa has told the line, and so long after it. */
const WORRY = { x: 150, y: 275, after: 350 };
/** Something under his shirt begins to glow, flickers, and then burns. */
const GLOWS = { after: 700, ms: 2600, flickers: 5, stays: 1600 };
/** They come out of Elfos one after the other, turn around him faster and faster, and all gets white. */
const CHAOS = { x: 320, y: 172, wide: 190, high: 92, after: 700, every: 260, out: 900, turns: 0.16, faster: 0.2, white: 5200, ms: 7000 };
const QUAKES = [0, 1500, 3000, 4500] as const;
const SUPER = { white: 900, ms: 5200 };
const WHITE_DEPTH = 0.5;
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
  /** What belongs to one frame only. */
  private extras: Phaser.GameObjects.GameObject[] = [];
  private speech!: Bubble;
  /** What DR-47 says now. */
  private worries = false;
  /** The Queen cries for her guard now. */
  private cries = false;
  private index = 0;
  private left = 0;
  private picture: Phaser.GameObjects.Image | null = null;
  private subtitle!: Subtitle;
  private hint!: Phaser.GameObjects.Text;
  private keys!: TapOrHold;
  private stopLine: () => void = () => undefined;

  constructor(key = SceneKey.Story) {
    super(key);
  }

  snapshot(): StorySnapshot {
    return { story: this.story, frame: this.index + 1 };
  }

  /** For the session. */
  keepState(): object | null {
    return isBeingLeft(this) ? null : { index: this.index };
  }

  create({ story }: StoryStart): void {
    this.story = story;
    this.picture = null;
    this.extras = [];
    this.worries = this.cries = false;
    // The first story opens out of the white light of the pit
    const from = story === StoryKey.Intro ? 255 : 0;
    this.cameras.main.setBackgroundColor('#000000').fadeIn(FADE_MS * 2, from, from, from);
    this.subtitle = new Subtitle(this, 1, 1);
    this.hint = this.add
      .text(CORNER_HINT.x, CORNER_HINT.y, '', textStyle(FontSize.Small, Colour.Text))
      .setOrigin(1, 0)
      .setStroke(Colour.Night, 4)
      .setDepth(1);

    this.speech = new Bubble(this, undefined, 2);
    const track = MUSIC[story];
    if (track !== null) playMusic(this, track);
    const kept = { index: 0 };
    restore(this, kept);
    this.show(kept.index);
    this.keys = new TapOrHold(this, { tap: () => this.next(), hold: () => this.leave() });
    onKey(this, KeyName.Escape, () => pause(this));
    // Santa ends the line in the language he has begun it in
    onLanguageChange(this, () => this.write());
  }

  override update(_time: number, delta: number): void {
    this.keys.update(delta);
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

  /** What the next screen is told. */
  protected end(): object | undefined {
    return undefined;
  }

  private leave(): void {
    if (isBeingLeft(this)) return;
    fadeTo(this, STORIES[this.story].next, { ms: FADE_MS }, this.end());
    this.stopLine();
    hush(this);
    if (isMusicOn()) fadeOutMusic(this, FADE_MS);
  }

  private show(index: number): void {
    if (isBeingLeft(this)) return;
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
    for (const extra of this.extras) extra.destroy();
    this.extras = [];
    this.worries = this.cries = false;
    this.speech.hide();
    hush(this);
    this.beat(this.frames[index].beat);
    this.tell();
  }

  private beat(beat: Beat | undefined): void {
    if (beat === Beat.Owl) this.passOutside();
    else if (beat === Beat.Eyes) this.openEyes();
    else if (beat === Beat.Hope) {
      playMusic(this, Asset.JingleMusic);
      const { dim } = this.frames[this.index];
      if (dim !== undefined) this.kindle(dim);
    }
    else if (beat === Beat.Chaos) this.unleash();
    else if (beat === Beat.Super) this.shine();
    else if (beat === Beat.March) playEffect(this, Asset.Whoosh);
    else if (beat === Beat.Treason) {
      this.cries = true;
      this.cameras.main.shake(260, 0.01);
      this.time.delayedCall(0, () => {
        this.left = Math.max(this.left, say(this, Voice.QueenTreason) + REST_MS);
      });
    } else if (beat === Beat.Smokes) playEffect(this, Asset.Sizzle);
    else if (beat === Beat.Leaps) {
      playEffect(this, Asset.Squeak);
      playEffect(this, Asset.Whoosh);
    }
    else if (beat === Beat.Laser) {
      playEffect(this, Asset.Laser);
      this.cameras.main.flash(260, 255, 60, 60).shake(260, 0.012);
    } else if (beat === Beat.Worries && hasDr47()) {
      const { line } = this.frames[this.index];
      const told = line === null ? 0 : lineLength(this, spokenFile(this, line));
      const timer = this.time.delayedCall(told + WORRY.after, () => {
        if (this.frames[this.index].beat !== Beat.Worries) return;
        playEffect(this, Asset.Robot);
        this.worries = true;
        this.write();
        this.left = Math.max(this.left, say(this, isMaster() ? Voice.DrMaster : Voice.DrMeatbag) + REST_MS);
      });
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => timer.remove());
    }
  }

  /** The light grows out of the dark: the picture without it lies over the other one. */
  private kindle(before: string): void {
    const dim = this.add.image(0, PICTURE_Y, before).setOrigin(0);
    this.extras.push(dim);
    this.tweens.addCounter({
      from: 0, to: 1, delay: GLOWS.after, duration: GLOWS.ms,
      onUpdate: (tween) => {
        const part = tween.getValue() ?? 0;
        // It flickers most when it is half there
        const flicker = Math.sin(part * Math.PI * 2 * GLOWS.flickers) * 0.22 * Math.sin(part * Math.PI);
        if (dim.active) dim.setAlpha(Phaser.Math.Clamp(1 - part * part + flicker, 0, 1));
      },
    });
  }

  /** The earth quakes, and everything that he has found flies out of him. */
  private unleash(): void {
    if (isMusicOn()) fadeOutMusic(this, 600);
    this.cameras.main.shake(CHAOS.ms, 0.006);
    for (const at of QUAKES) {
      this.time.delayedCall(at, () => {
        if (this.frames[this.index].beat === Beat.Chaos) playEffect(this, Asset.Rumble);
      });
    }
    const all = Object.values(Collectable).map((what) => {
      const { texture, scale } = pictureOf(this, what);
      const glow = this.add.star(CHAOS.x, CHAOS.y, 8, 12, 26, 0xffe27a, 0.4).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
      return { glow, scale, image: this.add.image(CHAOS.x, CHAOS.y, texture).setVisible(false) };
    });
    const white = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0xffffff).setOrigin(0).setAlpha(0).setDepth(WHITE_DEPTH);
    this.extras.push(white, ...all.flatMap(({ glow, image }) => [glow, image]));
    this.tweens.add({ targets: white, alpha: 1, delay: CHAOS.white, duration: CHAOS.ms - CHAOS.white - 300, ease: 'Quad.easeIn' });
    let flown = 0;
    this.tweens.addCounter({
      from: 0, to: CHAOS.ms, duration: CHAOS.ms,
      onUpdate: (tween) => {
        if (!white.active) return;
        const now = tween.getValue() ?? 0;
        const seconds = now / 1000;
        all.forEach(({ glow, image, scale }, i) => {
          const since = now - CHAOS.after - i * CHAOS.every;
          if (since < 0) return;
          if (i >= flown) {
            flown = i + 1;
            playEffect(this, Asset.Pop);
          }
          const out = Phaser.Math.Easing.Back.Out(Math.min(1, since / CHAOS.out));
          const angle = Math.PI * 2 * (i / all.length + seconds * CHAOS.turns + seconds * seconds * CHAOS.faster / 2);
          const x = CHAOS.x + Math.sin(angle) * CHAOS.wide * out;
          const y = CHAOS.y - Math.cos(angle) * CHAOS.high * out;
          image.setPosition(Math.round(x), Math.round(y)).setScale(scale * (0.4 + out)).setVisible(true);
          glow.setPosition(x, y).setAngle(now / 8).setVisible(true);
        });
      },
    });
  }

  /** Out of the white comes the golden one. */
  private shine(): void {
    playMusic(this, Asset.SuperMusic);
    playEffect(this, Asset.Won);
    const white = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0xffffff).setOrigin(0).setDepth(WHITE_DEPTH);
    this.extras.push(white);
    this.tweens.add({ targets: white, alpha: 0, delay: 250, duration: SUPER.white });
    if (this.picture === null) return;
    // It comes nearer, and trembles with power
    this.picture.setOrigin(0.5).setPosition(GAME_WIDTH / 2, PICTURE_Y + GAME_HEIGHT / 2);
    this.tweens.add({ targets: this.picture, scale: { from: 1, to: 1.08 }, duration: SUPER.ms, ease: 'Sine.easeOut' });
    this.cameras.main.shake(SUPER.ms, 0.0025);
  }

  /** The opening is cut out of the picture: the sky and the owl are behind it. */
  private passOutside(): void {
    const { x, y, width, height } = OPENING;
    const sky = this.add.rectangle(x, y, width, height, OPENING.sky).setOrigin(0).setDepth(BEHIND);
    this.extras.push(sky);
    this.tweens.add({ targets: sky, alpha: { from: 0, to: 1 }, duration: FADE_MS });
    PASSES.forEach(({ at, from, to, high, scale, sound }) => {
      this.time.delayedCall(at, () => {
        if (!sky.active) return;
        playEffect(this, sound);
        const owl = this.add.image(from, high, Asset.Owl).setTintMode(Phaser.TintModes.FILL).setTint(0x05060a).setScale(scale).setFlipX(to > from).setDepth(BEHIND);
        this.extras.push(owl);
        this.tweens.add({ targets: owl, x: to, y: high + 30, duration: PASS_MS });
      });
    });
  }

  /** Pair after pair, first deep down, and then nearer and nearer. */
  private openEyes(): void {
    const { RND } = Phaser.Math;
    for (let i = 0; i < EYES.count; i++) {
      const angle = i * 2.4;
      const far = Math.sqrt((i + 0.5) / EYES.count);
      const size = 1 + Math.round(far * 2);
      const eyes = this.add.container(EYES.x + Math.cos(angle) * far * EYES.width, EYES.y + Math.sin(angle) * far * EYES.height).setVisible(false);
      for (const side of [-1, 1]) {
        const eye = this.add.rectangle(side * size * 4, 0, size * 4, size * 2, i % 3 === 0 ? 0xffd23f : 0xff3b2f).setAngle(side * 18);
        eyes.add([eye, this.add.rectangle(side * size * 4 - side, 0, size, size * 2, 0x140a14)]);
      }
      this.extras.push(eyes);
      this.tweens.add({ targets: eyes, scaleY: { from: 1, to: 0.1 }, delay: RND.between(900, 2600), duration: 70, yoyo: true, repeat: -1, repeatDelay: RND.between(900, 2400) });
      this.time.delayedCall(350 + i * 120, () => {
        if (eyes.active) eyes.setVisible(true);
      });
    }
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

  private write(): void {
    const { line, picture } = this.frames[this.index];
    this.hint.setText(texts().storyHint);
    if (line === null) this.subtitle.hide();
    else this.subtitle.show(texts().santa[line], picture === null);
    const { master, meatbag } = texts().oak;
    if (this.cries) this.speech.say(texts().cards.treason, CRIES.x, CRIES.y, 0xd83030);
    if (this.worries) this.speech.say(isMaster() ? master : meatbag, WORRY.x, WORRY.y, NEON);
  }

  private tell(): void {
    if (isBeingLeft(this)) return;
    this.write();
    this.stopLine();
    this.stopLine = (): void => undefined;
    const { line, beat } = this.frames[this.index];
    if (line === null) {
      this.left = beat === Beat.Hope ? GLOWS.after + GLOWS.ms + GLOWS.stays : beat === Beat.Chaos ? CHAOS.ms : beat === Beat.Super ? SUPER.ms : SILENT_MS;
      return;
    }
    const sound = spokenFile(this, line);
    this.stopLine = speak(this, sound);
    this.left = lineLength(this, sound) + REST_MS;
  }
}
