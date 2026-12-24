import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { texts } from '../text/language';
import { Colour, FONT, FontSize, GAME_WIDTH, textStyle } from '../view';

const BAR = { width: 240, height: 12, y: 268 };
const EDGE = 2;
const EDGE_COLOUR = 0x8d8fb8;
const EMPTY_COLOUR = 0x0b1026;
const FULL_COLOUR = 0xffd23f;
const ELFOS_Y = 150;
const TEXT_Y = 300;
/** The first row of the picture: Elfos flails with his arms and legs. */
const FLAIL_FRAMES = 8;
const FLAIL_RATE = 10;
const TURN_MS = 5000;
/** A track weighs as much as many pictures: by the number of files alone the bar would stand still near its end. */
const TRACK_WEIGHT = 25;

/** What is on screen while the files come in: Elfos falls, and a bar fills. It is drawn before any file is there. */
export class Loading {
  /** From 0 to 1. */
  part = 0;
  private readonly fill: Phaser.GameObjects.Rectangle;
  private label: Phaser.GameObjects.Text | null = null;
  /** How much of each file has come in, 0 to 1. */
  private readonly came = new Map<Phaser.Loader.File, number>();
  private whole = 0;

  /** The files are to be asked for after this, those of Elfos and the letters first. */
  constructor(scene: Phaser.Scene, private readonly heavy: readonly string[]) {
    const left = (GAME_WIDTH - BAR.width) / 2;
    scene.add.rectangle(left - EDGE, BAR.y - EDGE, BAR.width + EDGE * 2, BAR.height + EDGE * 2, EDGE_COLOUR).setOrigin(0);
    scene.add.rectangle(left, BAR.y, BAR.width, BAR.height, EMPTY_COLOUR).setOrigin(0);
    this.fill = scene.add.rectangle(left, BAR.y, 0, BAR.height, FULL_COLOUR).setOrigin(0);

    const { load } = scene;
    load.once(Phaser.Loader.Events.START, () => {
      this.whole = [...load.list].reduce((sum, file) => sum + this.weight(file), 0);
    });
    load.on(Phaser.Loader.Events.FILE_PROGRESS, (file: Phaser.Loader.File, part: number) => this.come(file, part));
    load.on(Phaser.Loader.Events.FILE_LOAD, (file: Phaser.Loader.File) => this.come(file, 1));
    load.once(`${Phaser.Loader.Events.FILE_KEY_COMPLETE}font-${FONT}`, () => {
      this.label = scene.add.text(GAME_WIDTH / 2, TEXT_Y, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(0.5);
      this.show();
    });
    load.once(`${Phaser.Loader.Events.FILE_KEY_COMPLETE}spritesheet-${Asset.ElfosFalling}`, () => {
      const elfos = scene.add.sprite(GAME_WIDTH / 2, ELFOS_Y, Asset.ElfosFalling);
      scene.tweens.addCounter({ from: 0, to: FLAIL_FRAMES, duration: (FLAIL_FRAMES / FLAIL_RATE) * 1000, repeat: -1, onUpdate: (tween) => elfos.setFrame(Math.floor(tween.getValue() ?? 0) % FLAIL_FRAMES) });
      scene.tweens.add({ targets: elfos, angle: 360, duration: TURN_MS, repeat: -1 });
    });
  }

  get words(): string | null {
    return this.label === null ? null : this.label.text;
  }

  private weight(file: Phaser.Loader.File): number {
    return this.heavy.includes(file.key) ? TRACK_WEIGHT : 1;
  }

  private come(file: Phaser.Loader.File, part: number): void {
    this.came.set(file, part);
    this.show();
  }

  private show(): void {
    if (this.whole === 0) return;
    const sum = [...this.came].reduce((all, [file, part]) => all + this.weight(file) * part, 0);
    // A file that brings others with it, as an atlas does, makes the whole larger: the bar never goes back for that
    this.part = Math.max(this.part, Math.min(1, sum / this.whole));
    this.fill.width = Math.round(BAR.width * this.part);
    if (this.label !== null) this.label.setText(`${texts().loading} ${Math.floor(this.part * 100)}%`);
  }
}
