import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { ANSWER_MS, Race, RACE_LENGTH, RaceEventKind, RACERS, Side } from '../race/Race';
import { playAmbience, playEffect } from '../sound/effects';
import { COMPLAINTS, sayAfter, Voice } from '../sound/voices';
import { playMusic } from '../sound/music';
import { StoryKey } from '../story/stories';
import { onLanguageChange, texts } from '../text/language';
import { Bubble, Tail } from '../ui/Bubble';
import { KeyName, onKey } from '../ui/onKey';
import { CollectableIcon } from '../ui/CollectableIcon';
import { Note, NotePlace } from '../ui/Note';
import { Collectable, hasFound, keep } from '../save';
import { Panel } from '../ui/Panel';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { restore } from '../session';
import { SceneKey } from './keys';
import { open, pause } from './open';
import type { StoryStart } from './StoryScene';
import { drawTrack, LANE_HEIGHT, TRACK_TOP, TRACK_WIDTH } from './track';

export interface RaceStart {
  /** The reindeer the player has bet on, from 0. */
  own: number;
}

export enum RacePhase {
  HowTo = 'howTo',
  Running = 'running',
  Over = 'over',
}

/** Where the first reindeer is on screen; the others are where they are behind it. */
const LEADER_X = 470;
/** A reindeer far behind stays in the picture. */
const LAST_X = 40;
const STAND_SPEED = 0.4;
const GALLOP_MS = 130;

const RAIL_TOP = TRACK_TOP + LANE_HEIGHT * RACERS;
const ELFOS = { x: 52, y: GAME_HEIGHT + 8 };
const ANSWER = { y: RAIL_TOP + 22, width: 254, height: 26 };
const ANSWER_X: Record<Side, number> = { [Side.Left]: 114, [Side.Right]: 376 };
const ANSWER_KEY: Record<Side, string> = { [Side.Left]: 'A', [Side.Right]: 'D' };
const BAR = { x: 170, y: RAIL_TOP + 16, width: 370, height: 18, gap: 28 };
const MAP = { x: 188, y: 14, width: 260 };
const RACER_COLOURS = [0xde3034, 0x3470e2, 0x2ca64a, 0xf0b820];
const SHOUT_MS = 1100;
/** Presses until Elfos shouts the next thing. */
const PRESSES_PER_SHOUT = 4;
const BANNER_MS = 1600;
/** The player still mashes the key at the finish: until this has passed it does nothing. */
const RESULT_LOCK_MS = 2000;

export interface RaceSnapshot {
  phase: RacePhase;
  own: number;
  progress: number[];
  /** What the shouts add to the pace of each. */
  spirit: number[];
  onHomeStretch: boolean;
  /** How long somebody is still heard, in ms. */
  talking: number;
  question: { racer: number; helps: 'left' | 'right'; left: number } | null;
  cheer: number;
  fans: number;
  winner: number | null;
}

/** The race: Elfos on the stand shouts at the reindeer. The rules are in Race. */
export class RaceScene extends Phaser.Scene {
  private race!: Race;
  private phase = RacePhase.HowTo;
  private runFor = 0;
  private shoutFor = 0;
  private presses = 0;
  /** How long the result is still shown without reacting. */
  private lockedFor = 0;
  private stand!: Phaser.GameObjects.TileSprite;
  private track!: Phaser.GameObjects.TileSprite;
  private finish!: Phaser.GameObjects.Image;
  private reindeer: Phaser.GameObjects.Image[] = [];
  private numbers: Phaser.GameObjects.Text[] = [];
  private marker!: Phaser.GameObjects.Text;
  private dots: Phaser.GameObjects.Rectangle[] = [];
  private elfos!: Phaser.GameObjects.Image;
  private complaint!: Bubble;
  private shouted!: Bubble;
  /** The complaint that is said already. */
  private heard: Race['question'] = null;
  private answers!: Record<Side, Phaser.GameObjects.Text>;
  private patience!: Phaser.GameObjects.Rectangle;
  private bars!: Record<'you' | 'fans', { label: Phaser.GameObjects.Text; fill: Phaser.GameObjects.Rectangle }>;
  private cheerHint!: Phaser.GameObjects.Text;
  private panel!: Panel;
  private icon!: CollectableIcon;
  private found!: Note;
  /** What is shown while the reindeer ask, and what on the home stretch. */
  private answerParts: (Phaser.GameObjects.Rectangle | Phaser.GameObjects.Text)[] = [];
  private cheerParts: (Phaser.GameObjects.Rectangle | Phaser.GameObjects.Text)[] = [];

