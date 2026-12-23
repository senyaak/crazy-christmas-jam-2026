import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { FULL_HP } from '../health';
import { type Place, RideEvent, River } from '../river/River';
import { Checkpoint, finishRiver, reach } from '../save';
import { playAmbience, playBump, playEffect } from '../sound/effects';
import { playMusic } from '../sound/music';
import { onLanguageChange, texts } from '../text/language';
import { HealthBar } from '../ui/HealthBar';
import { holdKeys, KeyName, onKey } from '../ui/onKey';
import { showStage } from '../ui/StageTitle';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { addDrowning } from './drowning';
import { SceneKey } from './keys';
import { fadeTo, pause } from './open';
import { boostTexture, displayTexture, raftTexture, WATER, waterTexture } from './riverTextures';

/** The height of Elfos in the picture. */
const ELFOS_Y = 236;
const SCALE = 2;
const SOLES = 30 / 32;
/** How long he splashes about before the door is there. */
const FLOUNDERS_MS = 2000;
const DOOR_COMES_MS = 1300;
const SINKS_MS = 2000;
const LEAVES_MS = 900;
/** Not yet on the door he only drifts. */
const DRIFT = 50;
const LEAN = 14;
/** The pointer is so near to Elfos that there is nothing to steer. */
const NEAR = 6;
/** What is not this far ahead is behind him. */
const PASSED = 30;
/** The front of the wave from the middle of the door, when it has him. */
const DOOR_END = 20;
/** So much of a tree is above the water. */
const TREE_ROWS = 58;

export enum RiverPhase {
  /** In the water, before the door comes by. */
  Floundering = 'floundering',
  Riding = 'riding',
  Drowning = 'drowning',
  Leaving = 'leaving',
}

export interface RiverSnapshot {
  phase: RiverPhase;
  at: number;
  x: number;
  speed: number;
  hp: number;
  /** How far the wave is behind. */
  ahead: number;
  /** The way through the next rocks. */
  way: number;
  /** Where the next obstacle is. */
  rock: number;
  /** The next arrows. */
  boost: Place | null;
}

/** All is under water, and Elfos flees from the wave on the door DR-47, seen from above. */
export class RiverScene extends Phaser.Scene {
  private phase = RiverPhase.Floundering;
  private river!: River;
  private left = 0;
  /** What the water has gone by without him. */
  private drifted = 0;
  private water!: Phaser.GameObjects.TileSprite;
  private wave!: Phaser.GameObjects.Graphics;
  /** All that sticks out of the water; it moves as one. */
  private course!: Phaser.GameObjects.Container;
  private boosts: Phaser.GameObjects.Image[] = [];
  private raft!: Phaser.GameObjects.Container;
  private rider!: Phaser.GameObjects.Sprite;
  private swimmer!: Phaser.GameObjects.Sprite;
  private health!: HealthBar;
  private hint!: Phaser.GameObjects.Text;
  private held!: Record<'left' | 'right', () => boolean>;

  constructor() {
    super(SceneKey.River);
  }

  snapshot(): RiverSnapshot {
    const { at, x, speed, hp, ahead, ways, rocks, boosts } = this.river;
    const boost = boosts.find((next) => !next.taken && next.at > at - PASSED);
    const way = ways.find((next) => next.at > at + PASSED);
    const rock = rocks.find((next) => next.at > at + PASSED);
    return { phase: this.phase, at, x, speed, hp, ahead, way: way === undefined ? x : way.x, rock: rock === undefined ? x : rock.x, boost: boost === undefined ? null : { at: boost.at, x: boost.x } };
  }

