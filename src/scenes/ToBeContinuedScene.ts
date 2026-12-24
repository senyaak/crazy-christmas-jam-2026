import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { playMusic } from '../sound/music';
import { onLanguageChange, texts } from '../text/language';
import { CreditRoll } from '../ui/CreditRoll';
import { KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';
import { open } from './open';

const ROLL = { top: 26, bottom: GAME_HEIGHT, from: GAME_HEIGHT / 2 - 16, waits: 3000, title: (): string => texts().toBeContinued.title };
const FLAKES = { count: 70, slow: 14, fast: 40, sways: 8 };

/** The end of the game: the credits go up while it snows. */
export class ToBeContinuedScene extends Phaser.Scene {
  private roll!: CreditRoll;
  private hint!: Phaser.GameObjects.Text;
  private flakes: { flake: Phaser.GameObjects.Rectangle; x: number; speed: number }[] = [];

  constructor() {
    super(SceneKey.ToBeContinued);
  }

  create(): void {
    this.cameras.main.setBackgroundColor(Colour.Night).fadeIn(900, 255, 240, 180);
    playMusic(this, Asset.EndMusic);
    const { RND } = Phaser.Math;
    this.flakes = Array.from({ length: FLAKES.count }, () => {
      const speed = RND.between(FLAKES.slow, FLAKES.fast);
      const x = RND.between(0, GAME_WIDTH);
      const size = speed > 30 ? 2 : 1;
      return { flake: this.add.rectangle(x, RND.between(0, GAME_HEIGHT), size, size, 0xffffff, speed / 60), x, speed };
    });
    this.roll = new CreditRoll(this, ROLL);
    this.hint = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 24, '', textStyle(FontSize.Small, Colour.Muted)).setOrigin(0.5).setVisible(false);
    const show = (): void => {
      this.hint.setText(texts().toBeContinued.hint);
    };
    show();
    onLanguageChange(this, show);
    const leave = (): void => {
      open(this, SceneKey.Menu);
    };
    // Before the end Space and the mouse only make it faster
    const leaveAtTheEnd = (): void => {
      if (this.hint.visible) leave();
    };
    onKey(this, KeyName.Escape, leave);
    onKey(this, [KeyName.Space, KeyName.Enter], leaveAtTheEnd);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, leaveAtTheEnd);
  }

  override update(time: number, delta: number): void {
    this.roll.update(delta);
    this.hint.setVisible(this.roll.isOver);
    for (const { flake, x, speed } of this.flakes) {
      flake.y = (flake.y + (speed * delta) / 1000) % GAME_HEIGHT;
      flake.x = Math.round(x + Math.sin(time / 1400 + speed) * FLAKES.sways);
    }
  }
}
