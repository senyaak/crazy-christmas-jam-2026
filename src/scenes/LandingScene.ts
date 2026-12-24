import * as Phaser from 'phaser';
import { Asset, Walk } from '../assets';
import { Checkpoint, fullHp, reach } from '../save';
import { playBump, playEffect } from '../sound/effects';
import { playMusic } from '../sound/music';
import { onLanguageChange, texts } from '../text/language';
import { HealthBar } from '../ui/HealthBar';
import { KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { restore } from '../session';
import { SceneKey } from './keys';
import { fadeTo, pause } from './open';
import { SCALE, SOLES, STILL, Walker } from './Walker';

const LEVEL_WIDTH = 1120;
/** Where the feet of Elfos may go: the floor has depth. */
const FLOOR = { left: 50, right: 1080, far: 196, near: 340, full: 300 };
/** The door in the far wall. Elfos goes up to it by himself once he is near. */
const DOOR = { x: 1010, near: 940 };
const TO_DOOR_MS = 900;
/** So much of the standing picture is left when he sits: all but the legs. */
const SITTING_ROWS = 26;
const LANDING = { x: 170, y: 300 };
const FALL_MS = 1000;
const LIE_MS = 1100;
const SIT_MS = 900;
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
  private health!: HealthBar;
  private hint!: Phaser.GameObjects.Text;
  private walker!: Walker;

  constructor() {
    super(SceneKey.Landing);
  }

  snapshot(): LandingSnapshot {
    return { phase: this.phase, x: this.elfos.x, y: this.elfos.y };
  }

  /** For the session. */
  keepState(): object | null {
    const { x, y } = this.elfos;
    return this.phase === LandingPhase.Walking ? { x, y } : null;
  }

  create(): void {
    reach(Checkpoint.Landing);
    this.phase = LandingPhase.Falling;
    this.cameras.main.setBounds(0, 0, LEVEL_WIDTH, GAME_HEIGHT).fadeIn(700, 255, 255, 255);
    playMusic(this, Asset.WonderlandMusic);

    this.add.image(0, 0, Asset.Landing).setOrigin(0);
    this.shadow = this.add.ellipse(LANDING.x, LANDING.y, 60, 12, 0x000000, 0.35).setScale(0.2);
    this.elfos = this.add.sprite(LANDING.x, LANDING.y, Asset.Elfos, 'lie/0').setOrigin(0.5, SOLES).setVisible(false);
    this.falling = this.add.sprite(LANDING.x, -80, Asset.Elfos, 'cheer/0').setScale(SCALE.near);
    this.tweens.add({ targets: this.falling, y: LANDING.y - 40, angle: 560, duration: FALL_MS, ease: 'Quad.easeIn', onComplete: () => this.land() });
    this.tweens.add({ targets: this.shadow, scale: 1, duration: FALL_MS, ease: 'Quad.easeIn' });
    this.health = new HealthBar(this, fullHp()).setVisible(false);
    this.hint = this.add.text(GAME_WIDTH / 2, 344, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(0.5).setStroke(Colour.Night, 4).setScrollFactor(0);
    onLanguageChange(this, () => this.showHint());

    this.walker = new Walker(this, this.elfos, this.shadow, FLOOR);
    onKey(this, KeyName.Escape, () => pause(this));
    const kept = { x: 0, y: 0 };
    if (restore(this, kept)) this.walkOn(kept);
  }

  /** He has been on his feet already. */
  private walkOn({ x, y }: { x: number; y: number }): void {
    this.tweens.killAll();
    this.falling.destroy();
    this.shadow.setScale(1);
    this.elfos.setVisible(true).setPosition(x, y);
    this.stand();
  }

  override update(_time: number, delta: number): void {
    if (this.phase === LandingPhase.Walking) {
      this.walker.step(delta / 1000);
      if (this.elfos.x >= DOOR.near) this.leave();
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
      this.stand();
    }
  }

  private stand(): void {
    this.phase = LandingPhase.Walking;
    this.elfos.setCrop().setOrigin(0.5, SOLES);
    this.walker.stand();
    this.health.setVisible(true);
    this.cameras.main.startFollow(this.elfos, true, 0.1, 0.1);
    this.showHint();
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

  private leave(): void {
    this.phase = LandingPhase.Leaving;
    this.walker.go(Walk.Right);
    this.tweens.add({ targets: this.elfos, x: DOOR.x, y: FLOOR.far, duration: TO_DOOR_MS, onUpdate: () => this.walker.stand() });
    this.showHint();
    fadeTo(this, SceneKey.Door, { ms: TO_DOOR_MS });
  }
}
