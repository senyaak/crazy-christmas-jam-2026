import * as Phaser from 'phaser';
import { setVolume, volume } from '../sound/settings';

const STEPS = 10;
const BAR = { width: 5, gap: 2, lowest: 5, highest: 23 };
const PITCH = BAR.width + BAR.gap;
export const VOLUME_BAR = { width: STEPS * PITCH, height: 26 };

/** Ten rising bars: a click on one, or a drag, sets how loud everything is. The left end is silence. */
export class VolumeBar {
  private readonly bars: Phaser.GameObjects.Rectangle[];
  private readonly area: Phaser.GameObjects.Rectangle;

  constructor(private readonly scene: Phaser.Scene) {
    this.area = scene.add.rectangle(0, 0, VOLUME_BAR.width + PITCH * 2, VOLUME_BAR.height, 0x05060a, 0.45).setOrigin(0).setInteractive({ useHandCursor: true });
    this.bars = Array.from({ length: STEPS }, (_, i) =>
      scene.add.rectangle(0, 0, BAR.width, Math.round(Phaser.Math.Linear(BAR.lowest, BAR.highest, i / (STEPS - 1))), 0xffffff).setOrigin(0, 1));
    const set = (pointer: Phaser.Input.Pointer): void => this.set(Math.ceil((pointer.x - this.area.x - PITCH) / PITCH));
    this.area.on(Phaser.Input.Events.POINTER_DOWN, set);
    this.area.on(Phaser.Input.Events.POINTER_MOVE, (pointer: Phaser.Input.Pointer) => {
      if (pointer.isDown) set(pointer);
    });
    this.show();
  }

  place(x: number, y: number): this {
    this.area.setPosition(x, y);
    this.bars.forEach((bar, i) => bar.setPosition(x + PITCH + i * PITCH, y + VOLUME_BAR.height - 2));
    return this;
  }

  setVisible(visible: boolean): void {
    for (const part of [this.area, ...this.bars]) part.setVisible(visible);
  }

  change(steps: number): void {
    this.set(Math.round(volume() * STEPS) + steps);
  }

  /** The middle of each step, for a click. */
  get steps(): { x: number; y: number }[] {
    return this.bars.map((bar) => ({ x: bar.x + BAR.width / 2, y: this.area.y + VOLUME_BAR.height / 2 }));
  }

  private set(step: number): void {
    setVolume(this.scene, Phaser.Math.Clamp(step, 0, STEPS) / STEPS);
    this.show();
  }

  private show(): void {
    const on = Math.round(volume() * STEPS);
    this.bars.forEach((bar, i) => bar.setFillStyle(i < on ? 0xffd23f : 0x4a4d70));
  }
}
