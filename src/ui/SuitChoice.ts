import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { Suit } from '../cards/CardGame';
import { playEffect } from '../sound/effects';

const SUITS = Object.values(Suit);
/** The big sign in the middle of the card. */
const SIGNS: Record<Suit, { picture: Asset; x: number; y: number }> = {
  [Suit.Hearts]: { picture: Asset.CardHearts, x: 17, y: 51 },
  [Suit.Spades]: { picture: Asset.CardSpades, x: 20, y: 49 },
  [Suit.Diamonds]: { picture: Asset.CardDiamonds, x: 17, y: 47 },
  [Suit.Clubs]: { picture: Asset.CardClubs, x: 21, y: 51 },
};
const SIZE = 28;
const FRAME = 'sign';
const ROW = { x: 320, y: 168, every: 44, rises: 8 };

export function suitImage(scene: Phaser.Scene, suit: Suit): Phaser.GameObjects.Image {
  const { picture, x, y } = SIGNS[suit];
  const texture = scene.textures.get(picture);
  if (!texture.has(FRAME)) {
    const whole = texture.firstFrame;
    texture.add(FRAME, 0, x, y, SIZE, SIZE);
    // Else a soldier who is made after this is only his sign
    texture.firstFrame = whole;
  }
  return scene.add.image(0, 0, picture, FRAME);
}

/** The four suits side by side, one of which is to be named. */
export class SuitChoice {
  private readonly signs: { suit: Suit; edge: Phaser.GameObjects.Rectangle; image: Phaser.GameObjects.Image }[];
  private chosen = 0;
  isOpen = false;

  constructor(private readonly scene: Phaser.Scene, depth: number, private readonly named: (suit: Suit) => void) {
    this.signs = SUITS.map((suit, i) => {
      const x = ROW.x + (i - (SUITS.length - 1) / 2) * ROW.every;
      const edge = scene.add.rectangle(x, ROW.y, SIZE + 8, SIZE + 8, 0xffffff).setDepth(depth).setInteractive({ useHandCursor: true });
      edge.on(Phaser.Input.Events.POINTER_OVER, () => this.choose(i));
      edge.on(Phaser.Input.Events.POINTER_DOWN, () => {
        this.choose(i);
        this.take();
      });
      return { suit, edge, image: suitImage(scene, suit).setPosition(x, ROW.y).setDepth(depth) };
    });
    this.close();
  }

  open(suit: Suit): void {
    this.isOpen = true;
    this.chosen = SUITS.indexOf(suit);
    this.draw();
  }

  close(): void {
    this.isOpen = false;
    this.draw();
  }

  step(way: number): void {
    this.choose((this.chosen + way + SUITS.length) % SUITS.length);
  }

  take(): void {
    if (this.isOpen) this.named(SUITS[this.chosen]);
  }

  private choose(index: number): void {
    if (!this.isOpen || index === this.chosen) return;
    this.chosen = index;
    playEffect(this.scene, Asset.Hop);
    this.draw();
  }

  private draw(): void {
    this.signs.forEach(({ edge, image }, i) => {
      const isChosen = i === this.chosen;
      const y = ROW.y - (isChosen ? ROW.rises : 0);
      edge.setVisible(this.isOpen).setY(y).setStrokeStyle(3, isChosen ? 0xffd23f : 0x0b1026);
      image.setVisible(this.isOpen).setY(y);
    });
  }
}
