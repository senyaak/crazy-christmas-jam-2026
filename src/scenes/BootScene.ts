import * as Phaser from 'phaser';
import { reportFailure } from '../failures';
import { Milestone, milestones } from '../milestones';

/** Placeholder first scene: proves that the engine runs. The game replaces its contents. */
export class BootScene extends Phaser.Scene {
  static readonly KEY = 'Boot';

  constructor() {
    super(BootScene.KEY);
  }

  preload(): void {
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      reportFailure(`loading ${file.key}`, `cannot load ${String(file.url)}`);
    });
  }

  create(): void {
    const { width, height } = this.scale;
    const title = this.add
      .text(width / 2, height / 2, 'Crazy Christmas Jam 2026', { fontFamily: 'sans-serif', fontSize: 56 })
      .setOrigin(0.5);
    this.tweens.add({ targets: title, scale: 1.1, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    milestones.emit(Milestone.Ready, undefined);
  }
}
