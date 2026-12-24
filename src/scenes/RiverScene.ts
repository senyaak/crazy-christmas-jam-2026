import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { type Obstacle, ObstacleKind, type Place, RAFT } from '../river/Course';
import { RideEvent, River } from '../river/River';
import { Checkpoint, Collectable, hasDr47, healthFor, keep, reach } from '../save';
import { playAmbience, playBump, playEffect } from '../sound/effects';
import { say, Voice } from '../sound/voices';
import { playMusic } from '../sound/music';
import { Stage } from '../stages';
import { onLanguageChange, texts } from '../text/language';
import { Bubble, Tail } from '../ui/Bubble';
import { CollectableIcon } from '../ui/CollectableIcon';
import { HealthBar } from '../ui/HealthBar';
import { Note, NotePlace } from '../ui/Note';
import { holdKeys, KeyName, onKey } from '../ui/onKey';
import { showStage } from '../ui/StageTitle';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, NEON, textStyle } from '../view';
import { addDrowning } from './drowning';
import { FOAM_FRAMES, foamOf, foamOfEllipse } from './foamTexture';
import { restore } from '../session';
import { SceneKey } from './keys';
import { fadeTo, pause } from './open';
import { displayTexture, raftTexture, rampTexture, WATER, WATER_FRAMES, waterTexture } from './riverTextures';

/** The usual height of Elfos in the picture. */
const ELFOS_Y = 250;
/** Seen from high above, Elfos and all else are small. */
const SCALE = 1;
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
/** He steers for the lane this far ahead. */
const LOOK = 30;
/** The front of the wave from the middle of the door, when it has him. */
const DOOR_END = 14;
/** What is further away than this is not in the picture. */
const SEEN = { ahead: ELFOS_Y + 40, behind: GAME_HEIGHT - ELFOS_Y + 40 };
/** DR-47 speaks from the pocket before and shortly after the door is there. */
const SPEAKS = { from: 700, to: 5200 };
const POCKET_Y = 26;
/** Without a pocket he is washed off the door into the wave. */
const WASHED = { aside: 130, ms: 3400, scale: 2 };
const ON_DOOR_Y = -15;
/** Seen from above, what flies up gets bigger and leaves its shadow. */
const JUMP = { rises: 22, grows: 0.6 };
const PICTURE: Record<ObstacleKind, Asset> = {
  [ObstacleKind.Rock]: Asset.RiverRock,
  [ObstacleKind.Crab]: Asset.RiverCrab,
  [ObstacleKind.Gull]: Asset.RiverGull,
  [ObstacleKind.Boulder]: Asset.RiverBoulders,
  [ObstacleKind.Dodo]: Asset.RiverDodo,
};
/** What of a picture is below this part of its height stands in the water; the boulders are seen from above. */
const WATERLINE: Record<ObstacleKind, number> = { [ObstacleKind.Rock]: 0.55, [ObstacleKind.Crab]: 0.6, [ObstacleKind.Gull]: 0.6, [ObstacleKind.Boulder]: 0, [ObstacleKind.Dodo]: 0.78 };
/** What the dodo and his fire are on. */
const ISLAND = { width: 54, height: 12 };
/** How long a picture of the waves is seen. */
const WAVES_MS = { water: 190, foam: 130 };
/** There are so many different boulders. */
const BOULDERS = 5;
const DANCE = { squash: 0.9, ms: 240 };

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
  /** The height of the door in the picture. */
  y: number;
  /** The middle of the lane, and of the way past the shoe, a little ahead. */
  way: number;
  detour: number;
  /** Where the next obstacle is. */
  rock: number;
  /** The next ramp. */
  ramp: Place | null;
  /** How high the door flies, from 0 to 1. */
  height: number;
  shoe: Place | null;
}