  create(): void {
    reach(Checkpoint.River);
    this.phase = RiverPhase.Floundering;
    this.left = FLOUNDERS_MS + DOOR_COMES_MS;
    this.drifted = 0;
    this.river = new River(Phaser.Math.RND);
    this.cameras.main.fadeIn(600, 29, 95, 160);
    playMusic(this, Asset.RaceMusic);
    playAmbience(this, Asset.River);

    this.water = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, waterTexture(this)).setOrigin(0);
    this.course = this.add.container(0, 0, this.layCourse());
    this.wave = this.add.graphics();
    this.swimmer = addDrowning(this, this.river.x, ELFOS_Y, SCALE);
    this.rider = this.add.sprite(0, 36, Asset.Elfos, 'up/1').setOrigin(0.5, SOLES).setScale(SCALE).setVisible(false);
    this.raft = this.add.container(this.river.x, GAME_HEIGHT + 60, [
      this.add.image(0, 0, raftTexture(this)),
      this.add.image(0, -35, displayTexture(this)),
      this.rider,
    ]);
    this.tweens.add({ targets: this.raft, y: ELFOS_Y, delay: FLOUNDERS_MS, duration: DOOR_COMES_MS, ease: 'Quad.easeOut' });
    this.health = new HealthBar(this, FULL_HP);
    this.hint = this.add.text(GAME_WIDTH / 2, 344, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(0.5).setStroke(Colour.Night, 4);
    onLanguageChange(this, () => this.showHint());
    this.draw(0);

    this.held = { left: holdKeys(this, [KeyName.Left, KeyName.A]), right: holdKeys(this, [KeyName.Right, KeyName.D]) };
    onKey(this, KeyName.Escape, () => pause(this));
    showStage(this, 2, 2);
  }

  override update(time: number, delta: number): void {
    const seconds = delta / 1000;
    if (this.phase === RiverPhase.Riding) this.ride(seconds);
    else this.drifted += DRIFT * seconds;
    this.draw(time);
    if (this.phase !== RiverPhase.Floundering && this.phase !== RiverPhase.Drowning) return;
    if (this.left <= 0) return;
    this.left -= delta;
    if (this.left > 0) return;
    if (this.phase === RiverPhase.Floundering) this.climb();
    else fadeTo(this, SceneKey.GameOver, { ms: LEAVES_MS });
  }

  private layCourse(): Phaser.GameObjects.GameObject[] {
    this.boosts = this.river.boosts.map(({ at, x }) => this.add.image(x, -at, boostTexture(this)));
    // What is further off lies behind
    const things = [...this.river.rocks].sort((a, b) => b.at - a.at).flatMap(({ at, x, tree }) => {
      const foam = [this.add.ellipse(x, 2 - at, 66, 30, WATER.pale), this.add.ellipse(x, 2 - at, 58, 24, WATER.foam)];
      if (!tree) return [...foam, this.add.image(x, -at, Asset.RiverFire).setOrigin(0.5, 0.75)];
      const top = this.add.image(x, -at, Asset.RiverTree);
      return [...foam, top.setCrop(0, 0, top.width, TREE_ROWS).setOrigin(0.5, (TREE_ROWS - 8) / top.height)];
    });
    return [...this.boosts, ...things];
  }

  private climb(): void {
    this.phase = RiverPhase.Riding;
    this.swimmer.setVisible(false);
    this.rider.setVisible(true).setScale(SCALE, SCALE * 0.6);
    this.tweens.add({ targets: this.rider, scaleY: SCALE, duration: 260, ease: 'Back.easeOut' });
    playEffect(this, Asset.Splash);
    this.showHint();
  }

  private showHint(): void {
    this.hint.setText(this.phase === RiverPhase.Riding && this.river.at < 900 ? texts().riverHint : '');
  }

  private steer(): number {
    const keys = Number(this.held.right()) - Number(this.held.left());
    const pointer = this.input.activePointer;
    if (keys !== 0 || !pointer.isDown || Math.abs(pointer.x - this.river.x) < NEAR) return keys;
    return Math.sign(pointer.x - this.river.x);
  }

