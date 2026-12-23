import * as Phaser from 'phaser';
import { KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';

const FADE_IN_MS = 700;

/** Stands in the place of the game until there is one. */
export class PlayScene extends Phaser.Scene {
  constructor() {
    super(SceneKey.Play);
  }

  create(): void {
    this.cameras.main.setBackgroundColor(Colour.Night).fadeIn(FADE_IN_MS, 255, 255, 255);
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'You are playing', textStyle(FontSize.Normal, Colour.Text))
      .setOrigin(0.5);
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 24, 'Esc: back to the menu', textStyle(FontSize.Small, Colour.Muted))
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on(Phaser.Input.Events.POINTER_UP, () => this.scene.start(SceneKey.Menu));
    onKey(this, KeyName.Escape, () => this.scene.start(SceneKey.Menu));
  }
}
