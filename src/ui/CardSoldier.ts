import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { type Card, Rank, Suit } from '../cards/CardGame';
import { texts } from '../text/language';
import { Colour, FontSize, textStyle } from '../view';

interface Look {
  picture: Asset;
  colour: string;
  /** The white of the card in the picture, from its left top corner. */
  card: { x: number; y: number; width: number; height: number };
  eyes: { x: number; y: number; skin: number };
}

const LOOKS: Record<Suit, Look> = {
  [Suit.Hearts]: { picture: Asset.CardHearts, colour: '#d01818', card: { x: 15, y: 41, width: 32, height: 48 }, eyes: { x: 30, y: 28, skin: 0xf0a880 } },
  [Suit.Spades]: { picture: Asset.CardSpades, colour: '#101018', card: { x: 16, y: 35, width: 37, height: 56 }, eyes: { x: 34, y: 21, skin: 0xe0c0b0 } },
  [Suit.Diamonds]: { picture: Asset.CardDiamonds, colour: '#d01818', card: { x: 15, y: 38, width: 33, height: 49 }, eyes: { x: 31, y: 27, skin: 0xe8c8b8 } },
  [Suit.Clubs]: { picture: Asset.CardClubs, colour: '#101018', card: { x: 17, y: 39, width: 35, height: 55 }, eyes: { x: 34, y: 28, skin: 0xe0d0c8 } },
};
/** The eight of the font looks like an S. */
const EIGHT = ['.#####.', '##...##', '##...##', '.#####.', '##...##', '##...##', '.#####.'];

export function eightTexture(scene: Phaser.Scene, colour: string): string {
  const key = `eight-${colour}`;
  if (scene.textures.exists(key)) return key;
  const texture = scene.textures.createCanvas(key, EIGHT[0].length, EIGHT.length);
  if (texture === null) throw new Error(`the texture ${key} cannot be made`);
  texture.context.fillStyle = colour;
  EIGHT.forEach((row, y) => [...row].forEach((dot, x) => dot === '#' && texture.context.fillRect(x, y, 1, 1)));
  texture.refresh();
  return key;
}

const CORNER = { width: 18, height: 11 };
const BLINKS_MS = { shut: 130, from: 1800, to: 5200 };
const DIM = 0xa4a4b4;

/** Where a soldier belongs; `x` and `y` are his feet. */
export interface Post {
  x: number;
  y: number;
  scale: number;
  depth: number;
  /** One sees his face and what he is. */
  isOpen: boolean;
  isDim: boolean;
  isHidden?: boolean;
}

/** A card who is a soldier: he blinks, shows his rank, and walks to where he belongs. */
export class CardSoldier extends Phaser.GameObjects.Container {
  private readonly front: Phaser.GameObjects.Image;
  private readonly back: Phaser.GameObjects.Image;
  private readonly lids: Phaser.GameObjects.Rectangle;
  private readonly ranks: readonly Phaser.GameObjects.Text[];
  private readonly eights: readonly Phaser.GameObjects.Image[];
  private readonly corners: readonly Phaser.GameObjects.Rectangle[];
  private readonly shade: Phaser.GameObjects.Ellipse;
  private isOpen = false;

