import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { playBump } from '../sound/effects';
import { GAME_HEIGHT, GAME_WIDTH } from '../view';
import { WallHit } from './WallHit';
import { SceneKey } from './keys';

/** The picture of a wall; its edge is jagged and ends up to a ledge short of it. */
const WALL_WIDTH = 144;
const LEDGE = 26;
/** Pixels per second; the back wall is further away and so slower. */
const WALL_SPEED = 260;
const BACK_SPEED = 90;

const LIGHT_TEXTURE = 'pit-light';
const LIGHT_HEIGHT = 120;

const FALL_Y = 290;
/** From the middle of Elfos to the wall he touches: the walls have ledges, his arms are not counted. */
const REACH = 33;
const DRIFT_SPEED = 60;
/** Pixels per second off the wall; it wears off to the drift. */
const PUSH_SPEED = 190;
const PUSH_WEARS_OFF_MS = 500;
const BOB = 10;
const BOB_MS = 1700;
const DEGREES_PER_SECOND = 95;
const SPIN_AFTER_HIT = 280;

/** The falling sheet: a column per frame of flailing, a row per gaze. */
const FLAIL_FRAMES = 8;
const FLAIL_FPS = 14;
const GAZES = 3;
/** How long the eyes rest before they look elsewhere. */
const GAZE_MS = { min: 600, max: 1500 };

export const DROP_MS = 1100;
/** The white comes when Elfos is almost in the light. */
const WHITE_AFTER_MS = 750;
const WHITE_MS = 500;

/** The threshold matrix of ordered dithering: turns a smooth glow into pixel-art steps. */
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

export interface PitSnapshot {
  elfos: { x: number; y: number; angle: number; flail: number; gaze: number };
  sparks: number;
  wallOffset: number;
  /** The free space between the walls. */
  gap: { left: number; right: number };
}

/** The picture behind the menu: Elfos falling down a pit towards the light. */
export class PitScene extends Phaser.Scene {
  private walls: Phaser.GameObjects.TileSprite[] = [];
  private back!: Phaser.GameObjects.TileSprite;
  private light!: Phaser.GameObjects.Image;
  private elfos!: Phaser.GameObjects.Sprite;
  private hit!: WallHit;
  private fallingFor = 0;
  /** 1 is to the right, -1 to the left. */
  private direction = 1;
  /** 1 right after a hit, wearing off to 0. */
  private push = 0;
  private gaze = 0;
  private gazeFor = 0;
  private dropping = false;

  constructor() {
    super(SceneKey.Pit);
  }

