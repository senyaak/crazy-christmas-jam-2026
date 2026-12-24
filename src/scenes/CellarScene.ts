import * as Phaser from 'phaser';
import { Asset, Walk } from '../assets';
import { Bowl, Outcome, type Pea, PEAS_TO_SORT, Sorting, WAITING } from '../cellar/Sorting';
import { Checkpoint, Collectable, hasFound, keep, reach } from '../save';
import { lineLength, playEffect, speak } from '../sound/effects';
import { fadeOutMusic, playMusic } from '../sound/music';
import { spokenFile } from '../sound/voices';
import { Line } from '../story/stories';
import { Stage } from '../stages';
import { onLanguageChange, texts } from '../text/language';
import { CollectableIcon } from '../ui/CollectableIcon';
import { Note, NotePlace } from '../ui/Note';
import { holdKeys, KeyName, onKey } from '../ui/onKey';
import { Panel } from '../ui/Panel';
import { Subtitle } from '../ui/Subtitle';
import { showStage } from '../ui/StageTitle';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { restore } from '../session';
import { SceneKey } from './keys';
import { fadeTo, pause } from './open';
import { glowTexture, peaTexture } from './peaTextures';

/** The barrel in the picture: it is drawn once more in front of all that goes behind it. */
/** How many peas are done, beside the icon of the collectable. */
const COUNT = { x: 590, y: 17 };
const BARREL = { x: 488, y: 140, width: 114, height: 164 };
const BEHIND_BARREL = BARREL.x + BARREL.width / 2;

const TABLE_TOP = 262;
const TRAY = { y: 280, gap: 34 };
const HAND = { x: GAME_WIDTH / 2, y: 316 };
const BOWL = { y: 322, width: 120, height: 34 };
const BOWL_X: Record<Bowl, number> = { [Bowl.Good]: 130, [Bowl.Bad]: GAME_WIDTH - 130 };
const BOWL_COLOUR: Record<Bowl, number> = { [Bowl.Good]: 0x3f9a34, [Bowl.Bad]: 0x7a3a3a };
const PATIENCE = { y: 346, width: 100 };

/** A click so near to a golden pea keeps it. */
const PEA_REACH = 34;

const ELFOS = { x: 330, y: 292, scale: 3 };
const WALK_SPEED = 75;
const ROLL_MS = 2600;
const FALL_MS = 1100;

export enum CellarPhase {
  HowTo = 'howTo',
  Sorting = 'sorting',
  /** A pea rolls away behind the barrel. */
  Rolling = 'rolling',
  /** The player leads Elfos after it. */
  Chase = 'chase',
  Falling = 'falling',
}

export interface CellarSnapshot {
  phase: CellarPhase;
  sorted: number;
  /** The bowl of the pea that is to be sorted. */
  pea: Bowl;
  isGolden: boolean;
  elfosX: number;
}

/** The cellar of the tavern: Elfos sorts peas for his debts, until one rolls away. */
export class CellarScene extends Phaser.Scene {
  private phase = CellarPhase.HowTo;
  private sorting!: Sorting;
  private elfos!: Phaser.GameObjects.Sprite;
  private glow!: Phaser.GameObjects.Image;
  private table!: Phaser.GameObjects.Container;
  private hand!: Phaser.GameObjects.Image;
  private waiting: Phaser.GameObjects.Image[] = [];
  private bowlLabels!: Record<Bowl, Phaser.GameObjects.Text>;
  private patience!: Phaser.GameObjects.Rectangle;
  private count!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private panel!: Panel;
  private icon!: CollectableIcon;
  private found!: Note;
  private subtitle!: Subtitle;
  private told: Line | null = null;
  private tellingFor = 0;
  private stopLine: () => void = () => undefined;
  private goesRight: () => boolean = () => false;
  private goesLeft: () => boolean = () => false;

  constructor() {
    super(SceneKey.Cellar);
  }

