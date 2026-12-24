import * as Phaser from 'phaser';
import { Asset, Walk } from '../assets';
import { hasDr47 } from '../save';
import { playEffect } from '../sound/effects';
import { hush, say, Voice } from '../sound/voices';
import { playMusic } from '../sound/music';
import { onLanguageChange, texts } from '../text/language';
import type { Texts } from '../text/texts';
import { Bubble } from '../ui/Bubble';
import { KeyName, onKey } from '../ui/onKey';
import { TapOrHold } from '../ui/TapOrHold';
import { Subtitle } from '../ui/Subtitle';
import { Colour, CORNER_HINT, FontSize, GAME_HEIGHT, textStyle } from '../view';
import { SceneKey } from './keys';
import { fadeTo, isBeingLeft, pause } from './open';
import { foliageTexture, trunkTexture } from './teaTextures';
import { SOLES, STILL } from './Walker';

const FADE_MS = 500;
/** How long words stay: nobody says them aloud, so it goes by their length. */
const READING = { least: 1800, letter: 65 };
const SCALE = 2.6;
const FEET = 282;
const NEON = 0x37e6ff;
/** Elfos comes to here, and then the picture goes by. */
const ELFOS = { from: 150, to: 260 };
/** He strolls until he knows where to go. A step is as long as his legs are quick. */
const SPEED = { strolls: 34, walks: 95, legs: 55, gains: 90 };
const PICTURE = 960;
/** What is to be seen at first is the end of the beach. */
const STARTS = 320;
/** The ground of the wood is strewn over the sand so far before the wood begins. */
const SEAM = 80;
const WOOD_AT = PICTURE - SEAM;
/** A tree that stands nearer than Elfos hides where the trees of the one picture meet those of the other. */
const TREE = { at: WOOD_AT + SEAM / 2, scale: 2.4, leaves: 1.9 };
/** Nobody leaves before he has been in the wood for so long. */
const IN_WOOD_MS = 1500;
/** The mouth of DR-47 in the pocket, from the feet. */
const POCKET = 74;

type Words = keyof Texts['wood'];
/** DR-47 has been told off, and for once has nothing to say. */
const SPEECHLESS = 'speechless';
type Beat = Words | typeof SPEECHLESS;
const DOTS = { count: 5, everyMs: 260, stayMs: 1300 };
const WORDS: Record<Words, Voice> = { lost: Voice.WoodLost, dr47: Voice.DrWood, answer: Voice.WoodAnswer, onlyWay: Voice.WoodWay };
const REST_MS = 700;

const ALONE: readonly Beat[] = ['lost', 'onlyWay'];
/** DR-47 hears Santa, and Santa hears him. */
const TOGETHER: readonly Beat[] = ['lost', 'dr47', 'answer', SPEECHLESS];

export interface WoodSnapshot {
  /** How far the picture has gone by; at `wood` nothing of the beach is left. */
  scroll: number;
  wood: number;
  x: number;
}

/** From the beach into the wood: Santa goes on with his story, if he is let. */
export class WoodScene extends Phaser.Scene {
  private beats = ALONE;
  private index = 0;
  private left = 0;
  /** How long the words of now have been there, in ms. */
  private shownFor = 0;
  /** Beach, wood and tree, each with its place in the long picture. */
  private beach!: Phaser.GameObjects.Image;
  private strewn!: Phaser.GameObjects.Image;
  private wood!: Phaser.GameObjects.TileSprite;
  private tree!: Phaser.GameObjects.Container;
  private scroll = STARTS;
  private speed = SPEED.strolls;
  private elfos!: Phaser.GameObjects.Sprite;
  private shadow!: Phaser.GameObjects.Ellipse;
  private subtitle!: Subtitle;
  private speech!: Bubble;
  private hint!: Phaser.GameObjects.Text;
  private keys!: TapOrHold;

  constructor() {
    super(SceneKey.Wood);
  }

  snapshot(): WoodSnapshot {
    return { scroll: this.scroll, wood: PICTURE, x: this.elfos.x };
  }