/** All is under water, and Elfos flees from the wave on the door DR-47, seen from above. */
/** Something in the river, with the foam around it. */
interface Obstructs {
  at: number;
  pale: Phaser.GameObjects.Image;
  white: Phaser.GameObjects.Image;
  parts: Phaser.GameObjects.Image[];
}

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
  /** What is seen of each obstacle; only those in the picture are drawn. */
  private obstacles: Obstructs[] = [];
  private shoe!: Phaser.GameObjects.Image;
  private shine!: Phaser.GameObjects.Ellipse;
  /** DR-47 on the door, and adrift. */
  private mounted!: Phaser.GameObjects.Image;
  private adrift!: Phaser.GameObjects.Image;
  private pocketed = false;
  private lived = 0;
  private speech!: Bubble;
  private hasSpoken = false;
  private found!: Note;
  private icon!: CollectableIcon;
  private shadow!: Phaser.GameObjects.Rectangle;
  private raft!: Phaser.GameObjects.Container;
  private rider!: Phaser.GameObjects.Sprite;
  private swimmer!: Phaser.GameObjects.Sprite;
  private health!: HealthBar;
  private hint!: Phaser.GameObjects.Text;
  private held!: Record<'left' | 'right' | 'ahead' | 'back', () => boolean>;

  constructor() {
    super(SceneKey.River);
  }

  snapshot(): RiverSnapshot {
    const { at, x, speed, hp, ahead, course, height } = this.river;
    const { ramps, shoe, obstacles } = course;
    const ramp = ramps.find((next) => !next.taken && next.at > at - LOOK);
    const rock = obstacles.find((next) => next.at > at + LOOK);
    return { phase: this.phase, at, x, y: this.doorY, speed, hp, ahead, way: course.laneAt(at + LOOK), detour: course.detourAt(at + LOOK), rock: rock === undefined ? x : rock.x, ramp: ramp === undefined ? null : { at: ramp.at, x: ramp.x }, height, shoe: shoe.taken ? null : { at: shoe.at, x: shoe.x } };
  }

  /** For the session. */
  keepState(): object | null {
    const { river, drifted, lived, pocketed, hasSpoken } = this;
    return this.phase === RiverPhase.Riding ? { river, drifted, lived, pocketed, hasSpoken } : null;
  }

  create(): void {
    reach(Checkpoint.River);
    this.phase = RiverPhase.Floundering;
    this.left = FLOUNDERS_MS + DOOR_COMES_MS;
    this.drifted = 0;
    this.lived = 0;
    this.pocketed = hasDr47();
    this.hasSpoken = false;
    this.river = new River(Phaser.Math.RND, healthFor(Collectable.Shoe));
    const kept = { river: this.river, drifted: 0, lived: 0, pocketed: this.pocketed, hasSpoken: false };
    const goesOn = restore(this, kept);
    if (goesOn) ({ drifted: this.drifted, lived: this.lived, pocketed: this.pocketed, hasSpoken: this.hasSpoken } = kept);
    this.cameras.main.fadeIn(600, 29, 95, 160);
    playMusic(this, Asset.SurfMusic);
    playAmbience(this, Asset.River);

    this.water = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, waterTexture(this)).setOrigin(0).setTileScale(0.5);
    this.course = this.add.container(0, 0, this.layCourse());
    this.adrift = this.add.image(0, 0, displayTexture(this)).setVisible(false);
    this.wave = this.add.graphics();
    this.swimmer = addDrowning(this, this.river.x, ELFOS_Y, SCALE);
    this.rider = this.add.sprite(0, 18, Asset.Elfos, 'up/1').setOrigin(0.5, SOLES).setScale(SCALE).setVisible(false);
    this.mounted = this.add.image(0, ON_DOOR_Y, displayTexture(this)).setVisible(!this.pocketed);
    this.shadow = this.add.rectangle(0, 0, RAFT.x * 2, RAFT.at * 2, 0x0b1026, 0.4).setVisible(false);
    this.raft = this.add.container(this.river.x, GAME_HEIGHT + 60, [
      this.add.image(0, 0, raftTexture(this)),
      this.mounted,
      this.rider,
    ]);
    this.tweens.add({ targets: this.raft, y: ELFOS_Y, delay: FLOUNDERS_MS, duration: DOOR_COMES_MS, ease: 'Quad.easeOut' });
    this.speech = new Bubble(this, this.pocketed ? Tail.Up : Tail.Down, 5);
    this.found = new Note(this, NotePlace.Top, () => texts().collectableFound);
    this.health = new HealthBar(this, this.river.fullHp);
    this.icon = new CollectableIcon(this, Collectable.Shoe);
    this.hint = this.add.text(GAME_WIDTH / 2, 344, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(0.5).setStroke(Colour.Night, 4);
    if (goesOn) this.rideOn();
    onLanguageChange(this, () => this.showHint());
    this.draw(0);

    this.held = { left: holdKeys(this, [KeyName.Left, KeyName.A]), right: holdKeys(this, [KeyName.Right, KeyName.D]), ahead: holdKeys(this, [KeyName.Up, KeyName.W]), back: holdKeys(this, [KeyName.Down, KeyName.S]) };
    onKey(this, KeyName.Escape, () => pause(this));
    showStage(this, Stage.River);
  }

  override update(time: number, delta: number): void {
    const seconds = delta / 1000;
    if (this.phase === RiverPhase.Riding) this.ride(seconds);
    else this.drifted += DRIFT * seconds;
    this.draw(time);
    this.lived += delta;
    this.speak();
    if (this.phase !== RiverPhase.Floundering && this.phase !== RiverPhase.Drowning) return;
    if (this.left <= 0) return;
    this.left -= delta;
    if (this.left > 0) return;
    if (this.phase === RiverPhase.Floundering) this.climb();
    else fadeTo(this, SceneKey.GameOver, { ms: LEAVES_MS });
  }

  private layCourse(): Phaser.GameObjects.GameObject[] {
    const ramps = this.river.course.ramps.map(({ at, x }) => this.add.image(x, -at, rampTexture(this)));
    // What is further off lies behind
    this.obstacles = [...this.river.course.obstacles].reverse().map((obstacle, i) => ({ at: obstacle.at, ...this.addObstacle(obstacle, i) }));
    // All foam lies under all rocks, so that the boulders of a reef grow together
    return [...ramps, ...this.addShoe(), ...this.obstacles.map(({ pale }) => pale), ...this.obstacles.map(({ white }) => white), ...this.obstacles.flatMap(({ parts }) => parts)];
  }

  /** The middle of the picture is the middle of the obstacle. */
  private addObstacle({ at, x, kind }: Obstacle, i: number): Omit<Obstructs, 'at'> {
    const image = this.add.image(x, -at, PICTURE[kind]);
    if (kind === ObstacleKind.Boulder) {
      image.setFrame(i % BOULDERS).setFlipX(i % 3 === 0);
      return { ...this.addFoam(image, foamOf(this, PICTURE[kind], WATERLINE[kind], i % BOULDERS)), parts: [image] };
    }
    const bottom = Math.round(-at + image.height / 2);
    image.setOrigin(0.5, 1).setY(bottom);
    if (kind !== ObstacleKind.Dodo) return { ...this.addFoam(image, foamOf(this, PICTURE[kind], WATERLINE[kind], image.frame.name)), parts: [image] };
    // The bird dances by his fire
    image.setX(x - 9);
    const fire = this.add.image(x + 15, bottom + 1, Asset.RiverFire).setOrigin(0.5, 1);
    this.tweens.add({ targets: image, scaleY: DANCE.squash, duration: DANCE.ms, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onRepeat: () => image.toggleFlipX() });
    const island = this.add.zone(x, bottom - ISLAND.height / 2, ISLAND.width, ISLAND.height);
    return { ...this.addFoam(island, foamOfEllipse(this, ISLAND.width, ISLAND.height)), parts: [image, fire] };
  }

  /** Around this thing, and turned as it is. */
  private addFoam(thing: Phaser.GameObjects.Image | Phaser.GameObjects.Zone, texture: string): Pick<Obstructs, 'pale' | 'white'> {
    const { x, y } = thing.getCenter();
    const flip = thing instanceof Phaser.GameObjects.Image && thing.flipX;
    const [pale, white] = [0, FOAM_FRAMES].map((frame) => this.add.image(x, y, texture, frame).setFlipX(flip));
    return { pale, white };
  }

  private addShoe(): Phaser.GameObjects.GameObject[] {
    const { shoe } = this.river.course;
    this.shoe = this.add.image(shoe.x, -shoe.at, Asset.RiverShoe);
    this.tweens.add({ targets: this.shoe, angle: { from: -12, to: 12 }, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.shine = this.add.ellipse(shoe.x, 2 - shoe.at, 34, 17, WATER.foam);
    this.tweens.add({ targets: this.shine, scale: 1.15, alpha: 0.6, duration: 500, yoyo: true, repeat: -1 });
    return [this.shine, this.shoe];
  }

  /** DR-47 from the pocket, or adrift. */
  private speak(): void {
    if (this.adrift.visible) {
      if (this.adrift.y > GAME_HEIGHT) this.speech.hide();
      else this.speech.say(texts().river.lost, this.adrift.x, this.adrift.y - 16, NEON);
    } else if (this.pocketed && this.lived > SPEAKS.from && this.lived < SPEAKS.to && this.phase !== RiverPhase.Drowning) {
      if (!this.hasSpoken) say(this, Voice.DrRiver);
      this.hasSpoken = true;
      this.speech.say(texts().river.fromPocket, this.river.x, this.doorY + POCKET_Y, NEON);
    } else this.speech.hide();
  }

  private washOff(): void {
    this.mounted.setVisible(false);
    this.adrift.setVisible(true).setPosition(this.raft.x, this.raft.y + ON_DOOR_Y);
    playEffect(this, Asset.Robot);
    say(this, Voice.DrMistress);
    this.tweens.add({ targets: this.adrift, x: this.raft.x - WASHED.aside, duration: WASHED.ms, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: this.adrift, y: GAME_HEIGHT + 40, angle: -300, scale: WASHED.scale, duration: WASHED.ms, ease: 'Sine.easeIn', onComplete: () => this.adrift.setVisible(false) });
  }

  /** On the door already. */
  private rideOn(): void {
    this.phase = RiverPhase.Riding;
    this.tweens.killTweensOf(this.raft);
    this.raft.setY(ELFOS_Y);
    this.swimmer.setVisible(false);
    this.rider.setVisible(true);
    this.mounted.setVisible(false);
    this.shoe.setVisible(!this.river.course.shoe.taken);
    this.shine.setVisible(!this.river.course.shoe.taken);
    this.health.show(this.river.hp);
  }

  private climb(): void {
    this.phase = RiverPhase.Riding;
    this.swimmer.setVisible(false);
    this.rider.setVisible(true).setScale(SCALE, SCALE * 0.6);
    this.tweens.add({ targets: this.rider, scaleY: SCALE, duration: 260, ease: 'Back.easeOut' });
    if (!this.pocketed) this.washOff();
    playEffect(this, Asset.Splash);
    this.showHint();
  }

  private showHint(): void {
    this.hint.setText(this.phase === RiverPhase.Riding && this.river.at < 900 ? texts().river.hint : '');
  }

  /** The height of the door in the picture. */
  private get doorY(): number {
    return ELFOS_Y - this.river.lead;
  }

  /** The keys, or else the way to the held pointer. */
  private steer(): { aside: number; ahead: number } {
    const { held, river } = this;
    const aside = Number(held.right()) - Number(held.left());
    const ahead = Number(held.ahead()) - Number(held.back());
    const pointer = this.input.activePointer;
    if (aside !== 0 || ahead !== 0 || !pointer.isDown) return { aside, ahead };
    const [right, up] = [pointer.x - river.x, this.doorY - pointer.y];
    return { aside: Math.abs(right) < NEAR ? 0 : Math.sign(right), ahead: Math.abs(up) < NEAR ? 0 : Math.sign(up) };
  }

  private ride(seconds: number): void {
    const { aside, ahead } = this.steer();
    for (const event of this.river.step(seconds, aside, ahead)) {
      if (event === RideEvent.Hit) this.hit();
      else if (event === RideEvent.Jump) playEffect(this, Asset.Whoosh);
      else if (event === RideEvent.Land) this.land();
      else if (event === RideEvent.Shoe) this.pickUpShoe();
      else if (event === RideEvent.Caught) this.caught();
      else this.leave();
    }
    const { height } = this.river;
    this.raft.setPosition(this.river.x, this.doorY - height * JUMP.rises).setScale(1 + height * JUMP.grows);
    this.shadow.setPosition(this.river.x + height * 6, this.doorY + height * 14).setVisible(height > 0);
    this.raft.setAngle(Phaser.Math.Linear(this.raft.angle, aside * LEAN, Math.min(1, seconds * 8)));
    this.rider.setFrame(aside === 0 ? 'up/1' : aside < 0 ? 'up/0' : 'up/2');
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

  /** Down on the water again: rings of foam run apart. */
  private land(): void {
    playEffect(this, Asset.Splash);
    this.cameras.main.shake(120, 0.006);
    for (const delay of [0, 90]) {
      const ring = this.add.ellipse(this.river.x, -this.river.at, 40, 54).setStrokeStyle(3, WATER.foam);
      this.course.add(ring);
      this.tweens.add({ targets: ring, scale: 2, alpha: 0, delay, duration: 420, ease: 'Quad.easeOut', onComplete: () => ring.destroy() });
    }
  }

  private pickUpShoe(): void {
    keep(Collectable.Shoe);
    if (!this.icon.isFound) this.found.show();
    this.icon.fill();
    this.health.show(this.river.hp, this.river.fullHp);
    playEffect(this, Asset.Good);
    this.shine.setVisible(false);
    this.shoe.setVisible(false);
    // Into the pocket
    const shoe = this.add.image(this.shoe.x, ELFOS_Y, Asset.RiverShoe);
    this.raft.add(shoe.setPosition(this.shoe.x - this.raft.x, 0));
    this.tweens.add({ targets: shoe, x: 3, y: 9, angle: 360, scale: 0.1, duration: 450, ease: 'Quad.easeIn', onComplete: () => shoe.destroy() });
  }

  /** The door goes on without him. */
  private sink(): void {
    if (this.phase === RiverPhase.Drowning) return;
    this.phase = RiverPhase.Drowning;
    this.shadow.setVisible(false);
    this.left = SINKS_MS;
    this.rider.setVisible(false);
    this.swimmer.setPosition(this.river.x, this.doorY).setVisible(true);
    this.tweens.add({ targets: this.raft, y: -90, angle: 70, duration: SINKS_MS, ease: 'Quad.easeIn' });
    this.tweens.add({ targets: this.swimmer, y: this.doorY + 8, scaleY: 0.4, alpha: 0, delay: SINKS_MS - 500, duration: 500 });
    this.showHint();
  }

  private leave(): void {
    this.phase = RiverPhase.Leaving;
    this.shadow.setVisible(false);
    reach(Checkpoint.Beach);
    this.tweens.add({ targets: this.raft, y: -90, duration: LEAVES_MS, ease: 'Quad.easeIn' });
    fadeTo(this, SceneKey.Beach, { ms: LEAVES_MS, colour: [255, 240, 180] });
  }

  private draw(time: number): void {
    const at = this.river.gone + this.drifted;
    // In the pixels of the texture, two to one on the screen
    this.water.tilePositionY = -Math.round(at) * 2;
    this.water.setTexture(waterTexture(this, Math.floor(time / WAVES_MS.water) % WATER_FRAMES));
    this.obstacles.forEach((obstacle, i) => {
      const ahead = obstacle.at - this.river.gone;
      const seen = ahead < SEEN.ahead && ahead > -SEEN.behind;
      for (const part of [obstacle.pale, obstacle.white, ...obstacle.parts]) part.setVisible(seen);
      if (!seen) return;
      // Each has waves of its own
      const frame = (Math.floor(time / WAVES_MS.foam) + i * 3) % FOAM_FRAMES;
      obstacle.pale.setFrame(frame);
      obstacle.white.setFrame(FOAM_FRAMES + frame);
    });
    this.course.setY(Math.round(ELFOS_Y + this.river.gone));
    this.drawWave(time);
  }

  /** The wave rolls after him over the whole picture. */
  private drawWave(time: number): void {
    const { wave } = this;
    wave.clear();
    const top = ELFOS_Y + DOOR_END + this.river.wave;
    for (let x = 0; x < GAME_WIDTH; x += 4) {
      const rise = Math.round((Math.sin(x / 38 + time / 260) * 5 + Math.sin(x / 13 - time / 150) * 2) / 2) * 2;
      const y = Math.round(top + rise);
      if (y > GAME_HEIGHT + 20) continue;
      // Its shadow on the water, the steep front, the foam of the crest, and its back: the same water, only smoother
      wave.fillStyle(0x0b1026, 0.3).fillRect(x, y - 10, 4, 10);
      wave.fillStyle(0x174a80).fillRect(x, y - 4, 4, 6);
      wave.fillStyle(WATER.foam).fillRect(x, y, 4, 5);
      wave.fillStyle(WATER.pale).fillRect(x, y + 5, 4, 3);
      wave.fillStyle(WATER.light).fillRect(x, y + 8, 4, 4);
      wave.fillStyle(WATER.deep).fillRect(x, y + 12, 4, GAME_HEIGHT);
      const streak = (x * 13 + Math.floor(time / 90) * 4) % 90;
      wave.fillStyle(WATER.light).fillRect(x, y + 14 + streak, 4, 1).fillRect(x, y + 14 + ((streak + 41) % 90), 4, 1);
      if ((x * 7 + Math.floor(time / 120) * 28) % 52 === 0) wave.fillStyle(WATER.foam).fillRect(x, y - 8 - (streak % 6), 2, 2);
    }
  }
}