  snapshot(): CellarSnapshot {
    return { phase: this.phase, sorted: this.sorting.sorted, pea: this.sorting.peas[0].bowl, isGolden: this.sorting.peas[0].isGolden, elfosX: this.elfos.x };
  }

  /** For the session. */
  keepState(): object | null {
    return this.phase === CellarPhase.Sorting ? { sorting: this.sorting } : null;
  }

  create(): void {
    reach(Checkpoint.Cellar);
    this.phase = CellarPhase.HowTo;
    this.sorting = new Sorting(Phaser.Math.RND, !hasFound(Collectable.Pea));
    const goesOn = restore(this, { sorting: this.sorting });
    if (goesOn) this.phase = CellarPhase.Sorting;
    this.cameras.main.fadeIn(500);
    playMusic(this, Asset.CellarMusic);

    this.add.image(0, 0, Asset.Cellar).setOrigin(0);
    this.glow = this.add.image(BEHIND_BARREL - 40, 262, glowTexture(this)).setDepth(1).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
    this.elfos = this.add.sprite(ELFOS.x, ELFOS.y, Asset.Elfos, 'down/1').setOrigin(0.5, 1).setScale(ELFOS.scale).setDepth(2);
    this.add.image(0, 0, Asset.Cellar).setOrigin(0).setCrop(BARREL.x, BARREL.y, BARREL.width, BARREL.height).setDepth(3);
    this.addTable();
    this.count = this.add.text(COUNT.x, COUNT.y, '', textStyle(FontSize.Normal, Colour.Selected)).setOrigin(1, 0).setStroke(Colour.Night, 6).setDepth(5);
    this.hint = this.add.text(GAME_WIDTH / 2, 14, '', textStyle(FontSize.Normal, Colour.Selected)).setOrigin(0.5, 0).setStroke(Colour.Night, 6).setDepth(5);
    this.panel = new Panel(this, 10);
    this.subtitle = new Subtitle(this, 9);
    this.icon = new CollectableIcon(this, Collectable.Pea);
    this.found = new Note(this, NotePlace.Top, () => texts().collectableFound);
    this.showTexts();
    this.showPeas();
    if (!goesOn) this.tell(Line.Cellar);

    onLanguageChange(this, () => {
      this.showTexts();
      if (this.told !== null) this.subtitle.show(texts().santa[this.told]);
    });
    onKey(this, [KeyName.A, KeyName.Left], () => this.sort(Bowl.Good));
    onKey(this, [KeyName.D, KeyName.Right], () => this.sort(Bowl.Bad));
    onKey(this, [KeyName.S, KeyName.Down], () => this.pocket());
    onKey(this, [KeyName.Space, KeyName.Enter], () => this.begin());
    onKey(this, KeyName.Escape, () => pause(this));
    if (!goesOn) showStage(this, Stage.Cellar);
    this.goesRight = holdKeys(this, [KeyName.D, KeyName.Right]);
    this.goesLeft = holdKeys(this, [KeyName.A, KeyName.Left]);
    this.input.on(Phaser.Input.Events.POINTER_UP, (pointer: Phaser.Input.Pointer) => {
      if (this.phase === CellarPhase.HowTo) this.begin();
      else if (Phaser.Math.Distance.Between(pointer.x, pointer.y, HAND.x, HAND.y) < PEA_REACH && this.pocket()) return;
      else this.sort(pointer.x < GAME_WIDTH / 2 ? Bowl.Good : Bowl.Bad);
    });
  }

  override update(_time: number, delta: number): void {
    if (this.told !== null) {
      this.tellingFor -= delta;
      if (this.tellingFor <= 0 && this.phase !== CellarPhase.HowTo) this.hush();
    }
    if (this.phase === CellarPhase.Sorting) {
      this.settle(this.sorting.peas[0], this.sorting.step(delta), null);
      this.patience.width = Math.round(PATIENCE.width * Math.max(0, this.sorting.left / this.sorting.patience));
    } else if (this.phase === CellarPhase.Chase) this.walk(delta);
  }

