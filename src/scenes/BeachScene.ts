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
import { raftTexture } from './riverTextures';
import { SCALE, SOLES, STILL, Walker } from './Walker';

const LEVEL_WIDTH = 960;
const FLOOR = { left: 110, right: 930, far: 236, near: 344, full: 300 };
/** Here the path goes on into the wood. */
const WOOD = { x: 900, out: 1000 };
const INTO_WOOD_MS = 900;
/** The door is washed ashore, and he jumps off. */
const ASHORE = { from: -60, x: 34, y: 262, ms: 1100 };
const JUMP = { x: 160, y: 296, up: 60, ms: 520 };

export enum BeachPhase {
  Coming = 'coming',
  Walking = 'walking',
  Leaving = 'leaving',
}

export interface BeachSnapshot {
  phase: BeachPhase;
  x: number;
  y: number;
}

/** Behind the river: a beach, and a path along the wood. */
export class BeachScene extends Phaser.Scene {
  private phase = BeachPhase.Coming;
  private elfos!: Phaser.GameObjects.Sprite;
  private shadow!: Phaser.GameObjects.Ellipse;
  private health!: HealthBar;
  private hint!: Phaser.GameObjects.Text;
  private walker!: Walker;

  constructor() {
    super(SceneKey.Beach);
  }

  snapshot(): BeachSnapshot {
    return { phase: this.phase, x: this.elfos.x, y: this.elfos.y };
  }

  /** For the session. */
  keepState(): object | null {
    const { x, y } = this.elfos;
    return this.phase === BeachPhase.Walking ? { x, y } : null;
  }

  create(): void {
    reach(Checkpoint.Beach);
    this.phase = BeachPhase.Coming;
    this.cameras.main.setBounds(0, 0, LEVEL_WIDTH, GAME_HEIGHT).fadeIn(700, 255, 240, 180);
    playMusic(this, Asset.WonderlandMusic);

    this.add.image(0, 0, Asset.Beach).setOrigin(0);
    const raft = this.add.image(ASHORE.from, ASHORE.y, raftTexture(this)).setScale(2).setAngle(68);
    this.shadow = this.add.ellipse(0, 0, 60, 12, 0x000000, 0.35).setVisible(false);
    this.elfos = this.add.sprite(ASHORE.from, ASHORE.y, Asset.Elfos, STILL[Walk.Right]).setOrigin(0.5, SOLES).setScale(SCALE.far);
    this.tweens.add({ targets: [raft, this.elfos], x: ASHORE.x, duration: ASHORE.ms, ease: 'Quad.easeOut', onComplete: () => this.jumpOff() });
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
    this.stand(x, y);
  }

  override update(_time: number, delta: number): void {
    if (this.phase !== BeachPhase.Walking) return;
    this.walker.step(delta / 1000);
    if (this.elfos.x >= WOOD.x) this.leave();
  }

  private showHint(): void {
    this.hint.setText(this.phase === BeachPhase.Walking ? texts().landingHint : '');
  }

  private jumpOff(): void {
    playBump(this);
    playEffect(this, Asset.Hop);
    this.elfos.setFrame('jump_right/0');
    this.tweens.add({ targets: this.elfos, x: JUMP.x, duration: JUMP.ms });
    this.tweens.chain({
      targets: this.elfos,
      tweens: [
        { y: ASHORE.y - JUMP.up, duration: JUMP.ms / 2, ease: 'Quad.easeOut' },
        { y: JUMP.y, duration: JUMP.ms / 2, ease: 'Quad.easeIn', onComplete: () => this.land() },
      ],
    });
  }

  private land(): void {
    playBump(this);
    this.stand(JUMP.x, JUMP.y);
  }

  private stand(x: number, y: number): void {
    this.phase = BeachPhase.Walking;
    this.elfos.setPosition(x, y);
    this.shadow.setVisible(true);
    this.walker.stand();
    this.health.setVisible(true);
    this.cameras.main.startFollow(this.elfos, true, 0.1, 0.1);
    this.showHint();
  }

  private leave(): void {
    this.phase = BeachPhase.Leaving;
    this.walker.go(Walk.Right);
    this.tweens.add({ targets: this.elfos, x: WOOD.out, duration: INTO_WOOD_MS, onUpdate: () => this.walker.stand() });
    this.showHint();
    fadeTo(this, SceneKey.Wood, { ms: INTO_WOOD_MS });
  }
}
