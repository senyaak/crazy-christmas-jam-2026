import * as Phaser from 'phaser';
import { chooseLanguage, Language, language } from '../text/language';
import { GAME_WIDTH } from '../view';

const WIDTH = 27;
const HEIGHT = 18;
const GAP = 7;
/** The top right corner of the row, from the edges of the screen. */
const EDGE = 10;
const CORNER = { right: GAME_WIDTH - EDGE, y: EDGE };
const ORDER = [Language.English, Language.Russian, Language.German];

export interface Flag {
  language: Language;
  chosen: boolean;
  /** The middle of the flag, in game pixels. */
  x: number;
  y: number;
  visible: boolean;
}

/** A flag for each language in a row; the chosen one is bright and framed. */
export class Flags {
  private readonly frame: Phaser.GameObjects.Rectangle;
  private readonly borders: Phaser.GameObjects.Rectangle[];
  private readonly images: Phaser.GameObjects.Image[];

  constructor(scene: Phaser.Scene) {
    this.frame = scene.add.rectangle(0, 0, WIDTH + 4, HEIGHT + 4, 0xffd23f).setOrigin(0);
    this.borders = ORDER.map(() => scene.add.rectangle(0, 0, WIDTH + 2, HEIGHT + 2, 0x0b1026).setOrigin(0));
    this.images = ORDER.map((flag) =>
      scene.add
        .image(0, 0, drawFlag(scene, flag))
        .setOrigin(0)
        .setInteractive({ useHandCursor: true })
        .on(Phaser.Input.Events.POINTER_UP, () => {
          chooseLanguage(scene.game, flag);
          this.show();
        }));
    this.place(CORNER);
  }

  /** Puts the top right corner of the row there. */
  place({ right, y }: { right: number; y: number } = CORNER): void {
    this.images.forEach((image, i) => {
      const x = right - WIDTH - (ORDER.length - 1 - i) * (WIDTH + GAP);
      image.setPosition(x, y);
      this.borders[i].setPosition(x - 1, y - 1);
    });
    this.show();
  }

  setVisible(visible: boolean): void {
    for (const part of [this.frame, ...this.borders, ...this.images]) part.setVisible(visible);
  }

  snapshot(): Flag[] {
    return this.images.map(({ x, y, visible }, i) => ({
      language: ORDER[i],
      chosen: ORDER[i] === language(),
      x: x + WIDTH / 2,
      y: y + HEIGHT / 2,
      visible,
    }));
  }

  private show(): void {
    this.images.forEach((image, i) => {
      const chosen = ORDER[i] === language();
      image.setTint(chosen ? 0xffffff : 0x8a8a9a);
      if (chosen) this.frame.setPosition(image.x - 2, image.y - 2);
    });
  }
}

const STRIPES: Record<Language.Russian | Language.German, readonly string[]> = {
  [Language.Russian]: ['#ffffff', '#2a4fc4', '#d8303a'],
  [Language.German]: ['#1a1a1e', '#d8303a', '#f6c62c'],
};

function drawFlag(scene: Phaser.Scene, flag: Language): string {
  const key = `flag-${flag}`;
  const canvas = scene.textures.createCanvas(key, WIDTH, HEIGHT);
  if (canvas === null) throw new Error(`cannot create the texture of the flag ${flag}`);
  const { context } = canvas;
  if (flag === Language.English) drawUnionJack(context);
  else {
    STRIPES[flag].forEach((colour, i) => {
      context.fillStyle = colour;
      context.fillRect(0, (i * HEIGHT) / 3, WIDTH, HEIGHT / 3);
    });
  }
  canvas.refresh();
  return key;
}

/** Pixel by pixel: lines of a canvas would be smoothed. */
function drawUnionJack(context: CanvasRenderingContext2D): void {
  const middle = { x: (WIDTH - 1) / 2, y: (HEIGHT - 1) / 2 };
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const across = Math.abs(x - middle.x);
      const down = Math.abs(y - middle.y);
      const diagonal = Math.abs(across - down * (WIDTH / HEIGHT));
      const red = across <= 1.5 || down <= 1.5 || (diagonal < 1 && across > 3 && down > 3);
      const white = across <= 3 || down <= 3 || diagonal < 3;
      context.fillStyle = red ? '#d8303a' : white ? '#ffffff' : '#23408e';
      context.fillRect(x, y, 1, 1);
    }
  }
}
