import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { Checkpoint, reach } from '../save';
import { playBump, playEffect } from '../sound/effects';
import { playMusic } from '../sound/music';
import { onLanguageChange, texts } from '../text/language';
import { holdKeys, KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { BIG_WALK, BigElfos, createBigWalk } from './elfosBig';
import { SceneKey } from './keys';

const LEVEL_WIDTH = 1120;
/** Where the feet of Elfos may go: the floor has depth. */
const FLOOR = { left: 50, right: 1080, far: 196, near: 340 };
/** The door in the far wall. Elfos goes up to it by himself once he is near. */
const DOOR = { x: 1010, near: 940 };
const TO_DOOR_MS = 900;
const FAR_SCALE = 0.72;
const LANDING = { x: 170, y: 300 };
const FALL_MS = 1000;
const LIE_MS = 1100;
const SIT_MS = 900;
const SPEED = { x: 130, y: 70 };
/** So near to the pointer Elfos has come to it. */
const NEAR = 6;
const DUST = 10;

export enum LandingPhase {
  Falling = 'falling',
  Lying = 'lying',
  Sitting = 'sitting',
  Walking = 'walking',
  Leaving = 'leaving',
}

export interface LandingSnapshot {
  phase: LandingPhase;
  x: number;
  y: number;
}

/** The bottom of the pit: Elfos comes down hard, and walks out of a cold cave into a building; the floor has depth. */
export class LandingScene extends Phaser.Scene {
  private phase = LandingPhase.Falling;
  private left = 0;
  private falling!: Phaser.GameObjects.Sprite;
  private elfos!: Phaser.GameObjects.Sprite;
  private shadow!: Phaser.GameObjects.Ellipse;
  private hint!: Phaser.GameObjects.Text;
  private held!: Record<'left' | 'right' | 'up' | 'down', () => boolean>;

  constructor() {
    super(SceneKey.Landing);
  }

  snapshot(): LandingSnapshot {
    return { phase: this.phase, x: this.elfos.x, y: this.elfos.y };
  }

  create(): void {
    reach(Checkpoint.Landing);
    this.phase = LandingPhase.Falling;
    this.cameras.main.setBounds(0, 0, LEVEL_WIDTH, GAME_HEIGHT).fadeIn(700, 255, 255, 255);
    playMusic(this, Asset.WonderlandMusic);
    createBigWalk(this);

    this.add.image(0, 0, Asset.Landing).setOrigin(0);
    this.shadow = this.add.ellipse(LANDING.x, LANDING.y, 70, 12, 0x000000, 0.35).setScale(0.2);
    this.elfos = this.add.sprite(LANDING.x, LANDING.y, Asset.ElfosBig, BigElfos.Lie).setOrigin(0.5, 1).setVisible(false);
    this.falling = this.add.sprite(LANDING.x, -80, Asset.ElfosFalling);
    this.tweens.add({ targets: this.falling, y: LANDING.y - 40, angle: 560, duration: FALL_MS, ease: 'Quad.easeIn', onComplete: () => this.land() });
    this.tweens.add({ targets: this.shadow, scale: 1, duration: FALL_MS, ease: 'Quad.easeIn' });
    this.hint = this.add.text(GAME_WIDTH / 2, 344, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(0.5).setStroke(Colour.Night, 4).setScrollFactor(0);
    onLanguageChange(this, () => this.showHint());

    this.held = {
      left: holdKeys(this, [KeyName.Left, KeyName.A]),
      right: holdKeys(this, [KeyName.Right, KeyName.D]),
      up: holdKeys(this, [KeyName.Up, KeyName.W]),
      down: holdKeys(this, [KeyName.Down, KeyName.S]),
    };
    onKey(this, KeyName.Escape, () => this.scene.start(SceneKey.Menu));
  }

  override update(_time: number, delta: number): void {
    if (this.phase === LandingPhase.Walking) {
      this.walk(delta / 1000);
      return;
    }
    if (this.phase !== LandingPhase.Lying && this.phase !== LandingPhase.Sitting) return;
    this.left -= delta;
    if (this.left > 0) return;
    if (this.phase === LandingPhase.Lying) {
      this.phase = LandingPhase.Sitting;
      this.left = SIT_MS;
      this.elfos.setFrame(BigElfos.Sit);
    } else {
      this.phase = LandingPhase.Walking;
      this.elfos.setFrame(BigElfos.Stand);
      this.cameras.main.startFollow(this.elfos, true, 0.1, 0.1);
      this.showHint();
    }
  }

  private showHint(): void {
    this.hint.setText(this.phase === LandingPhase.Walking ? texts().landingHint : '');
  }

  private land(): void {
    this.phase = LandingPhase.Lying;
    this.left = LIE_MS;
    this.falling.destroy();
    this.elfos.setVisible(true).setScale(1.25, 0.6);
    this.tweens.add({ targets: this.elfos, scaleX: 1, scaleY: 1, duration: 260, ease: 'Back.easeOut' });
    this.cameras.main.shake(260, 0.014);
    playBump(this);
    playEffect(this, Asset.Clank);
    for (let i = 0; i < DUST; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const puff = this.add.rectangle(LANDING.x + side * 30, LANDING.y - 4, 8, 8, 0xbfe6ff);
      this.tweens.add({
        targets: puff,
        x: puff.x + side * Phaser.Math.RND.between(20, 70),
        y: puff.y - Phaser.Math.RND.between(4, 30),
        scale: 0.2,
        alpha: 0,
        duration: Phaser.Math.RND.between(350, 650),
        ease: 'Quad.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
  }

  private walk(seconds: number): void {
    const pointer = this.input.activePointer;
    let x = Number(this.held.right()) - Number(this.held.left());
    let y = Number(this.held.down()) - Number(this.held.up());
    if (x === 0 && y === 0 && pointer.isDown) {
      const to = pointer.positionToCamera(this.cameras.main);
      if ('x' in to) {
        x = Math.abs(to.x - this.elfos.x) > NEAR ? Math.sign(to.x - this.elfos.x) : 0;
        y = Math.abs(to.y - this.elfos.y) > NEAR ? Math.sign(to.y - this.elfos.y) : 0;
      }
    }
    if (x === 0 && y === 0) {
      this.elfos.stop();
      this.elfos.setFrame(BigElfos.Stand);
      return;
    }
    this.elfos.play(BIG_WALK, true);
    if (x !== 0) this.elfos.setFlipX(x < 0);
    this.elfos.y = Phaser.Math.Clamp(this.elfos.y + y * SPEED.y * seconds, FLOOR.far, FLOOR.near);
    this.elfos.x = Phaser.Math.Clamp(this.elfos.x + x * SPEED.x * seconds, FLOOR.left, FLOOR.right);
    this.stand();
    if (this.elfos.x >= DOOR.near) this.leave();
  }

  /** Further off he is smaller. */
  private stand(): void {
    const scale = Phaser.Math.Linear(FAR_SCALE, 1, (this.elfos.y - FLOOR.far) / (LANDING.y - FLOOR.far));
    this.elfos.setScale(scale);
    this.shadow.setPosition(this.elfos.x, this.elfos.y).setScale(scale);
  }

  private leave(): void {
    this.phase = LandingPhase.Leaving;
    this.elfos.play(BIG_WALK, true);
    this.tweens.add({ targets: this.elfos, x: DOOR.x, y: FLOOR.far, duration: TO_DOOR_MS, onUpdate: () => this.stand() });
    this.showHint();
    const camera = this.cameras.main;
    camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(SceneKey.Door));
    camera.fadeOut(TO_DOOR_MS);
  }
}