  create(): void {
    this.beats = hasDr47() ? TOGETHER : ALONE;
    this.cameras.main.fadeIn(FADE_MS);
    playMusic(this, Asset.IntroMusic);
    this.scroll = STARTS;
    this.speed = SPEED.strolls;
    this.beach = this.add.image(0, 0, Asset.Beach).setOrigin(0);
    this.strewn = this.add.image(0, 0, this.strew()).setOrigin(0);
    this.wood = this.add.tileSprite(0, 0, PICTURE, GAME_HEIGHT, Asset.Wood).setOrigin(0);
    this.shadow = this.add.ellipse(ELFOS.from, FEET, 54, 10, 0x000000, 0.35);
    this.elfos = this.add.sprite(ELFOS.from, FEET, Asset.Elfos, STILL[Walk.Right]).setOrigin(0.5, SOLES).setScale(SCALE);
    this.tree = this.growTree();
    this.lay();
    this.subtitle = new Subtitle(this, 1);
    this.speech = new Bubble(this, undefined, 2);
    this.hint = this.add.text(CORNER_HINT.x, CORNER_HINT.y, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(1, 0).setStroke(Colour.Night, 4).setDepth(1);
    this.show(0);
    onLanguageChange(this, () => this.write());
    this.keys = new TapOrHold(this, { tap: () => this.next(), hold: () => this.leave() });
    onKey(this, KeyName.Escape, () => pause(this));
  }

  override update(_time: number, delta: number): void {
    this.keys.update(delta);
    const seconds = delta / 1000;
    const wanted = this.index === 0 || this.isTalking() ? SPEED.strolls : SPEED.walks;
    // He does not hurry all at once
    this.speed = Math.min(wanted, this.speed + SPEED.gains * seconds);
    this.elfos.anims.timeScale = Math.max(1, this.speed / SPEED.legs);
    const step = this.speed * seconds;
    const own = Math.min(step, ELFOS.to - this.elfos.x);
    this.elfos.x += own;
    this.shadow.x = this.elfos.x;
    this.scroll += step - own;
    this.lay();
    this.shownFor += delta;
    if (this.isTalking() || this.beats[this.index] === SPEECHLESS) this.speak();
    this.left -= delta;
    if (this.left <= 0) this.next();
  }

  private isTalking(): boolean {
    return this.beats[this.index] === 'dr47';
  }

  /** Puts everything where it is now. */
  private lay(): void {
    const { scroll } = this;
    this.beach.setX(-Math.round(scroll));
    this.strewn.setX(WOOD_AT - Math.round(scroll));
    const at = PICTURE - Math.round(scroll);
    // Once it fills the picture it goes round for ever
    this.wood.setX(Math.max(0, at));
    this.wood.tilePositionX = SEAM + Math.max(0, -at);
    this.tree.setX(TREE.at - Math.round(scroll));
  }

  /** The left end of the wood, of which more and more is there. */
  private strew(): string {
    const key = 'wood-strewn';
    if (this.textures.exists(key)) return key;
    const canvas = this.textures.createCanvas(key, SEAM, GAME_HEIGHT);
    if (canvas === null) throw new Error(`cannot create the texture ${key}`);
    canvas.drawFrame(Asset.Wood, undefined, 0, 0);
    for (let x = 0; x < SEAM; x += 4) {
      for (let y = 0; y < GAME_HEIGHT; y += 4) {
        const luck = ((Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1 + 1) % 1;
        if (luck > (x / SEAM) * 1.15) canvas.context.clearRect(x, y, 4, 4);
      }
    }
    canvas.refresh();
    return key;
  }

  private growTree(): Phaser.GameObjects.Container {
    const trunk = this.add.image(0, -20, trunkTexture(this)).setOrigin(0.5, 0).setScale(TREE.scale, 1.1);
    const leaves = [[-120, 10], [130, 0], [0, 26]].map(([x, y], i) => this.add.image(x, y, foliageTexture(this, i)).setScale(TREE.leaves));
    const bushes = [[-90, 352], [100, 358]].map(([x, y], i) => this.add.image(x, y, foliageTexture(this, i + 1)));
    return this.add.container(0, 0, [trunk, ...leaves, ...bushes]);
  }

  private next(): void {
    if (this.index + 1 < this.beats.length) this.show(this.index + 1);
    else this.leave();
  }

  private leave(): void {
    hush(this);
    fadeTo(this, SceneKey.Table, { ms: FADE_MS });
  }

  private show(index: number): void {
    if (isBeingLeft(this)) return;
    this.index = index;
    const words = this.beats[index];
    if (this.isTalking()) playEffect(this, Asset.Robot);
    this.elfos.play(Walk.Right, true);
    this.shownFor = 0;
    if (words === SPEECHLESS) hush(this);
    const reads = words === SPEECHLESS
      ? DOTS.count * DOTS.everyMs + DOTS.stayMs
      : Math.max(READING.least + texts().wood[words].length * READING.letter, say(this, WORDS[words]) + REST_MS);
    const arrives = ((PICTURE - this.scroll + ELFOS.to - this.elfos.x) / SPEED.walks) * 1000 + IN_WOOD_MS;
    this.left = index + 1 === this.beats.length ? Math.max(reads, arrives) : reads;
    this.write();
  }

  /** The words of DR-47 go along with the pocket. */
  private speak(): void {
    // The dots come one after the other
    const dots = '.'.repeat(Math.min(DOTS.count, 1 + Math.floor(this.shownFor / DOTS.everyMs)));
    this.speech.say(this.isTalking() ? texts().wood.dr47 : dots, this.elfos.x, FEET - POCKET, NEON);
  }

  private write(): void {
    const words = this.beats[this.index];
    this.hint.setText(texts().storyHint);
    if (words === 'dr47' || words === SPEECHLESS) {
      this.subtitle.hide();
      this.speak();
    } else {
      this.speech.hide();
      this.subtitle.show(texts().wood[words]);
    }
  }
}
