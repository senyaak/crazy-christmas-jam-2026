import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { readSave } from '../save';
import { playBump, playEffect } from '../sound/effects';
import { fadeOutMusic } from '../sound/music';
import { onLanguageChange, texts } from '../text/language';
import { KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_WIDTH, textStyle } from '../view';
import { continueAt } from './continueAt';
import { SceneKey } from './keys';
import { mugTexture } from './mugTexture';
import { open } from './open';

/** One pixel of Elfos. */
const PIXEL = 5;
const FEET = { x: GAME_WIDTH / 2 - 40, y: 268 };
/** Where his soles are in a frame, standing and lying. */
const SOLES = { standing: 30 / 32, lying: 28 / 32 };
/** The mug in his hand, from his feet. */
const IN_HAND = { x: 7 * PIXEL, y: -8 * PIXEL };
const LYING_X = FEET.x + 75;
const SWAY = { angle: 5, ms: 420 };
const STANDS_MS = 1700;
const TIPS_MS = 480;
const JUICE = 0x8e3fb8;
const DARK_JUICE = 0x5f2580;
const DROPS = 34;
/** The pixels of the lying Elfos that the juice has hit, in the frame. */
const STAINS: readonly (readonly [number, number])[] = [
  [11, 20], [12, 20], [12, 21], [13, 21], [15, 19], [16, 19], [16, 20], [14, 23], [20, 20], [21, 20], [21, 21], [24, 17], [25, 17], [25, 18], [26, 21], [23, 23],
];

/** Elfos raises a mug of plum juice once too often. */
export class GameOverScene extends Phaser.Scene {
  private over = false;
  private title!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;

  constructor() {
    super(SceneKey.GameOver);
  }

  create(): void {
    this.over = false;
    this.cameras.main.fadeIn(500);
    fadeOutMusic(this, 1200);

    this.add.ellipse(GAME_WIDTH / 2, FEET.y, 420, 70, 0x1a2350);
    this.add.ellipse(GAME_WIDTH / 2, FEET.y, 330, 48, 0x27336b);
    this.title = this.add
      .text(GAME_WIDTH / 2, 60, '', textStyle(FontSize.Title, Colour.Bad))
      .setOrigin(0.5)
      .setShadow(3, 3, '#000000', 0)
      .setVisible(false);
    this.hint = this.add.text(GAME_WIDTH / 2, 330, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(0.5).setVisible(false);
    const write = (): void => {
      this.title.setText(texts().gameOver.title);
      this.hint.setText(texts().gameOver.hint);
    };
    write();
    onLanguageChange(this, write);

    const elfos = this.add.sprite(0, 0, Asset.Elfos, 'down/1').setOrigin(0.5, SOLES.standing).setScale(PIXEL);
    const mug = this.add.image(IN_HAND.x, IN_HAND.y, mugTexture(this, true)).setScale(PIXEL);
    const body = this.add.container(FEET.x, FEET.y, [elfos, mug]).setAngle(-SWAY.angle);
    this.tweens.add({ targets: body, angle: SWAY.angle, duration: SWAY.ms, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
    this.time.delayedCall(STANDS_MS, () => this.tip(body));

    onKey(this, [KeyName.Space, KeyName.Enter], () => this.again());
    this.input.on(Phaser.Input.Events.POINTER_UP, () => this.again());
    onKey(this, KeyName.Escape, () => open(this, SceneKey.Menu));
  }

  private tip(body: Phaser.GameObjects.Container): void {
    this.tweens.killTweensOf(body);
    playEffect(this, Asset.Fall);
    this.tweens.add({ targets: body, angle: 90, duration: TIPS_MS, ease: 'Quad.easeIn', onComplete: () => this.spill(body) });
  }

  private spill(body: Phaser.GameObjects.Container): void {
    body.destroy();
    playBump(this);
    playEffect(this, Asset.Splash);
    this.cameras.main.shake(220, 0.012);

    const puddle = [this.add.ellipse(LYING_X, FEET.y + 4, 210, 34, DARK_JUICE), this.add.ellipse(LYING_X, FEET.y + 4, 190, 26, JUICE)];
    for (const pool of puddle) pool.setScale(0.2);
    this.tweens.add({ targets: puddle, scale: 1, duration: 900, ease: 'Quad.easeOut' });

    const elfos = this.add.sprite(LYING_X, FEET.y, Asset.Elfos, 'lie/0').setOrigin(0.5, SOLES.lying).setScale(PIXEL);
    for (const [x, y] of STAINS) this.add.rectangle(elfos.x + (x - 16) * PIXEL, elfos.y + (y - 28) * PIXEL, PIXEL, PIXEL, JUICE).setOrigin(0);
    this.dropMug();
    for (let i = 0; i < DROPS; i++) this.drop();

    this.title.setVisible(true).setY(-30);
    this.tweens.add({ targets: this.title, y: 60, delay: 500, duration: 700, ease: 'Bounce.easeOut' });
    this.time.delayedCall(900, () => {
      playEffect(this, Asset.Bad);
      this.hint.setVisible(true);
      this.over = true;
    });
  }

  /** Empty now, it bounces off and rolls to a stop. */
  private dropMug(): void {
    const mug = this.add.image(LYING_X + 40, FEET.y - 40, mugTexture(this, false)).setScale(PIXEL);
    this.tweens.add({ targets: mug, x: LYING_X + 125, duration: 800, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: mug, angle: 630, duration: 800, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: mug, y: FEET.y - 10, duration: 800, ease: 'Bounce.easeOut' });
  }

  private drop(): void {
    const { RND } = Phaser.Math;
    const drop = this.add.rectangle(LYING_X + RND.between(-20, 50), FEET.y - 40, PIXEL, PIXEL, RND.pick([JUICE, DARK_JUICE]));
    const up = RND.between(180, 300);
    this.tweens.add({ targets: drop, x: drop.x + RND.between(-130, 130), duration: up * 2.2 });
    this.tweens.chain({
      targets: drop,
      tweens: [
        { y: drop.y - RND.between(20, 110), duration: up, ease: 'Quad.easeOut' },
        { y: FEET.y + RND.between(-4, 18), duration: up * 1.2, ease: 'Quad.easeIn' },
      ],
    });
  }

  /** Back to where he was, with all his health. */
  private again(): void {
    if (!this.over) return;
    const scene = continueAt(readSave());
    open(this, scene === null ? SceneKey.Menu : scene);
  }
}
