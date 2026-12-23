import * as Phaser from 'phaser';
import { Walk } from '../assets';
import { holdKeys, KeyName } from '../ui/onKey';

/** Where the feet of Elfos may go: the floor has depth. */
export interface Floor {
  left: number;
  right: number;
  far: number;
  near: number;
  /** So far down he is as big as `SCALE.near`. */
  full: number;
}

/** The Elfos of the cellar, as big as there; further off he is smaller. */
export const SCALE = { far: 2.2, near: 3 };
/** Where his soles are in a frame. */
export const SOLES = 30 / 32;
/** He goes faster than in the cellar, so his legs do too. */
const STEPS = 1.7;
const SPEED = { x: 130, y: 70 };
/** So near to the pointer Elfos has come to it. */
const NEAR = 6;

/** Standing still, the way he went last. */
export const STILL: Record<Walk, string> = { [Walk.Down]: 'down/1', [Walk.Left]: 'left/1', [Walk.Right]: 'right/1', [Walk.Up]: 'up/1' };

/** Leads Elfos over a floor that has depth, with the keys or a held mouse button. */
export class Walker {
  private facing = Walk.Down;
  private readonly held: Record<'left' | 'right' | 'up' | 'down', () => boolean>;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly elfos: Phaser.GameObjects.Sprite,
    private readonly shadow: Phaser.GameObjects.Ellipse,
    private readonly floor: Floor,
  ) {
    this.held = {
      left: holdKeys(scene, [KeyName.Left, KeyName.A]),
      right: holdKeys(scene, [KeyName.Right, KeyName.D]),
      up: holdKeys(scene, [KeyName.Up, KeyName.W]),
      down: holdKeys(scene, [KeyName.Down, KeyName.S]),
    };
  }

  step(seconds: number): void {
    const { elfos, floor } = this;
    const pointer = this.scene.input.activePointer;
    let x = Number(this.held.right()) - Number(this.held.left());
    let y = Number(this.held.down()) - Number(this.held.up());
    if (x === 0 && y === 0 && pointer.isDown) {
      const to = pointer.positionToCamera(this.scene.cameras.main);
      if ('x' in to) {
        x = Math.abs(to.x - elfos.x) > NEAR ? Math.sign(to.x - elfos.x) : 0;
        y = Math.abs(to.y - elfos.y) > NEAR ? Math.sign(to.y - elfos.y) : 0;
      }
    }
    if (x === 0 && y === 0) {
      elfos.stop();
      elfos.setFrame(STILL[this.facing]);
      return;
    }
    if (x !== 0) this.go(x < 0 ? Walk.Left : Walk.Right);
    else this.go(y < 0 ? Walk.Up : Walk.Down);
    elfos.y = Phaser.Math.Clamp(elfos.y + y * SPEED.y * seconds, floor.far, floor.near);
    elfos.x = Phaser.Math.Clamp(elfos.x + x * SPEED.x * seconds, floor.left, floor.right);
    this.stand();
  }

  go(way: Walk): void {
    this.facing = way;
    this.elfos.play(way, true);
    this.elfos.anims.timeScale = STEPS;
  }

  /** Makes him as big as he is far. */
  stand(): void {
    const { far, full } = this.floor;
    const scale = Phaser.Math.Linear(SCALE.far, SCALE.near, (this.elfos.y - far) / (full - far));
    this.elfos.setScale(scale);
    this.shadow.setPosition(this.elfos.x, this.elfos.y).setScale(scale / SCALE.near);
  }
}
