import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { playMusic } from '../sound/music';
import { onLanguageChange, texts } from '../text/language';
import { KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';
import { open } from './open';

/** The end of the game. */
export class ToBeContinuedScene extends Phaser.Scene {
  constructor() {
    super(SceneKey.ToBeContinued);
  }

  create(): void {
    this.cameras.main.fadeIn(900, 255, 240, 180);
    playMusic(this, Asset.EndMusic);
    const title = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20, '', textStyle(FontSize.Normal, Colour.Selected)).setOrigin(0.5);
    const hint = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 20, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(0.5);
    const show = (): void => {
      title.setText(texts().toBeContinued.title);
      hint.setText(texts().toBeContinued.hint);
    };
    show();
    onLanguageChange(this, show);
    const leave = (): void => {
      open(this, SceneKey.Menu);
    };
    onKey(this, [KeyName.Space, KeyName.Enter, KeyName.Escape], leave);
    this.input.on(Phaser.Input.Events.POINTER_UP, leave);
  }
}
