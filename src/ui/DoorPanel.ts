import * as Phaser from 'phaser';
import { CODE_LENGTH } from '../door/DoorLock';
import { Colour, FontSize, textStyle } from '../view';

const WIDTH = 60;
const HEIGHT = 102;
const FACE = { y: -37, eyeX: 10, eye: 6, mouthY: 11, mouthWidth: 18 };
const DISPLAY_Y = -13;
const KEY = { width: 15, height: 11, gapX: 18, gapY: 14, top: 2 };
const ROWS = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [0]];
const BLINK_EVERY_MS = 2600;
const BLINK_MS = 130;
const MOUTH_MS = 80;

/** The light of the whole panel tells how DR-47 takes it. */
export enum Mood {
  Calm = 0x37e6ff,
  Annoyed = 0xffb52e,
  Furious = 0xff3b5c,
  Pleased = 0x5bff8a,
}
const KEYS = 0xff4fd8;

/** DR-47: a black display with a face of neon, the code, and neon keys. It is a thing of its own, for it can fall off the door. */
export class DoorPanel {
  readonly body: Phaser.GameObjects.Container;
  private readonly display: Phaser.GameObjects.Text;
  private readonly eyes: Phaser.GameObjects.Rectangle[];
  private readonly brows: Phaser.GameObjects.Rectangle[];
  private readonly mouth: Phaser.GameObjects.Rectangle[];
  private readonly glow: Phaser.GameObjects.Rectangle[];
  private readonly frame: Phaser.GameObjects.Rectangle;
  private readonly keys: Phaser.GameObjects.Rectangle[] = [];
  private lived = 0;
  private mood = Mood.Calm;

  constructor(scene: Phaser.Scene, x: number, y: number, press: (digit: number) => void) {
    const { add } = scene;
    this.glow = [12, 7, 3].map((grow) => add.rectangle(0, 0, WIDTH + grow, HEIGHT + grow, Mood.Calm, 0.1));
    this.frame = add.rectangle(0, 0, WIDTH, HEIGHT, 0x05060a).setStrokeStyle(1, Mood.Calm);
    this.eyes = [-1, 1].map((side) => add.rectangle(side * FACE.eyeX, FACE.y, FACE.eye, FACE.eye, Mood.Calm));
    this.brows = [-1, 1].map((side) => add.rectangle(side * FACE.eyeX, FACE.y - 7, 9, 2, Mood.Calm).setAngle(side * -14).setVisible(false));
    // Bars like those of a voice on a screen
    this.mouth = Array.from({ length: 7 }, (_, i) => add.rectangle((i - 3) * (FACE.mouthWidth / 6), FACE.y + FACE.mouthY, 2, 2, Mood.Calm));
    this.display = add.text(0, DISPLAY_Y, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(0.5);
    this.body = add.container(x, y, [...this.glow, this.frame, ...this.eyes, ...this.brows, ...this.mouth, this.display]);
    ROWS.forEach((row, r) => row.forEach((digit, c) => {
      const keyX = (c - (row.length - 1) / 2) * KEY.gapX;
      const keyY = KEY.top + r * KEY.gapY;
      const halo = add.rectangle(keyX, keyY, KEY.width + 2, KEY.height + 2, KEYS, 0.18);
      const key = add.rectangle(keyX, keyY, KEY.width, KEY.height, 0x14081a).setStrokeStyle(1, KEYS).setInteractive({ useHandCursor: true });
      key.on(Phaser.Input.Events.POINTER_OVER, () => key.setFillStyle(0x7a2468));
      key.on(Phaser.Input.Events.POINTER_OUT, () => key.setFillStyle(0x14081a));
      key.on(Phaser.Input.Events.POINTER_UP, (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
        // Else the door behind it would be slapped too
        event.stopPropagation();
        press(digit);
      });
      this.keys.push(key);
      this.body.add([halo, key, add.text(keyX, keyY + 1, String(digit), { ...textStyle(FontSize.Small, Colour.Text), color: '#ffb8f0' }).setOrigin(0.5)]);
    }));
    this.show('', Mood.Calm);
  }

  show(typed: string, mood: Mood): void {
    this.mood = mood;
    this.display.setText([...typed.padEnd(CODE_LENGTH, '_')].join('')).setColor(`#${mood.toString(16).padStart(6, '0')}`);
    this.frame.setStrokeStyle(1, mood);
    for (const part of [...this.glow, ...this.eyes, ...this.brows, ...this.mouth]) part.setFillStyle(mood, part.fillAlpha);
    for (const brow of this.brows) brow.setVisible(mood === Mood.Furious || mood === Mood.Annoyed);
  }

  /** The face blinks, looks about, and moves its mouth as it speaks. */
  update(delta: number, speaking: boolean): void {
    this.lived += delta;
    const blinking = this.lived % BLINK_EVERY_MS < BLINK_MS;
    const look = Math.round(Math.sin(this.lived / 900) * 2);
    this.eyes.forEach((eye, i) => {
      eye.setSize(FACE.eye, blinking ? 2 : this.mood === Mood.Pleased ? 2 : FACE.eye);
      eye.setPosition((i === 0 ? -1 : 1) * FACE.eyeX + look, FACE.y);
    });
    const beat = Math.floor(this.lived / MOUTH_MS);
    this.mouth.forEach((bar, i) => bar.setSize(2, speaking ? 2 + ((beat * 5 + i * 7) % 5) * 2 : 2).setY(FACE.y + FACE.mouthY));
    const pulse = 0.09 + 0.04 * Math.sin(this.lived / 260);
    for (const glow of this.glow) glow.setFillStyle(this.mood, pulse);
  }

  /** The keys do nothing any more. */
  lock(): void {
    for (const key of this.keys) key.disableInteractive();
  }
}
