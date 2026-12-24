import * as Phaser from 'phaser';
import { isBeingLeft } from '../scenes/open';
import { GAME_WIDTH } from '../view';
import { KeyName, onKey, onRelease } from './onKey';

/** So long the key or the mouse is held before the whole scene is skipped, and before the bar shows that something is going on. */
const HOLD_MS = 800;
const SHOWS_MS = 150;
/** Under the hint in the top right corner. */
const BAR = { right: GAME_WIDTH - 8, y: 24, width: 120, height: 4, depth: 3 };

/** In the pictures of the story: Space, Enter or a click goes on, and held it skips all of them. */
export class TapOrHold {
  /** Null while nothing is held. */
  private heldFor: number | null = null;
  private readonly bar: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene, private readonly does: { tap: () => void; hold: () => void }) {
    this.bar = scene.add.rectangle(BAR.right, BAR.y, 0, BAR.height, 0xffd23f).setOrigin(1, 0).setDepth(BAR.depth).setScrollFactor(0);
    const begin = (): void => {
      if (!isBeingLeft(scene)) this.heldFor = 0;
    };
    const cancel = (): void => this.letGo();
    const end = (): void => {
      // What was pressed before the scene, or under the pause, is none of its business
      if (this.heldFor === null) return;
      this.letGo();
      this.does.tap();
    };
    onKey(scene, [KeyName.Space, KeyName.Enter], begin);
    onRelease(scene, [KeyName.Space, KeyName.Enter], end);
    scene.input.on(Phaser.Input.Events.POINTER_DOWN, begin);
    scene.input.on(Phaser.Input.Events.POINTER_UP, end);
    scene.events.on(Phaser.Scenes.Events.PAUSE, cancel);
    scene.game.events.on(Phaser.Core.Events.BLUR, cancel);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off(Phaser.Scenes.Events.PAUSE, cancel);
      scene.game.events.off(Phaser.Core.Events.BLUR, cancel);
    });
  }

  update(ms: number): void {
    if (this.heldFor === null) return;
    this.heldFor += ms;
    this.bar.width = this.heldFor < SHOWS_MS ? 0 : Math.round(BAR.width * Math.min(1, this.heldFor / HOLD_MS));
    // It grows to the left, from where the hint ends
    this.bar.setOrigin(1, 0);
    if (this.heldFor < HOLD_MS) return;
    this.letGo();
    this.does.hold();
  }

  private letGo(): void {
    this.heldFor = null;
    this.bar.width = 0;
  }
}
