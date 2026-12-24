import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { playMusic } from '../sound/music';
import { onLanguageChange, texts } from '../text/language';
import { MenuItem } from '../text/texts';
import { CreditRoll } from '../ui/CreditRoll';
import { KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';
import { open } from './open';

const TOP = 26;
const FLAKES = { count: 70, slow: 14, fast: 40, sways: 8 };

/** The credits go up while it snows. */
export abstract class RollScene extends Phaser.Scene {
  private roll!: CreditRoll;
  private hint!: Phaser.GameObjects.Text;
  private back!: Phaser.GameObjects.Text;
  private flakes: { flake: Phaser.GameObjects.Rectangle; x: number; speed: number }[] = [];

  constructor(key: SceneKey, private readonly title: () => string, private readonly fades: { ms: number; red: number; green: number; blue: number }) {
    super(key);
  }

  create(): void {
    const { ms, red, green, blue } = this.fades;
    this.cameras.main.setBackgroundColor(Colour.Night).fadeIn(ms, red, green, blue);
    playMusic(this, Asset.CreditsMusic);
    const { RND } = Phaser.Math;
    this.flakes = Array.from({ length: FLAKES.count }, () => {
      const speed = RND.between(FLAKES.slow, FLAKES.fast);
      const x = RND.between(0, GAME_WIDTH);
      const size = speed > 30 ? 2 : 1;
      return { flake: this.add.rectangle(x, RND.between(0, GAME_HEIGHT), size, size, 0xffffff, speed / 60), x, speed };
    });
    this.roll = new CreditRoll(this, { top: TOP, bottom: GAME_HEIGHT, waits: 2500, title: this.title });
    this.hint = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 12, '', textStyle(FontSize.Small, Colour.Muted)).setOrigin(0.5).setVisible(false);
    const back = this.add.text(8, GAME_HEIGHT - 16, '', textStyle(FontSize.Small, Colour.Muted)).setInteractive({ useHandCursor: true });
    back.on(Phaser.Input.Events.POINTER_OVER, () => back.setColor(Colour.Selected)).on(Phaser.Input.Events.POINTER_OUT, () => back.setColor(Colour.Muted));
    this.back = back.setVisible(false);
    const show = (): void => {
      this.hint.setText(texts().toBeContinued.hint);
      back.setText(texts().menu.items[MenuItem.Back]);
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
    back.on(Phaser.Input.Events.POINTER_UP, leave);
    onKey(this, KeyName.Escape, leave);
    onKey(this, [KeyName.Space, KeyName.Enter], leaveAtTheEnd);
    // Only when the button is let go: the menu would take that for a click of its own. Held since before the end it was for the speed
    let pressedAtTheEnd = false;
    this.input.on(Phaser.Input.Events.POINTER_DOWN, () => {
      pressedAtTheEnd = this.hint.visible;
    });
    this.input.on(Phaser.Input.Events.POINTER_UP, () => {
      if (pressedAtTheEnd) leaveAtTheEnd();
    });
  }

  override update(time: number, delta: number): void {
    this.roll.update(delta);
    this.hint.setVisible(this.roll.isOver);
    this.back.setVisible(!this.roll.isWaiting);
    for (const { flake, x, speed } of this.flakes) {
      flake.y = (flake.y + (speed * delta) / 1000) % GAME_HEIGHT;
      flake.x = Math.round(x + Math.sin(time / 1400 + speed) * FLAKES.sways);
    }
  }
}