  constructor(scene: Phaser.Scene, private readonly card: Card) {
    super(scene, 0, 0);
    const { picture, colour, card: white, eyes } = LOOKS[card.suit];
    this.front = scene.add.image(0, 0, picture).setOrigin(0.5, 1);
    this.back = scene.add.image(0, 0, Asset.CardBack).setOrigin(0.5, 1);
    // From the left top corner of the picture to its feet
    const left = Math.round(-this.front.width / 2);
    const top = -this.front.height;
    const near = { x: left + white.x + 1, y: top + white.y + 1 };
    const far = { x: left + white.x + white.width - 1, y: top + white.y + white.height - 1 };
    this.corners = [scene.add.rectangle(near.x, near.y, CORNER.width, CORNER.height, 0xffffff).setOrigin(0), scene.add.rectangle(far.x, far.y, CORNER.width, CORNER.height, 0xffffff).setOrigin(1)];
    const style = { ...textStyle(FontSize.Small, Colour.Night), color: colour };
    this.ranks = [scene.add.text(near.x + 1, near.y + 1, '', style).setOrigin(0), scene.add.text(far.x - 1, far.y - 1, '', style).setOrigin(0).setAngle(180)];
    const eight = card.rank === Rank.Eight ? eightTexture(scene, colour) : null;
    this.eights = eight === null ? [] : [scene.add.image(near.x + 1, near.y + 1, eight).setOrigin(0), scene.add.image(far.x - 1, far.y - 1, eight).setOrigin(1)];
    this.lids = scene.add.rectangle(left + eyes.x, top + eyes.y, 9, 4, eyes.skin).setVisible(false);
    this.shade = scene.add.ellipse(2, -2, 50, 12, 0x05060a, 0.35);
    this.add([this.shade, this.front, ...this.corners, ...this.ranks, ...this.eights, this.lids, this.back]);
    this.setSize(this.front.width, this.front.height);
    // The feet are at 0, and the hit area counts from the middle of the size
    this.setInteractive(new Phaser.Geom.Rectangle(8, -this.front.height / 2, this.front.width - 8, this.front.height), Phaser.Geom.Rectangle.Contains);
    scene.add.existing(this);
    this.write();
    this.turn(false);
    this.blink();
  }

  /** The whole picture, and not a piece of it. */
  get isWhole(): boolean {
    return this.front.frame.name === '__BASE' && this.back.frame.name === '__BASE';
  }

  write(): void {
    const { rank } = this.card;
    const { letters } = texts().cards;
    const word = rank === Rank.Jack || rank === Rank.Queen || rank === Rank.King || rank === Rank.Ace ? letters[rank] : rank === Rank.Eight ? '' : rank;
    for (const text of this.ranks) text.setText(word);
  }

  private blink(): void {
    this.scene.time.delayedCall(Phaser.Math.RND.between(BLINKS_MS.from, BLINKS_MS.to), () => {
      if (!this.active) return;
      this.lids.setVisible(this.isOpen);
      this.scene.time.delayedCall(BLINKS_MS.shut, () => {
        if (this.active) this.lids.setVisible(false);
      });
      this.blink();
    });
  }

  private turn(isOpen: boolean): void {
    this.isOpen = isOpen;
    this.back.setVisible(!isOpen);
    for (const part of [this.front, ...this.corners, ...this.ranks, ...this.eights]) part.setVisible(isOpen);
    this.lids.setVisible(false);
  }

  private dim(isDim: boolean): void {
    for (const part of [this.front, this.back]) part.setTint(isDim ? DIM : 0xffffff);
    for (const corner of this.corners) corner.setFillStyle(isDim ? DIM : 0xffffff);
  }

  /** He turns round as he sets out, and is in front of the others on the way. */
  go({ x, y, scale, depth, isOpen, isDim, isHidden }: Post, ms: number): void {
    this.scene.tweens.killTweensOf(this);
    this.turn(isOpen);
    this.setDepth(depth).setAngle(0).setVisible(isHidden !== true);
    this.dim(isDim);
    if (ms === 0) this.setPosition(x, y).setScale(scale);
    else this.scene.tweens.add({ targets: this, x, y, scale, duration: ms, ease: 'Quad.easeOut' });
  }

  /** He shakes his head: he does not go there. */
  refuse(): void {
    this.scene.tweens.add({ targets: this, angle: { from: -7, to: 7 }, duration: 60, yoyo: true, repeat: 2, onComplete: () => this.setAngle(0) });
  }

  /** He jumps on somebody and goes on beating. */
  beat({ x, y, scale }: Pick<Post, 'x' | 'y' | 'scale'>, delay: number, depth: number): void {
    const { RND } = Phaser.Math;
    this.scene.tweens.killTweensOf(this);
    this.turn(true);
    this.dim(false);
    this.shade.setVisible(false);
    this.setVisible(true).setDepth(depth);
    this.scene.tweens.add({
      targets: this, x, y, scale, angle: RND.between(-50, 50), delay, duration: 380, ease: 'Quad.easeIn',
      onComplete: () => this.scene.tweens.add({ targets: this, angle: this.angle + RND.pick([-45, 45]), y: y - 14, duration: RND.between(70, 130), yoyo: true, repeat: -1 }),
    });
  }
}