  constructor() {
    super(SceneKey.Race);
  }

  /** For the session. */
  keepState(): object | null {
    const { race, presses } = this;
    return this.phase === RacePhase.Running ? { race, presses } : null;
  }

  create({ own }: RaceStart): void {
    this.race = new Race(own, Phaser.Math.RND);
    this.heard = null;
    this.phase = RacePhase.HowTo;
    this.runFor = 0;
    this.shoutFor = 0;
    const kept = { race: this.race, presses: 0 };
    if (restore(this, kept)) this.phase = RacePhase.Running;
    this.presses = kept.presses;
    this.lockedFor = 0;
    this.addField();
    this.addRail();
    this.complaint = new Bubble(this, Tail.Down, 5);
    this.shouted = new Bubble(this, Tail.Down, 5);
    this.panel = new Panel(this, 10);
    this.icon = new CollectableIcon(this, Collectable.Antlers);
    this.found = new Note(this, NotePlace.Top, () => texts().collectableFound);
    this.showTexts();
    this.place();
    if (this.phase === RacePhase.Running) {
      playAmbience(this, Asset.Gallop);
      playMusic(this, Asset.RaceMusic);
    } else playAmbience(this, Asset.Crowd);

    onLanguageChange(this, () => this.showTexts());
    onKey(this, [KeyName.A, KeyName.Left], () => this.shout(Side.Left));
    onKey(this, [KeyName.D, KeyName.Right], () => this.shout(Side.Right));
    onKey(this, KeyName.Space, () => this.pressMain());
    onKey(this, KeyName.Escape, () => pause(this));
    // With the mouse: the answers are buttons, and a click anywhere else is the main key
    this.input.on(Phaser.Input.Events.POINTER_UP, (_pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length === 0) this.pressMain();
    });
  }

  override update(_time: number, delta: number): void {
    this.shoutFor -= delta;
    if (this.shoutFor <= 0) this.shouted.hide();
    if (this.phase === RacePhase.Over && this.lockedFor > 0) {
      this.lockedFor -= delta;
      if (this.lockedFor <= 0) this.showPanel();
    }
    if (this.phase !== RacePhase.Running) return;
    this.runFor += delta;
    for (const { kind, racer } of this.race.step(delta)) {
      if (kind === RaceEventKind.Finished) this.end();
      else if (kind === RaceEventKind.HomeStretch) this.enterHomeStretch();
      else this.showMood(racer, kind === RaceEventKind.RivalHelped);
      if (kind === RaceEventKind.Unanswered) playEffect(this, Asset.Bad);
    }
    this.place();
    this.showQuestion();
  }

  snapshot(): RaceSnapshot {
    const { own, racers, question, cheer, fans, winner, onHomeStretch, talking } = this.race;
    return {
      phase: this.phase,
      own,
      progress: racers.map((racer) => racer.progress),
      spirit: racers.map((racer) => racer.spirit),
      onHomeStretch,
      talking,
      question: question === null
        ? null
        : { racer: question.racer, helps: question.options[Side.Left].helps ? 'left' : 'right', left: question.left },
      cheer,
      fans,
      winner,
    };
  }

  private addField(): void {
    this.stand = this.add.tileSprite(0, 0, GAME_WIDTH, TRACK_TOP, Asset.Stand).setOrigin(0);
    const { track, finish } = drawTrack(this);
    this.track = this.add.tileSprite(0, TRACK_TOP, GAME_WIDTH, LANE_HEIGHT * RACERS, track).setOrigin(0);
    this.finish = this.add.image(0, TRACK_TOP, finish).setOrigin(0);
    this.reindeer = [];
    this.numbers = [];
    this.dots = [];
    this.add.rectangle(MAP.x, MAP.y, MAP.width, 4, 0x0b1026).setOrigin(0, 0.5);
    this.add.rectangle(MAP.x + MAP.width, MAP.y, 4, 14, 0xffffff).setOrigin(0, 0.5).setStrokeStyle(1, 0x0b1026);
    for (let i = 0; i < RACERS; i++) {
      this.reindeer.push(this.add.image(0, 0, Asset.Reindeer, i * 2).setOrigin(0.5, 1));
      this.numbers.push(this.add.text(0, 0, String(i + 1), textStyle(FontSize.Small, Colour.Text)).setOrigin(0.5).setShadow(1, 1, '#000000', 0));
      const own = i === this.race.own;
      this.dots.push(this.add.rectangle(MAP.x, MAP.y, own ? 10 : 6, own ? 10 : 6, RACER_COLOURS[i]).setStrokeStyle(own ? 2 : 1, own ? 0xffffff : 0x0b1026).setDepth(own ? 1 : 0));
    }
    this.marker = this.add.text(0, 0, '', textStyle(FontSize.Small, Colour.Selected)).setOrigin(0.5, 1).setStroke(Colour.Night, 4);
  }

  /** What is in front of the player: the rail of the stand, Elfos, the answers and the bars. */
  private addRail(): void {
    this.add.rectangle(0, RAIL_TOP, GAME_WIDTH, GAME_HEIGHT - RAIL_TOP, 0x4a2c20).setOrigin(0);
    this.add.rectangle(0, RAIL_TOP, GAME_WIDTH, 4, 0x8a5a3a).setOrigin(0);
    this.elfos = this.add.image(ELFOS.x, ELFOS.y, Asset.Shouting).setOrigin(0.5, 1).setDepth(4);
    this.answerParts = [];
    this.cheerParts = [];
    this.answers = { [Side.Left]: this.addAnswer(Side.Left), [Side.Right]: this.addAnswer(Side.Right) };
    this.patience = this.add.rectangle(ANSWER_X[Side.Left], ANSWER.y + ANSWER.height + 3, 0, 2, 0xffd23f).setOrigin(0);
    this.bars = { you: this.addBar(0, 0xffd23f), fans: this.addBar(1, 0xc05a4a) };
    this.cheerHint = this.add.text(BAR.x + BAR.width + 8, BAR.y + 5, '', textStyle(FontSize.Small, Colour.Selected));
    this.tweens.add({ targets: this.cheerHint, alpha: 0.3, duration: 180, yoyo: true, repeat: -1 });
    this.cheerParts.push(this.cheerHint);
    this.showParts();
  }

  /** The answers while the reindeer ask, the bars on the home stretch, and before the start neither. */
  private showParts(): void {
    const isRunning = this.phase !== RacePhase.HowTo;
    for (const part of this.answerParts) part.setVisible(isRunning && !this.race.onHomeStretch);
    for (const part of this.cheerParts) part.setVisible(isRunning && this.race.onHomeStretch);
  }

  private addAnswer(side: Side): Phaser.GameObjects.Text {
    const x = ANSWER_X[side];
    const box = this.add
      .rectangle(x, ANSWER.y, ANSWER.width, ANSWER.height, 0x2a1812)
      .setOrigin(0)
      .setStrokeStyle(2, 0x8a5a3a)
      .setInteractive({ useHandCursor: true })
      .on(Phaser.Input.Events.POINTER_UP, () => this.shout(side));
    const key = this.add.text(x + 8, ANSWER.y + 9, ANSWER_KEY[side], textStyle(FontSize.Small, Colour.Selected));
    const answer = this.add.text(x + 26, ANSWER.y + 9, '', textStyle(FontSize.Small, Colour.Text));
    this.answerParts.push(box, key, answer);
    return answer;
  }

  private addBar(row: number, colour: number): { label: Phaser.GameObjects.Text; fill: Phaser.GameObjects.Rectangle } {
    const y = BAR.y + row * BAR.gap;
    const box = this.add.rectangle(BAR.x, y, BAR.width, BAR.height, 0x2a1812).setOrigin(0).setStrokeStyle(1, 0x8a5a3a);
    const label = this.add.text(BAR.x - 8, y + BAR.height / 2, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(1, 0.5);
    const fill = this.add.rectangle(BAR.x, y, 0, BAR.height, colour).setOrigin(0);
    this.cheerParts.push(box, label, fill);
    return { label, fill };
  }

  private showTexts(): void {
    const { you, fans, cheer } = texts().race;
    this.marker.setText(you);
    this.bars.you.label.setText(you);
    this.bars.fans.label.setText(fans);
    this.cheerHint.setText(cheer);
    this.showPanel();
    this.showQuestion();
  }

  private showPanel(): void {
    const { howTo, start, wins, won, lost, next } = texts().race;
    const { winner, own } = this.race;
    if (this.phase === RacePhase.HowTo) this.panel.show('', howTo, start);
    else if (winner !== null) this.panel.show(wins(winner + 1), [winner === own ? won : lost], this.lockedFor > 0 ? '' : next);
    else this.panel.hide();
  }

  /** Puts everything where the race says it is. */
  private place(): void {
    const { racers, own, cheer, fans } = this.race;
    const lead = Math.max(...racers.map((racer) => racer.progress));
    this.stand.tilePositionX = Math.floor(lead * STAND_SPEED);
    this.track.tilePositionX = Math.floor(lead) % TRACK_WIDTH;
    this.finish.setX(Math.round(LEADER_X + 28 + RACE_LENGTH - lead));
    racers.forEach((racer, i) => {
      const x = Math.round(Math.max(LAST_X, LEADER_X + racer.progress - lead));
      const step = Math.floor((this.runFor + i * 45) / GALLOP_MS) % 2;
      const y = TRACK_TOP + LANE_HEIGHT * (i + 1) - 4 - step * 3;
      this.reindeer[i].setPosition(x, y).setFrame(i * 2 + step);
      this.numbers[i].setPosition(x - 1, y - 27);
      this.dots[i].setX(MAP.x + (Math.min(racer.progress, RACE_LENGTH) / RACE_LENGTH) * MAP.width);
      if (i === own) this.marker.setPosition(x - 16, y - 40);
    });
    this.bars.you.fill.width = Math.round(BAR.width * Math.min(cheer, 1));
    this.bars.fans.fill.width = Math.round(BAR.width * Math.min(fans, 1));
  }

  private showQuestion(): void {
    const { question, own } = this.race;
    if (question === null) {
      this.complaint.hide();
      for (const side of [Side.Left, Side.Right] as const) this.answers[side].setText('');
      this.patience.width = 0;
      return;
    }
    if (question !== this.heard) this.race.listen(sayAfter(this, COMPLAINTS[question.complaint].says[question.racer]));
    this.heard = question;
    const { says, help, harm } = texts().race.complaints[question.complaint];
    const { x, y } = this.reindeer[question.racer];
    this.complaint.say(says, x + 14, y - 58, question.racer === own ? 0xe0a010 : 0x0b1026);
    for (const side of [Side.Left, Side.Right] as const) {
      const { helps, variant } = question.options[side];
      this.answers[side].setText((helps ? help : harm)[variant]);
    }
    this.patience.width = Math.round((ANSWER_X[Side.Right] + ANSWER.width - ANSWER_X[Side.Left]) * (question.left / ANSWER_MS));
  }

  private pressMain(): void {
    if (this.phase === RacePhase.Over) {
      if (this.lockedFor > 0) return;
      const start: StoryStart = { story: this.race.winner === this.race.own ? StoryKey.Won : StoryKey.Lost };
      open(this, SceneKey.Story, start);
      return;
    }
    if (this.phase === RacePhase.HowTo) {
      this.phase = RacePhase.Running;
      this.showParts();
      playAmbience(this, Asset.Gallop);
      playMusic(this, Asset.RaceMusic);
      this.showPanel();
      return;
    }
    if (!this.race.onHomeStretch) return;
    const filled = this.race.cheerOn();
    this.hop(6);
    const cheers = texts().race.cheers(this.race.own + 1);
    this.shouted.say(cheers[Math.floor(this.presses / PRESSES_PER_SHOUT) % cheers.length], ELFOS.x + 40, RAIL_TOP - 26);
    this.shoutFor = SHOUT_MS;
    if (this.presses === 0) sayAfter(this, Voice.RaceGo);
    this.presses += 1;
    if (!filled) return;
    this.showMood(this.race.own, true);
    playEffect(this, Asset.Good);
  }

  private shout(side: Side): void {
    if (this.phase !== RacePhase.Running) return;
    const words = this.answers[side].text;
    const { question } = this.race;
    const result = this.race.shout(side);
    // Not a failure: nobody asks, so there is nothing to shout
    if (result === null) return;
    this.shouted.say(words, ELFOS.x + 40, RAIL_TOP - 26);
    if (question !== null) {
      const { helps, variant } = question.options[side];
      const { help, harm } = COMPLAINTS[question.complaint];
      this.race.listen(sayAfter(this, (helps ? help : harm)[variant]));
    }
    this.shoutFor = SHOUT_MS;
    this.hop(8);
    this.showMood(result.racer, result.helps);
    playEffect(this, result.good ? Asset.Good : Asset.Bad);
    this.showQuestion();
  }

  /** The answers give way to the bars. */
  private enterHomeStretch(): void {
    this.showParts();
    this.showQuestion();
    const banner = this.add
      .text(GAME_WIDTH / 2, TRACK_TOP - 32, texts().race.homeStretch, textStyle(FontSize.Normal, Colour.Selected))
      .setOrigin(0.5)
      .setStroke(Colour.Night, 6)
      .setDepth(7);
    this.tweens.add({ targets: banner, alpha: 0, delay: BANNER_MS - 300, duration: 300, onComplete: () => banner.destroy() });
  }

  private hop(height: number): void {
    this.tweens.killTweensOf(this.elfos);
    this.elfos.setY(ELFOS.y);
    this.tweens.add({ targets: this.elfos, y: ELFOS.y - height, duration: 60, yoyo: true });
  }

  /** Shows on a reindeer that it goes faster or slower. */
  private showMood(racer: number, faster: boolean): void {
    const { x, y } = this.reindeer[racer];
    const sign = this.add
      .text(x, y - 34, faster ? '>>>' : '...', textStyle(FontSize.Normal, faster ? Colour.Good : Colour.Bad))
      .setOrigin(0.5)
      .setStroke(Colour.Night, 4)
      .setDepth(6);
    this.tweens.add({ targets: sign, y: '-=24', alpha: { from: 1, to: 0 }, duration: 900, onComplete: () => sign.destroy() });
  }

  private end(): void {
    this.phase = RacePhase.Over;
    this.lockedFor = RESULT_LOCK_MS;
    if (this.race.winner === this.race.own && !hasFound(Collectable.Antlers)) {
      keep(Collectable.Antlers);
      this.found.show();
      this.icon.fill();
    }
    playEffect(this, this.race.winner === this.race.own ? Asset.Won : Asset.Bad);
    this.showPanel();
  }
}