  private addTable(): void {
    this.table = this.add.container(0, 0).setDepth(4);
    this.table.add(this.add.rectangle(0, TABLE_TOP, GAME_WIDTH, GAME_HEIGHT - TABLE_TOP, 0x4a2c20).setOrigin(0));
    this.table.add(this.add.rectangle(0, TABLE_TOP, GAME_WIDTH, 4, 0x8a5a3a).setOrigin(0));
    this.table.add(this.add.rectangle(0, TRAY.y + 14, HAND.x - 20, 3, 0x2a1812).setOrigin(0));
    const label = (bowl: Bowl): Phaser.GameObjects.Text => {
      const x = BOWL_X[bowl];
      this.table.add(this.add.ellipse(x, BOWL.y, BOWL.width, BOWL.height, BOWL_COLOUR[bowl]).setStrokeStyle(3, 0x1a0f0a));
      this.table.add(this.add.ellipse(x, BOWL.y - 4, BOWL.width - 20, BOWL.height - 16, 0x1a0f0a));
      const text = this.add.text(x, BOWL.y + 24, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(0.5);
      this.table.add(text);
      return text;
    };
    this.bowlLabels = { [Bowl.Good]: label(Bowl.Good), [Bowl.Bad]: label(Bowl.Bad) };
    this.waiting = Array.from({ length: WAITING }, (_, i) => this.add.image(HAND.x - TRAY.gap * (i + 1), TRAY.y, peaTexture(this, this.sorting.peas[i + 1])));
    this.hand = this.add.image(HAND.x, HAND.y, peaTexture(this, this.sorting.peas[0])).setScale(2);
    this.patience = this.add.rectangle(HAND.x - PATIENCE.width / 2, PATIENCE.y, 0, 4, 0xffd23f).setOrigin(0);
    this.table.add([...this.waiting, this.hand, this.patience]);
  }

  private showTexts(): void {
    const { howTo, start, good, bad, chase } = texts().cellar;
    this.bowlLabels[Bowl.Good].setText(good);
    this.bowlLabels[Bowl.Bad].setText(bad);
    this.hint.setText(this.phase === CellarPhase.Chase ? chase : '');
    if (this.phase === CellarPhase.HowTo) this.panel.show('', howTo, start);
    else this.panel.hide();
  }

  private showPeas(): void {
    const [first, ...others] = this.sorting.peas;
    this.hand.setTexture(peaTexture(this, first));
    this.waiting.forEach((image, i) => image.setTexture(peaTexture(this, others[i])));
    this.count.setText(this.phase === CellarPhase.Sorting ? `${this.sorting.sorted}/${PEAS_TO_SORT}` : '');
  }

  private begin(): void {
    if (this.phase !== CellarPhase.HowTo) return;
    this.phase = CellarPhase.Sorting;
    this.hush();
    this.showTexts();
    this.showPeas();
  }

  private sort(bowl: Bowl): void {
    if (this.phase !== CellarPhase.Sorting) return;
    this.settle(this.sorting.peas[0], this.sorting.sort(bowl), bowl);
  }

  /** The golden pea goes into his pocket. Tells whether it was one. */
  private pocket(): boolean {
    if (this.phase !== CellarPhase.Sorting) return false;
    const [pea] = this.sorting.peas;
    if (!this.sorting.pocket()) return false;
    keep(Collectable.Pea);
    playEffect(this, Asset.Won);
    const flying = this.add.image(HAND.x, HAND.y, peaTexture(this, pea)).setScale(2).setDepth(5);
    this.tweens.add({ targets: flying, y: GAME_HEIGHT + 30, duration: 380, ease: 'Back.easeIn', onComplete: () => flying.destroy() });
    this.found.show();
    this.icon.fill();
    this.showPeas();
    return true;
  }

  /** Shows what became of a pea; without a bowl it has waited too long. */
  private settle(pea: Pea, outcome: Outcome | null, bowl: Bowl | null): void {
    if (outcome === null) return;
    const right = outcome === Outcome.Right;
    playEffect(this, right ? Asset.Good : Asset.Bad);
    const flying = this.add.image(HAND.x, HAND.y, peaTexture(this, pea)).setScale(2).setDepth(5);
    this.tweens.add({
      targets: flying,
      x: bowl === null ? HAND.x : BOWL_X[bowl],
      y: { value: bowl === null ? GAME_HEIGHT + 30 : BOWL.y - 4, ease: bowl === null ? 'Quad.easeIn' : 'Back.easeIn' },
      scale: 1,
      duration: 220,
      onComplete: () => flying.destroy(),
    });
    if (!right) this.cameras.main.shake(120, 0.006);
    if (this.sorting.done) this.roll();
    else this.showPeas();
  }

  /** The last pea falls from the table and rolls behind the barrel, where a light comes on. */
  private roll(): void {
    this.phase = CellarPhase.Rolling;
    this.showPeas();
    fadeOutMusic(this, 1200);
    this.tell(Line.Pea);
    this.hand.setVisible(false);
    this.tweens.add({ targets: this.table, y: GAME_HEIGHT - TABLE_TOP, duration: 600, ease: 'Quad.easeIn' });
    const pea = this.add.image(ELFOS.x + 30, 240, peaTexture(this, { bowl: Bowl.Good, look: 0, isGolden: false })).setDepth(2);
    this.tweens.add({ targets: pea, y: ELFOS.y - 10, duration: 700, ease: 'Bounce.easeOut' });
    this.tweens.add({
      targets: pea,
      x: BEHIND_BARREL,
      angle: 1080,
      delay: 500,
      duration: ROLL_MS,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        pea.destroy();
        this.lureElfos();
      },
    });
  }

