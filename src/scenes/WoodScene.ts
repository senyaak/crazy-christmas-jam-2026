import * as Phaser from 'phaser';
import { Asset, Walk } from '../assets';
import { readSave } from '../save';
import { playEffect } from '../sound/effects';
import { playMusic } from '../sound/music';
import { onLanguageChange, texts } from '../text/language';
import type { Texts } from '../text/texts';
import { Bubble } from '../ui/Bubble';
import { KeyName, onKey } from '../ui/onKey';
import { Subtitle } from '../ui/Subtitle';
import { Colour, FontSize, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';
import { fadeTo, isBeingLeft } from './open';
import { SOLES, STILL } from './Walker';

const FADE_MS = 500;
/** How long words stay: nobody says them aloud, so it goes by their length. */
const READING = { least: 1800, letter: 65 };
const SCALE = 2.6;
const FEET = 282;
const NEON = 0x37e6ff;
/** Elfos goes slowly over the end of the beach, and keeps to the middle of the wood, which goes by. */
const BEACH = { left: -320, from: 150, speed: 34 };
const WOOD = { x: 260, speed: 48 };
/** The mouth of DR-47 in the pocket, from the feet. */
const POCKET = 74;

enum Place {
  Beach = 'beach',
  Wood = 'wood',
}

type Words = keyof Texts['wood'];

interface Beat {
  place: Place;
  words: Words;
}

const ALONE: readonly Beat[] = [{ place: Place.Beach, words: 'lost' }, { place: Place.Wood, words: 'onlyWay' }];
/** DR-47 hears Santa, and Santa hears him. */
const TOGETHER: readonly Beat[] = [{ place: Place.Beach, words: 'lost' }, { place: Place.Beach, words: 'dr47' }, { place: Place.Wood, words: 'answer' }];

/** From the beach into the wood: Santa goes on with his story, if he is let. */
export class WoodScene extends Phaser.Scene {
  private beats = ALONE;
  private index = 0;
  private left = 0;
  private picture!: Phaser.GameObjects.TileSprite;
  private elfos!: Phaser.GameObjects.Sprite;
  private shadow!: Phaser.GameObjects.Ellipse;
  private subtitle!: Subtitle;
  private speech!: Bubble;
  private hint!: Phaser.GameObjects.Text;

  constructor() {
    super(SceneKey.Wood);
  }

  create(): void {
    const save = readSave();
    this.beats = save !== null && save.dr47 ? TOGETHER : ALONE;
    this.cameras.main.fadeIn(FADE_MS);
    playMusic(this, Asset.IntroMusic);
    this.picture = this.add.tileSprite(0, 0, 960, 360, Asset.Beach).setOrigin(0);
    this.shadow = this.add.ellipse(0, FEET, 54, 10, 0x000000, 0.35);
    this.elfos = this.add.sprite(0, FEET, Asset.Elfos, STILL[Walk.Right]).setOrigin(0.5, SOLES).setScale(SCALE);
    this.subtitle = new Subtitle(this, 1);
    this.speech = new Bubble(this, undefined, 2);
    this.hint = this.add.text(GAME_WIDTH - 8, 38, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(1, 0).setStroke(Colour.Night, 4).setDepth(1);
    this.show(0);
    onLanguageChange(this, () => this.write());
    onKey(this, [KeyName.Space, KeyName.Enter], () => this.next());
    this.input.on(Phaser.Input.Events.POINTER_UP, () => this.next());
    onKey(this, KeyName.Escape, () => this.leave());
  }

  override update(_time: number, delta: number): void {
    const { place, words } = this.beats[this.index];
    if (place === Place.Wood) this.picture.tilePositionX += (WOOD.speed * delta) / 1000;
    else if (words !== 'dr47') this.elfos.x += (BEACH.speed * delta) / 1000;
    this.shadow.x = this.elfos.x;
    this.left -= delta;
    if (this.left <= 0) this.next();
  }

  private next(): void {
    if (this.index + 1 < this.beats.length) this.show(this.index + 1);
    else this.leave();
  }

  private leave(): void {
    fadeTo(this, SceneKey.Table, { ms: FADE_MS });
  }

  private show(index: number): void {
    if (isBeingLeft(this)) return;
    const { place, words } = this.beats[index];
    if (index === 0 || this.beats[index - 1].place !== place) this.go(place);
    this.index = index;
    if (words === 'dr47') {
      playEffect(this, Asset.Robot);
      this.elfos.stop();
      this.elfos.setFrame(STILL[Walk.Down]);
    } else this.elfos.play(Walk.Right, true);
    this.left = READING.least + texts().wood[words].length * READING.letter;
    this.write();
  }

  private go(place: Place): void {
    const wood = place === Place.Wood;
    this.picture.setTexture(wood ? Asset.Wood : Asset.Beach).setX(wood ? 0 : BEACH.left);
    this.elfos.x = wood ? WOOD.x : BEACH.from;
    if (wood) this.cameras.main.fadeIn(FADE_MS);
  }

  private write(): void {
    const { words } = this.beats[this.index];
    const said = texts().wood[words];
    this.hint.setText(texts().storyHint);
    if (words === 'dr47') {
      this.subtitle.hide();
      this.speech.say(said, this.elfos.x, FEET - POCKET, NEON);
    } else {
      this.speech.hide();
      this.subtitle.show(said);
    }
  }
}
