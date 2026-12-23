import * as Phaser from 'phaser';
import { Asset, Walk } from '../assets';
import { readSave } from '../save';
import { playEffect } from '../sound/effects';
import { playMusic } from '../sound/music';
import { onLanguageChange, texts } from '../text/language';
import { Bubble } from '../ui/Bubble';
import { KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';
import { mugTexture } from './mugTexture';
import { fadeTo, isBeingLeft } from './open';
import { plumTexture, SURFACE, tableTexture } from './teaTextures';
import { SOLES, STILL } from './Walker';

const FADE_MS = 500;
/** As big as he is before and after the juice: DR-47 says by how much he has shrunk. */
const ELFOS = { big: 4, small: 1.2 };
/** Of the pictures of the tea party, so that they are as big as there when the camera has come up to the small Elfos. */
const FAR = 0.6;
/** How near the camera comes: to the juice, and to the small Elfos. */
const ZOOM = { juice: 3, tea: 1 / FAR };
const FLOOR_Y = 306;
const TABLE = { x: 330, y: 238, width: 700 };
/** Where feet and dishes stand on the table. */
const TOP_Y = TABLE.y + SURFACE.feet * FAR;
const LEGS = [18, 160, 300];
const STOPS_X = 210;
const EDGE_X = 366;
const DRINKS_X = 420;
/** On the table, and by his hand and his mouth, from the feet. */
const MUG = { x: 466, inHand: { x: 30, y: -30 }, atMouth: { x: 12, y: -52 }, empty: { x: 474, angle: 90 } };
const NEON = 0x37e6ff;
/** The mouth of DR-47 in the pocket of the small Elfos, from the feet. */
const POCKET = 34;
const READING = { least: 1800, letter: 65 };

export enum TableBeat {
  Sees = 'sees',
  Juice = 'juice',
  Climbs = 'climbs',
  Drinks = 'drinks',
  Shrinks = 'shrinks',
  Says = 'says',
  Goes = 'goes',
}

const ALONE = [TableBeat.Sees, TableBeat.Juice, TableBeat.Climbs, TableBeat.Drinks, TableBeat.Shrinks, TableBeat.Goes];
const TOGETHER = [TableBeat.Sees, TableBeat.Juice, TableBeat.Climbs, TableBeat.Drinks, TableBeat.Shrinks, TableBeat.Says, TableBeat.Goes];
const LASTS: Record<Exclude<TableBeat, TableBeat.Says>, number> = {
  [TableBeat.Sees]: 3300, [TableBeat.Juice]: 2300, [TableBeat.Climbs]: 1700, [TableBeat.Drinks]: 2900, [TableBeat.Shrinks]: 2900, [TableBeat.Goes]: 1500,
};

export interface TableSnapshot {
  beat: TableBeat;
  /** How big Elfos is drawn. */
  size: number;
}

/** A table of the usual size with plum juice on it; when Elfos has drunk, it is not of the usual size any more. */
export class TableScene extends Phaser.Scene {
  private beats = ALONE;
  private index = 0;
  private left = 0;
  private elfos!: Phaser.GameObjects.Sprite;
  private shadow!: Phaser.GameObjects.Ellipse;
  private mug!: Phaser.GameObjects.Image;
  private speech!: Bubble;
  private hint!: Phaser.GameObjects.Text;

  constructor() {
    super(SceneKey.Table);
  }

  snapshot(): TableSnapshot {
    return { beat: this.beats[this.index], size: this.elfos.scale };
  }

  create(): void {
    const save = readSave();
    this.beats = save !== null && save.dr47 ? TOGETHER : ALONE;
    this.cameras.main.fadeIn(FADE_MS);
    playMusic(this, Asset.IntroMusic);
    this.add.image(0, 0, Asset.Wood).setOrigin(0);
    this.layTable();
    this.shadow = this.add.ellipse(0, 0, 80, 12, 0x000000, 0.35);
    this.elfos = this.add.sprite(0, 0, Asset.Elfos, STILL[Walk.Right]).setOrigin(0.5, SOLES);
    this.mug = this.add.image(0, 0, mugTexture(this, true)).setOrigin(0.5, 1);
    this.speech = new Bubble(this, undefined, 2);
    this.hint = this.add.text(GAME_WIDTH - 8, 38, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(1, 0).setStroke(Colour.Night, 4).setDepth(1);
    this.show(0);
    onLanguageChange(this, () => this.write());
    onKey(this, [KeyName.Space, KeyName.Enter], () => this.next());
    this.input.on(Phaser.Input.Events.POINTER_UP, () => this.next());
    onKey(this, KeyName.Escape, () => this.leave());
  }

  override update(_time: number, delta: number): void {
    this.left -= delta;
    if (this.left <= 0) this.next();
  }

  private layTable(): void {
    for (const x of LEGS) this.add.rectangle(TABLE.x + x, TOP_Y + 20, 12, FLOOR_Y - TOP_Y - 24, 0x4a2a16).setOrigin(0.5, 0).setStrokeStyle(2, 0x1a0f0a);
    this.add.ellipse(TABLE.x + 170, FLOOR_Y - 2, 400, 14, 0x000000, 0.3);
    this.add.image(TABLE.x, TABLE.y, tableTexture(this, { from: 0, to: TABLE.width }, false)).setOrigin(0).setScale(FAR);
    for (const [picture, x] of [[Asset.TeaPot, 566], [Asset.TeaCup, 526], [Asset.TeaCake, 622]] as const) this.add.image(x, TOP_Y + 2, picture).setOrigin(0.5, 1).setScale(FAR);
    for (const [x, y] of [[492, 3], [502, 0]]) this.add.image(x, TOP_Y + y, plumTexture(this)).setOrigin(0.5, 1).setScale(1.5);
  }

  private next(): void {
    if (this.index + 1 < this.beats.length) this.show(this.index + 1);
    else this.leave();
  }

  private leave(): void {
    fadeTo(this, SceneKey.Tea, { ms: FADE_MS });
  }

  /** Every beat sets all that it needs, for the player may have cut the one before it short. */
  private show(index: number): void {
    if (isBeingLeft(this)) return;
    this.index = index;
    this.tweens.killAll();
    this.time.removeAllEvents();
    const beat = this.beats[index];
    this.left = beat === TableBeat.Says ? READING.least + texts().shrunk.length * READING.letter : LASTS[beat];
    const isSmall = index > this.beats.indexOf(TableBeat.Shrinks);
    const hasDrunk = index > this.beats.indexOf(TableBeat.Drinks);
    this.cameras.main.setZoom(1).setScroll(0, 0);
    this.speech.hide();
    this.elfos.stop();
    this.unpaint();
    this.elfos.setScale(isSmall ? ELFOS.small : ELFOS.big);
    this.shadow.setScale(this.elfos.scale / ELFOS.big);
    this.mug.setTexture(mugTexture(this, !hasDrunk)).setScale(ELFOS.big).setOrigin(0.5, 1).setAngle(0).setPosition(MUG.x, TOP_Y + 2);
    if (isSmall) this.dropMug();
    this.write();
    const begin: Record<TableBeat, () => void> = {
      [TableBeat.Sees]: () => this.see(),
      [TableBeat.Juice]: () => this.lookAtJuice(),
      [TableBeat.Climbs]: () => this.climb(),
      [TableBeat.Drinks]: () => this.drink(),
      [TableBeat.Shrinks]: () => this.shrink(),
      [TableBeat.Says]: () => this.say(),
      [TableBeat.Goes]: () => this.go(),
    };
    begin[beat]();
  }

  private stand(x: number, y: number, walk = Walk.Right): void {
    this.elfos.setPosition(x, y).setFrame(STILL[walk]);
    this.shadow.setPosition(x, y);
  }

  private walk(x: number, ms: number, then: () => void = () => {}): void {
    this.elfos.play(Walk.Right, true);
    this.tweens.add({
      targets: [this.elfos, this.shadow], x, duration: ms,
      onComplete: () => {
        this.elfos.stop();
        this.elfos.setFrame(STILL[Walk.Right]);
        then();
      },
    });
  }

  private see(): void {
    this.stand(-40, FLOOR_Y);
    this.walk(STOPS_X, 2200, () => {
      playEffect(this, Asset.Key);
      this.speech.say('!', STOPS_X, FLOOR_Y - 112);
    });
  }

  /** What he sees: the camera is at the mug. */
  private lookAtJuice(): void {
    this.stand(STOPS_X, FLOOR_Y);
    const camera = this.cameras.main;
    this.tweens.add({ targets: camera, zoom: ZOOM.juice, scrollX: MUG.x + 8 - GAME_WIDTH / 2, scrollY: TOP_Y - 18 - GAME_HEIGHT / 2, duration: 700, ease: 'Quad.easeInOut' });
    this.time.delayedCall(700, () => {
      playEffect(this, Asset.Good);
      for (const [i, [x, y]] of [[-20, -30], [18, -36], [-14, -6], [22, -14]].entries()) {
        const star = this.add.star(MUG.x + x, TOP_Y + y, 4, 1.5, 7, 0xfff3b0).setScale(0);
        this.tweens.add({ targets: star, scale: 1, angle: 90, delay: i * 180, duration: 260, yoyo: true, onComplete: () => star.destroy() });
      }
    });
  }

  private climb(): void {
    this.stand(STOPS_X, FLOOR_Y);
    this.walk(290, 500, () => {
      playEffect(this, Asset.Hop);
      this.elfos.setFrame('jump_right/0');
      this.tweens.add({ targets: [this.elfos, this.shadow], x: EDGE_X, duration: 460 });
      this.shadow.y = TOP_Y;
      this.tweens.chain({ targets: this.elfos, tweens: [
        { y: TOP_Y - 34, duration: 280, ease: 'Quad.easeOut' },
        { y: TOP_Y, duration: 180, ease: 'Quad.easeIn', onComplete: () => this.walk(DRINKS_X, 420) },
      ] });
    });
  }

  private drink(): void {
    this.stand(DRINKS_X, TOP_Y, Walk.Down);
    const { mug } = this;
    playEffect(this, Asset.Key);
    mug.setOrigin(0.5).setPosition(DRINKS_X + MUG.inHand.x, TOP_Y + MUG.inHand.y);
    this.tweens.add({ targets: mug, x: DRINKS_X + MUG.atMouth.x, y: TOP_Y + MUG.atMouth.y, angle: -50, delay: 450, duration: 350, ease: 'Quad.easeInOut' });
    for (const at of [900, 1250, 1600]) {
      this.time.delayedCall(at, () => {
        playEffect(this, Asset.Hop);
        this.tweens.add({ targets: [this.elfos], scaleY: ELFOS.big * 0.95, duration: 110, yoyo: true });
      });
    }
    this.time.delayedCall(1950, () => {
      mug.setTexture(mugTexture(this, false));
      this.tweens.add({ targets: mug, x: DRINKS_X + MUG.inHand.x, y: TOP_Y + MUG.inHand.y, angle: 0, duration: 250 });
    });
  }

  /** By leaps, as in the old games; the mug stays as big as it was. */
  private shrink(): void {
    this.stand(DRINKS_X, TOP_Y, Walk.Down);
    this.mug.setOrigin(0.5).setPosition(DRINKS_X + MUG.inHand.x, TOP_Y + MUG.inHand.y);
    const sizes = [3.2, 4, 2.6, 3.4, 2, 2.8, 1.5, 2.1, ELFOS.small];
    for (const [i, size] of sizes.entries()) {
      this.time.delayedCall(350 + i * 130, () => {
        this.elfos.setScale(size);
        if (i % 2 === 0) this.elfos.setTint(0xb476dc).setTintMode(Phaser.TintModes.FILL);
        else this.unpaint();
        this.shadow.setScale(size / ELFOS.big);
        playEffect(this, Asset.Key);
      });
    }
    this.tweens.add({ targets: this.mug, x: MUG.empty.x, y: TOP_Y - 11, angle: MUG.empty.angle, delay: 480, duration: 450, ease: 'Bounce.easeOut', onComplete: () => playEffect(this, Asset.Clank) });
    const done = 350 + sizes.length * 130;
    this.time.delayedCall(done, () => this.unpaint());
    for (const [i, walk] of [Walk.Left, Walk.Right, Walk.Down].entries()) this.time.delayedCall(done + 250 + i * 320, () => this.elfos.setFrame(STILL[walk]));
  }

  private unpaint(): void {
    this.elfos.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
  }

  private dropMug(): void {
    this.mug.setOrigin(0.5).setPosition(MUG.empty.x, TOP_Y - 11).setAngle(MUG.empty.angle);
  }

  private say(): void {
    this.stand(DRINKS_X, TOP_Y, Walk.Down);
    playEffect(this, Asset.Robot);
  }

  /** The camera comes up to him, until the table is as big as he will find it. */
  private go(): void {
    this.stand(DRINKS_X, TOP_Y);
    const camera = this.cameras.main;
    this.tweens.add({ targets: camera, zoom: ZOOM.tea, scrollX: DRINKS_X - GAME_WIDTH / 2, scrollY: TOP_Y - 64 - GAME_HEIGHT / 2, duration: LASTS[TableBeat.Goes], ease: 'Quad.easeInOut' });
  }

  private write(): void {
    const beat = this.beats[this.index];
    // The camera would make it bigger too
    this.hint.setText(texts().storyHint).setVisible(beat !== TableBeat.Juice && beat !== TableBeat.Goes);
    if (beat === TableBeat.Says) this.speech.say(texts().shrunk, DRINKS_X, TOP_Y - POCKET, NEON);
  }
}