  create(): void {
    this.fallingFor = 0;
    this.direction = 1;
    this.push = 0;
    this.gaze = 0;
    this.gazeFor = GAZE_MS.max;
    this.dropping = false;
    this.back = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, Asset.PitBack).setOrigin(0).setTint(0x2c2a4a);
    this.light = this.add
      .image(GAME_WIDTH / 2, GAME_HEIGHT, this.lightTexture())
      .setOrigin(0.5, 1);
    this.elfos = this.add.sprite(GAME_WIDTH / 2, FALL_Y, Asset.ElfosFalling);
    this.walls = [
      this.add.tileSprite(0, 0, WALL_WIDTH, GAME_HEIGHT, Asset.PitWall).setOrigin(0),
      this.add.tileSprite(GAME_WIDTH - WALL_WIDTH, 0, WALL_WIDTH, GAME_HEIGHT, Asset.PitWall).setOrigin(0).setFlipX(true),
    ];
    this.hit = new WallHit(this);
    this.tweens.add({ targets: this.light, scaleY: 1.12, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  override update(_time: number, delta: number): void {
    const seconds = delta / 1000;
    this.back.tilePositionY += BACK_SPEED * seconds;
    for (const wall of this.walls) wall.tilePositionY += WALL_SPEED * seconds;
    this.fallingFor += delta;
    this.lookAbout(delta);
    this.elfos.setFrame(this.gaze * FLAIL_FRAMES + this.flail());
    if (this.dropping) {
      this.elfos.angle += DEGREES_PER_SECOND * 4 * seconds * this.direction;
      return;
    }

    this.push *= Math.exp(-delta / PUSH_WEARS_OFF_MS);
    this.elfos.angle += Phaser.Math.Linear(DEGREES_PER_SECOND, SPIN_AFTER_HIT, this.push) * seconds * this.direction;
    this.elfos.x += Phaser.Math.Linear(DRIFT_SPEED, PUSH_SPEED, this.push) * seconds * this.direction;
    this.elfos.y = FALL_Y + BOB * Math.sin((this.fallingFor / BOB_MS) * Math.PI * 2);
    this.bumpIntoWalls();
  }

  /** Drops Elfos into the light, which then fills the screen. Calls back when all is white. */
  dropIntoLight(onWhite: () => void): void {
    this.dropping = true;
    this.tweens.killTweensOf(this.light);
    this.tweens.add({
      targets: this.elfos,
      x: GAME_WIDTH / 2,
      y: GAME_HEIGHT + 20,
      scale: 0.25,
      duration: DROP_MS,
      ease: 'Cubic.easeIn',
    });
    this.tweens.add({ targets: this.light, scaleY: 4, duration: DROP_MS, ease: 'Cubic.easeIn' });
    const camera = this.cameras.main;
    camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, onWhite);
    this.time.delayedCall(WHITE_AFTER_MS, () => camera.fadeOut(WHITE_MS, 255, 255, 255));
  }

  snapshot(): PitSnapshot {
    return {
      elfos: { x: this.elfos.x, y: this.elfos.y, angle: this.elfos.angle, flail: this.flail(), gaze: this.gaze },
      sparks: this.hit.sparksAlive,
      wallOffset: this.back.tilePositionY,
      gap: { left: WALL_WIDTH - LEDGE, right: GAME_WIDTH - WALL_WIDTH + LEDGE },
    };
  }

  private flail(): number {
    return Math.floor((this.fallingFor / 1000) * FLAIL_FPS) % FLAIL_FRAMES;
  }

  private lookAbout(delta: number): void {
    this.gazeFor -= delta;
    if (this.gazeFor > 0) return;
    this.gazeFor = Phaser.Math.RND.between(GAZE_MS.min, GAZE_MS.max);
    this.gaze = (this.gaze + Phaser.Math.RND.between(1, GAZES - 1)) % GAZES;
  }

  private bumpIntoWalls(): void {
    const left = WALL_WIDTH - LEDGE + REACH;
    const right = GAME_WIDTH - left;
    if (this.elfos.x > left && this.elfos.x < right) return;

    const atLeft = this.elfos.x <= left;
    this.elfos.x = atLeft ? left : right;
    this.direction = atLeft ? 1 : -1;
    this.push = 1;
    this.hit.show(atLeft ? left - REACH : right + REACH, this.elfos.y, this.direction);
    playBump(this);
    this.cameras.main.shake(90, 0.004);
  }

  private lightTexture(): string {
    if (this.textures.exists(LIGHT_TEXTURE)) return LIGHT_TEXTURE;
    const canvas = this.textures.createCanvas(LIGHT_TEXTURE, GAME_WIDTH, LIGHT_HEIGHT);
    if (canvas === null) throw new Error('cannot create the texture of the light');
    const steps = ['#3d3a78', '#7a6fb0', '#c9b6e0', '#fff3c4', '#ffffff'];
    const { context } = canvas;
    for (let y = 0; y < LIGHT_HEIGHT; y += 2) {
      for (let x = 0; x < GAME_WIDTH; x += 2) {
        const sideways = Math.abs(x - GAME_WIDTH / 2) / (GAME_WIDTH / 2);
        const glow = (y / LIGHT_HEIGHT) ** 1.3 * (1 - 0.45 * sideways ** 2);
        const threshold = (BAYER[(y / 2) % 4][(x / 2) % 4] + 0.5) / 16;
        const step = Math.floor(glow * steps.length + threshold) - 1;
        if (step < 0) continue;
        context.fillStyle = steps[Math.min(step, steps.length - 1)];
        context.fillRect(x, y, 2, 2);
      }
    }
    canvas.refresh();
    return LIGHT_TEXTURE;
  }
}
