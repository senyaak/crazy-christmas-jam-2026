import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { RACERS } from '../race/Race';
import { playAmbience } from '../sound/effects';
import { playMusic } from '../sound/music';
import { Stage } from '../stages';
import { onLanguageChange, texts } from '../text/language';
import { Bubble, Tail } from '../ui/Bubble';
import { KeyName, onKey } from '../ui/onKey';
import { showStage } from '../ui/StageTitle';
import { Colour, CORNER_HINT, FontSize, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';
import { open, pause } from './open';
import type { RaceStart } from './RaceScene';

const CASHIER_HAT = { x: 318, y: 118 };
/** The thought of Elfos, at whose place the player stands. */
const THOUGHT = { x: 100, y: 250, width: 440, height: 100 };
const CELL = THOUGHT.width / RACERS;

/** The cashier asks for a number, and the player chooses what Elfos says. */
export class BoothScene extends Phaser.Scene {
  private chosen = 0;
  private reindeer: Phaser.GameObjects.Image[] = [];
  private numbers: Phaser.GameObjects.Text[] = [];
  private bet!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private cashier!: Bubble;

  constructor() {
    super(SceneKey.Booth);
  }

  get number(): number {
    return this.chosen + 1;
  }

  create(): void {
    this.chosen = 0;
    playMusic(this, Asset.LobbyMusic);
    playAmbience(this, Asset.Chatter);
    this.cameras.main.fadeIn(400);
    this.add.image(0, 0, Asset.Booth).setOrigin(0);
    this.cashier = new Bubble(this, Tail.Down);

    const { x, y, width, height } = THOUGHT;
    this.add.rectangle(x, y, width, height, 0xffffff).setOrigin(0).setStrokeStyle(2, 0x0b1026);
    this.bet = this.add.text(GAME_WIDTH / 2, y + 8, '', textStyle(FontSize.Small, Colour.Night)).setOrigin(0.5, 0);
    this.hint = this.add
      .text(CORNER_HINT.x, CORNER_HINT.y, '', textStyle(FontSize.Small, Colour.Text))
      .setOrigin(1, 0)
      .setStroke(Colour.Night, 4);

    this.reindeer = [];
    this.numbers = [];
    for (let i = 0; i < RACERS; i++) {
      const middle = x + CELL * (i + 0.5);
      this.reindeer.push(this.add.image(middle, y + 56, Asset.Reindeer, i * 2));
      this.numbers.push(this.add.text(middle, y + height - 14, String(i + 1), textStyle(FontSize.Small, Colour.Night)).setOrigin(0.5, 0));
      this.add
        .zone(x + CELL * i, y, CELL, height)
        .setOrigin(0)
        .setInteractive({ useHandCursor: true })
        .on(Phaser.Input.Events.POINTER_OVER, () => this.choose(i))
        .on(Phaser.Input.Events.POINTER_UP, () => {
          this.choose(i);
          this.toRace();
        });
    }

    this.speak();
    onLanguageChange(this, () => this.speak());
    onKey(this, [KeyName.A, KeyName.Left], () => this.choose(this.chosen - 1));
    onKey(this, [KeyName.D, KeyName.Right], () => this.choose(this.chosen + 1));
    onKey(this, [KeyName.Space, KeyName.Enter], () => this.toRace());
    onKey(this, KeyName.Escape, () => pause(this));
    showStage(this, Stage.Races);
  }

  private choose(index: number): void {
    this.chosen = Phaser.Math.Wrap(index, 0, RACERS);
    this.speak();
  }

  private speak(): void {
    const { question, bet, hint } = texts().booth;
    this.cashier.say(question, CASHIER_HAT.x, CASHIER_HAT.y);
    this.hint.setText(hint);
    this.bet.setText(bet(this.number));
    this.reindeer.forEach((image, i) => {
      image.setAlpha(i === this.chosen ? 1 : 0.35);
      this.tweens.killTweensOf(image);
      image.setY(THOUGHT.y + 56);
      if (i === this.chosen) this.tweens.add({ targets: image, y: '-=4', duration: 160, yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [4] });
    });
    this.numbers.forEach((text, i) => text.setAlpha(i === this.chosen ? 1 : 0.35));
  }

  private toRace(): void {
    const start: RaceStart = { own: this.chosen };
    open(this, SceneKey.Race, start);
  }
}