  private lureElfos(): void {
    this.phase = CellarPhase.Chase;
    this.showTexts();
    this.tweens.add({ targets: this.glow, alpha: { from: 0, to: 1 }, duration: 900 });
    this.tweens.add({ targets: this.glow, scale: { from: 0.9, to: 1.15 }, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  private walk(delta: number): void {
    const pointer = this.input.activePointer;
    const right = this.goesRight() || (pointer.isDown && pointer.x > this.elfos.x + 8);
    const left = this.goesLeft() || (pointer.isDown && pointer.x < this.elfos.x - 8);
    if (right === left) {
      this.elfos.stop();
      return;
    }
    this.elfos.play(right ? Walk.Right : Walk.Left, true);
    this.elfos.x = Math.max(ELFOS.x - 60, this.elfos.x + (right ? 1 : -1) * WALK_SPEED * (delta / 1000));
    if (this.elfos.x >= BEHIND_BARREL) this.fall();
  }

  /** Behind the barrel there is a pit. */
  private fall(): void {
    this.phase = CellarPhase.Falling;
    this.hint.setText('');
    this.hush();
    playEffect(this, Asset.Fall);
    this.elfos.stop();
    this.tweens.add({ targets: this.elfos, y: '+=60', alpha: 0, duration: 400, ease: 'Quad.easeIn' });
    this.tweens.killTweensOf(this.glow);
    this.tweens.add({ targets: this.glow, scale: 5, alpha: 1, duration: FALL_MS, ease: 'Quad.easeIn' });
    fadeTo(this, SceneKey.Fall, { ms: FALL_MS, colour: [255, 255, 255] });
  }

  private tell(line: Line): void {
    this.stopLine();
    this.told = line;
    this.subtitle.show(texts().santa[line]);
    const sound = spokenFile(this, line);
    this.stopLine = speak(this, sound);
    this.tellingFor = lineLength(this, sound) + 900;
  }

  private hush(): void {
    this.stopLine();
    this.told = null;
    this.subtitle.hide();
  }
}