  private ride(seconds: number): void {
    const steer = this.steer();
    for (const event of this.river.step(seconds, steer)) {
      if (event === RideEvent.Hit) this.hit();
      else if (event === RideEvent.Boost) this.boost();
      else if (event === RideEvent.Caught) this.caught();
      else this.leave();
    }
    this.raft.setX(this.river.x);
    this.raft.setAngle(Phaser.Math.Linear(this.raft.angle, steer * LEAN, Math.min(1, seconds * 8)));
    this.rider.setFrame(steer === 0 ? 'up/1' : steer < 0 ? 'up/0' : 'up/2');
    // He blinks as long as nothing can hurt him
    this.rider.setAlpha(this.river.isSafe && Math.floor(this.time.now / 80) % 2 === 0 ? 0.25 : 1);
    this.showHint();
  }

  private hit(): void {
    this.health.show(this.river.hp);
    playBump(this);
    playEffect(this, Asset.Splash);
    this.cameras.main.shake(260, 0.014);
    if (this.river.hp <= 0) this.sink();
  }

  private caught(): void {
    playEffect(this, Asset.Wave);
    this.cameras.main.shake(400, 0.012);
    this.sink();
  }

  private boost(): void {
    playEffect(this, Asset.Whoosh);
    this.river.boosts.forEach(({ taken }, i) => this.boosts[i].setVisible(!taken));
  }

  /** The door goes on without him. */
  private sink(): void {
    if (this.phase === RiverPhase.Drowning) return;
    this.phase = RiverPhase.Drowning;
    this.left = SINKS_MS;
    this.rider.setVisible(false);
    this.swimmer.setPosition(this.river.x, ELFOS_Y).setVisible(true);
    this.tweens.add({ targets: this.raft, y: -90, angle: 70, duration: SINKS_MS, ease: 'Quad.easeIn' });
    this.tweens.add({ targets: this.swimmer, y: ELFOS_Y + 14, scaleY: 0.4, alpha: 0, delay: SINKS_MS - 500, duration: 500 });
    this.showHint();
  }

  private leave(): void {
    this.phase = RiverPhase.Leaving;
    finishRiver();
    this.tweens.add({ targets: this.raft, y: -90, duration: LEAVES_MS, ease: 'Quad.easeIn' });
    fadeTo(this, SceneKey.ToBeContinued, { ms: LEAVES_MS, colour: [255, 240, 180] });
  }

  private draw(time: number): void {
    const at = this.river.at + this.drifted;
    this.water.tilePositionY = -Math.round(at);
    this.course.setY(Math.round(ELFOS_Y + this.river.at));
    this.drawWave(time);
    for (const boost of this.boosts) boost.setAlpha(Math.floor(time / 160) % 2 === 0 ? 1 : 0.55);
  }

  /** The wave rolls after him over the whole picture. */
  private drawWave(time: number): void {
    const { wave } = this;
    wave.clear();
    const top = ELFOS_Y + DOOR_END + this.river.ahead;
    for (let x = 0; x < GAME_WIDTH; x += 4) {
      const rise = Math.round((Math.sin(x / 38 + time / 260) * 7 + Math.sin(x / 13 - time / 150) * 3) / 2) * 2;
      const y = Math.round(top + rise);
      if (y > GAME_HEIGHT + 20) continue;
      // Its shadow on the water, the steep front, the foam of the crest, and its back
      wave.fillStyle(0x0b1026, 0.35).fillRect(x, y - 16, 4, 16);
      wave.fillStyle(0x123f78).fillRect(x, y - 6, 4, 8);
      wave.fillStyle(WATER.foam).fillRect(x, y, 4, 14);
      wave.fillStyle(WATER.pale).fillRect(x, y + 14, 4, 8);
      wave.fillStyle(WATER.light).fillRect(x, y + 22, 4, GAME_HEIGHT);
      const streak = (x * 13 + Math.floor(time / 90) * 6) % 90;
      wave.fillStyle(WATER.foam).fillRect(x, y + 28 + streak, 4, 3);
      if ((x * 7 + Math.floor(time / 120) * 28) % 52 === 0) wave.fillStyle(WATER.foam).fillRect(x, y - 12 - (streak % 9), 3, 3);
    }
  }
}
