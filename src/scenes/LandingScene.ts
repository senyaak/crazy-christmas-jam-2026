import * as Phaser from 'phaser';
import { Asset, Walk } from '../assets';
import { FULL_HP } from '../health';
import { Checkpoint, reach } from '../save';
import { playBump, playEffect } from '../sound/effects';
import { playMusic } from '../sound/music';
import { onLanguageChange, texts } from '../text/language';
import { HealthBar } from '../ui/HealthBar';
import { holdKeys, KeyName, onKey } from '../ui/onKey';
import { showStage } from '../ui/StageTitle';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';
import { fadeTo, pause } from './open';

const LEVEL_WIDTH = 1120;
/** Where the feet of Elfos may go: the floor has depth. */
const FLOOR = { left: 50, right: 1080, far: 196, near: 340 };
/** The door in the far wall. Elfos goes up to it by himself once he is near. */
const DOOR = { x: 1010, near: 940 };
const TO_DOOR_MS = 900;
/** The Elfos of the cellar, as big as there; further off he is smaller. */
const SCALE = { far: 2.2, near: 3 };
/** Where his soles are in a frame. */
const SOLES = 30 / 32;
/** So much of the standing picture is left when he sits: all but the legs. */
const SITTING_ROWS = 26;
/** He goes faster than in the cellar, so his legs do too. */
const STEPS = 1.7;
/** Standing still, the way he went last. */
const STILL: Record<Walk, string> = { [Walk.Down]: 'down/1', [Walk.Left]: 'left/1', [Walk.Right]: 'right/1', [Walk.Up]: 'up/1' };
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
  private facing = Walk.Down;
  private falling!: Phaser.GameObjects.Sprite;
  private elfos!: Phaser.GameObjects.Sprite;
  private shadow!: Phaser.GameObjects.Ellipse;
  private health!: HealthBar;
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
    this.facing = Walk.Down;
    this.cameras.main.setBounds(0, 0, LEVEL_WIDTH, GAME_HEIGHT).fadeIn(700, 255, 255, 255);
    playMusic(this, Asset.WonderlandMusic);

    this.add.image(0, 0, Asset.Landing).setOrigin(0);
    this.shadow = this.add.ellipse(LANDING.x, LANDING.y, 60, 12, 0x000000, 0.35).setScale(0.2);
    this.elfos = this.add.sprite(LANDING.x, LANDING.y, Asset.Elfos, 'lie/0').setOrigin(0.5, SOLES).setVisible(false);
    this.falling = this.add.sprite(LANDING.x, -80, Asset.Elfos, 'cheer/0').setScale(SCALE.near);
    this.tweens.add({ targets: this.falling, y: LANDING.y - 40, angle: 560, duration: FALL_MS, ease: 'Quad.easeIn', onComplete: () => this.land() });
    this.tweens.add({ targets: this.shadow, scale: 1, duration: FALL_MS, ease: 'Quad.easeIn' });
    this.health = new HealthBar(this, FULL_HP).setVisible(false);
    this.hint = this.add.text(GAME_WIDTH / 2, 344, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(0.5).setStroke(Colour.Night, 4).setScrollFactor(0);
    onLanguageChange(this, () => this.showHint());

    this.held = {
      left: holdKeys(this, [KeyName.Left, KeyName.A]),
      right: holdKeys(this, [KeyName.Right, KeyName.D]),
      up: holdKeys(this, [KeyName.Up, KeyName.W]),
      down: holdKeys(this, [KeyName.Down, KeyName.S]),
    };
    onKey(this, KeyName.Escape, () => pause(this));
    showStage(this, 2, 1);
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
      this.elfos.setFrame(STILL[Walk.Down]).setCrop(0, 0, 32, SITTING_ROWS).setOrigin(0.5, SITTING_ROWS / 32);
    } else {
      this.phase = LandingPhase.Walking;
      this.elfos.setCrop().setOrigin(0.5, SOLES);
      this.health.setVisible(true);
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
    this.elfos.setVisible(true).setScale(SCALE.near * 1.25, SCALE.near * 0.6);
    this.tweens.add({ targets: this.elfos, scaleX: SCALE.near, scaleY: SCALE.near, duration: 260, ease: 'Back.easeOut' });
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
      this.elfos.setFrame(STILL[this.facing]);
      return;
    }
    if (x !== 0) this.go(x < 0 ? Walk.Left : Walk.Right);
    else this.go(y < 0 ? Walk.Up : Walk.Down);
    this.elfos.y = Phaser.Math.Clamp(this.elfos.y + y * SPEED.y * seconds, FLOOR.far, FLOOR.near);
    this.elfos.x = Phaser.Math.Clamp(this.elfos.x + x * SPEED.x * seconds, FLOOR.left, FLOOR.right);
    this.stand();
    if (this.elfos.x >= DOOR.near) this.leave();
  }

  private go(way: Walk): void {
    this.facing = way;
    this.elfos.play(way, true);
    this.elfos.anims.timeScale = STEPS;
  }

  private stand(): void {
    const scale = Phaser.Math.Linear(SCALE.far, SCALE.near, (this.elfos.y - FLOOR.far) / (LANDING.y - FLOOR.far));
    this.elfos.setScale(scale);
    this.shadow.setPosition(this.elfos.x, this.elfos.y).setScale(scale / SCALE.near);
  }

  private leave(): void {
    this.phase = LandingPhase.Leaving;
    this.go(Walk.Right);
    this.tweens.add({ targets: this.elfos, x: DOOR.x, y: FLOOR.far, duration: TO_DOOR_MS, onUpdate: () => this.stand() });
    this.showHint();
    fadeTo(this, SceneKey.Door, { ms: TO_DOOR_MS });
  }
}
