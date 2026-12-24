import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { Checkpoint, reach } from '../save';
import { playMusic } from '../sound/music';
import { Stage } from '../stages';
import { onLanguageChange, texts } from '../text/language';
import { KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';
import { open, openThroughPit } from './open';

/** The keys of the game before do not skip the end. */
const LOCK_MS = 1500;

/** The cellar is done: Elfos falls down the pit of the menu. */
export class FallScene extends Phaser.Scene {
  private hint!: Phaser.GameObjects.Text;
  private lockedFor = 0;

  constructor() {
    super(SceneKey.Fall);
  }

  create(): void {
    reach(Checkpoint.Landing);
    this.lockedFor = LOCK_MS;
    this.scene.launch(SceneKey.Pit);
    this.scene.sendToBack(SceneKey.Pit);
    this.cameras.main.fadeIn(900, 255, 255, 255);
    playMusic(this, Asset.MenuMusic);
    // In English in every language, like the announcement of a stage
    this.add
      .text(GAME_WIDTH / 2, 90, `STAGE ${Stage.Cellar}\nCLEAR!`, { ...textStyle(FontSize.Title, Colour.Selected), align: 'center', lineSpacing: 10 })
      .setOrigin(0.5)
      .setShadow(3, 3, '#7a1f3d', 0);
    this.hint = this.add.text(GAME_WIDTH / 2, 160, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(0.5).setShadow(1, 1, '#000000', 0);
    this.showTexts();
    onLanguageChange(this, () => this.showTexts());
    onKey(this, [KeyName.Space, KeyName.Enter], () => this.goOn());
    onKey(this, KeyName.Escape, () => {
      if (this.lockedFor <= 0) open(this, SceneKey.Menu);
    });
    this.input.on(Phaser.Input.Events.POINTER_UP, () => this.goOn());
  }

  override update(_time: number, delta: number): void {
    if (this.lockedFor <= 0) return;
    this.lockedFor -= delta;
    if (this.lockedFor <= 0) this.showTexts();
  }

  private showTexts(): void {
    this.hint.setText(this.lockedFor > 0 ? '' : texts().fallHint);
  }

  /** Elfos reaches the bottom of the pit. */
  private goOn(): void {
    if (this.lockedFor <= 0) openThroughPit(this, SceneKey.Landing);
  }
}
