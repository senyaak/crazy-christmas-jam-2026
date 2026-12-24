import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { CardsEvent, Order, Orders, ROUNDS, Suit, SUITS, Turn } from '../cards/Orders';
import { Checkpoint, fullHp, reach } from '../save';
import { playEffect } from '../sound/effects';
import { fadeOutMusic, playMusic } from '../sound/music';
import { say, Voice } from '../sound/voices';
import { Stage } from '../stages';
import { onLanguageChange, texts } from '../text/language';
import { Bubble } from '../ui/Bubble';
import { HealthBar } from '../ui/HealthBar';
import { KeyName, onKey } from '../ui/onKey';
import { showStage } from '../ui/StageTitle';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';
import { fadeTo, open, pause } from './open';

const DEPTH = { giant: 1, queen: 3, cards: 4, words: 8, veil: 12 };
/** The cards stand on the lawn before the giant, and she beside them. */
const CARD = { x: 212, every: 76, y: 304, aside: 24 };
const QUEEN = { x: 54, y: 312, hops: 7 };
const PICTURES: Record<Suit, Asset> = { [Suit.Hearts]: Asset.CardHearts, [Suit.Spades]: Asset.CardSpades, [Suit.Diamonds]: Asset.CardDiamonds, [Suit.Clubs]: Asset.CardClubs };
const BUTTONS = { y: 336, width: 84, height: 24, every: 90 };
const PATIENCE = { y: 316, width: 200, height: 4 };
const MOVES_MS = 150;
const STAYS_MS = 420;
const ENDS_MS = 2600;
const DIES_MS = 1300;
const KEYS: readonly { order: Order; keys: readonly KeyName[]; voice: Voice }[] = [
  { order: Order.Left, keys: [KeyName.A, KeyName.Left], voice: Voice.QueenLeft },
  { order: Order.Right, keys: [KeyName.D, KeyName.Right], voice: Voice.QueenRight },
  { order: Order.Stand, keys: [KeyName.W, KeyName.Up], voice: Voice.QueenStand },
  { order: Order.Lie, keys: [KeyName.S, KeyName.Down], voice: Voice.QueenLie },
  { order: Order.Turn, keys: [KeyName.Space], voice: Voice.QueenDown },
];

export interface CardsSnapshot {
  turn: Turn;
  round: number;
  wanted: readonly Order[];
  done: number;
  hp: number;
}

interface Card {
  image: Phaser.GameObjects.Image;
  suit: Suit;
  x: number;
}

/** The giant Elfos holds the soldiers of the Queen in his hands, and she orders how they are to lie. */
export class CardsScene extends Phaser.Scene {
  private orders!: Orders;
  private queen!: Phaser.GameObjects.Image;
  private cards: Card[] = [];
  private speech!: Bubble;
  private health!: HealthBar;
  private patience!: Phaser.GameObjects.Rectangle;
  private title!: Phaser.GameObjects.Text;
  private buttons: { order: Order; back: Phaser.GameObjects.Rectangle; words: Phaser.GameObjects.Text }[] = [];
  private rounds: Phaser.GameObjects.Arc[] = [];
  /** What she is saying, so that it changes with the language. */
  private said: () => string = () => '';

  constructor() {
    super(SceneKey.Cards);
  }

  snapshot(): CardsSnapshot {
    const { turn, round, wanted, done, hp } = this.orders;
    return { turn, round, wanted, done, hp };
  }

  create(): void {
    reach(Checkpoint.Cards);
    this.orders = new Orders(Phaser.Math.RND, fullHp());
    this.cameras.main.fadeIn(500);
    playMusic(this, Asset.CardsMusic);
    this.add.image(0, 0, Asset.CardsBack).setOrigin(0);
    const giant = this.add.image(0, GAME_HEIGHT, Asset.CardsGiant).setOrigin(0, 1).setDepth(DEPTH.giant);
    this.tweens.add({ targets: giant, scaleY: 1.012, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.add.ellipse(QUEEN.x, QUEEN.y, 60, 9, 0x05060a, 0.35).setDepth(DEPTH.queen);
    this.queen = this.add.image(QUEEN.x, QUEEN.y, Asset.Queen).setOrigin(0.5, 1).setDepth(DEPTH.queen);
    this.cards = SUITS.map((suit, i) => {
      const x = CARD.x + i * CARD.every;
      this.add.ellipse(x, CARD.y, 44, 8, 0x05060a, 0.35).setDepth(DEPTH.cards);
      return { suit, x, image: this.add.image(x, CARD.y, PICTURES[suit]).setOrigin(0.5, 1).setDepth(DEPTH.cards) };
    });
    this.speech = new Bubble(this, undefined, DEPTH.words);
    this.title = this.add.text(GAME_WIDTH / 2, 62, '', textStyle(FontSize.Normal, Colour.Selected)).setOrigin(0.5).setStroke(Colour.Night, 6).setDepth(DEPTH.words);
    this.patience = this.add.rectangle(GAME_WIDTH / 2, PATIENCE.y, PATIENCE.width, PATIENCE.height, 0xffd23f).setDepth(DEPTH.words);
    this.rounds = ROUNDS.map((_round, i) => this.add.circle(GAME_WIDTH - 16 - (ROUNDS.length - 1 - i) * 16, 18, 5, 0x3a1626).setStrokeStyle(2, 0x000000).setDepth(DEPTH.words));
    this.health = new HealthBar(this, this.orders.hp);
    this.addButtons();
    this.write();
    onLanguageChange(this, () => this.write());
    onKey(this, KeyName.Escape, () => pause(this));
    this.shout(() => texts().cards.begin, Voice.QueenOrder);
    showStage(this, Stage.Cards);
  }

  private addButtons(): void {
    this.buttons = KEYS.map(({ order, keys }, i) => {
      const x = GAME_WIDTH / 2 + (i - (KEYS.length - 1) / 2) * BUTTONS.every;
      const give = (): void => this.give(order);
      onKey(this, keys, give);
      const back = this.add.rectangle(x, BUTTONS.y, BUTTONS.width, BUTTONS.height, 0x0b1026, 0.88).setStrokeStyle(2, 0x8d8fb8).setDepth(DEPTH.words).setInteractive({ useHandCursor: true });
      back.on(Phaser.Input.Events.POINTER_DOWN, give);
      return { order, back, words: this.add.text(x, BUTTONS.y + 1, '', { ...textStyle(FontSize.Small, Colour.Text), align: 'center' }).setOrigin(0.5).setDepth(DEPTH.words) };
    });
  }

  private write(): void {
    for (const { order, words } of this.buttons) words.setText(texts().cards.keys[order]);
    this.title.setText(this.orders.turn === Turn.Elfos ? texts().cards.yourTurn : '');
    const said = this.said();
    if (said === '') this.speech.hide();
    else this.speech.say(said, QUEEN.x, QUEEN.y - this.queen.displayHeight - 4, 0xd83030);
  }

  override update(_time: number, delta: number): void {
    for (const event of this.orders.step(delta / 1000)) this.show(event);
    const isHis = this.orders.turn === Turn.Elfos;
    this.patience.setVisible(isHis).setScale(this.orders.patience, 1).setFillStyle(this.orders.patience < 0.35 ? 0xff4a4a : 0xffd23f);
    for (const { back } of this.buttons) back.setAlpha(isHis ? 1 : 0.45);
    for (const { image, suit } of this.cards) image.setTint(isHis && suit !== this.orders.suit ? 0xa8a8b8 : 0xffffff);
  }

  private give(order: Order): void {
    const { suit } = this.orders;
    const events = this.orders.give(order);
    if (events.length === 0) return;
    this.lay(suit, order);
    for (const event of events) this.show(event);
  }

  private show(event: CardsEvent): void {
    const { orders } = this;
    switch (event) {
      case CardsEvent.Order: {
        const order = orders.wanted[orders.done];
        const key = KEYS.find((one) => one.order === order);
        if (key === undefined) throw new Error(`nobody can give the order ${order}`);
        this.shout(() => texts().cards.orders[order], key.voice);
        this.lay(orders.suit, order);
        break;
      }
      case CardsEvent.Go:
        this.quiet();
        playEffect(this, Asset.Good);
        break;
      case CardsEvent.Right:
        playEffect(this, Asset.Whoosh);
        this.write();
        break;
      case CardsEvent.Round:
        this.finishRound();
        this.shout(() => (orders.round > 2 ? texts().cards.faster : texts().cards.good), orders.round > 2 ? Voice.QueenFaster : Voice.QueenGood);
        break;
      case CardsEvent.Wrong:
        playEffect(this, Asset.Bad);
        this.cameras.main.shake(220, 0.012);
        this.health.show(orders.hp);
        this.shout(() => texts().cards.wrong, Voice.QueenWrong);
        break;
      case CardsEvent.Won:
        this.win();
        break;
      case CardsEvent.Lost:
        fadeOutMusic(this, DIES_MS);
        this.time.delayedCall(DIES_MS, () => open(this, SceneKey.GameOver));
        break;
    }
  }

  private finishRound(): void {
    playEffect(this, Asset.Good);
    this.rounds[this.orders.round - 1].setFillStyle(0xffd23f);
  }

  private shout(words: () => string, voice: Voice): void {
    this.said = words;
    this.write();
    say(this, voice);
    this.tweens.killTweensOf(this.queen);
    this.queen.setY(QUEEN.y);
    this.tweens.add({ targets: this.queen, y: QUEEN.y - QUEEN.hops, scaleX: { from: 1.08, to: 1 }, duration: 90, yoyo: true });
  }

  private quiet(): void {
    this.said = () => '';
    this.write();
  }

  /** The card does what it is told, and is itself again a moment later. */
  private lay(suit: Suit, order: Order): void {
    const card = this.cards.find((one) => one.suit === suit);
    if (card === undefined) throw new Error(`there is no card of ${suit}`);
    const { image, x } = card;
    this.tweens.killTweensOf(image);
    image.setPosition(x, CARD.y).setAngle(0).setScale(1).setTexture(PICTURES[suit]);
    const back = (): void => {
      image.setTexture(PICTURES[suit]);
      this.tweens.add({ targets: image, x, y: CARD.y, angle: 0, scale: 1, duration: MOVES_MS });
    };
    const move = (to: object): void => {
      this.tweens.add({ targets: image, ...to, duration: MOVES_MS, ease: 'Back.easeOut', onComplete: () => this.tweens.add({ targets: image, x: image.x, duration: STAYS_MS, onComplete: back }) });
    };
    if (order === Order.Left) move({ x: x - CARD.aside, angle: -16 });
    else if (order === Order.Right) move({ x: x + CARD.aside, angle: 16 });
    else if (order === Order.Stand) move({ y: CARD.y - 26, scaleY: 1.12 });
    else if (order === Order.Lie) move({ scaleY: 0.3, scaleX: 1.15 });
    else {
      this.tweens.add({
        targets: image, scaleX: 0, duration: MOVES_MS / 2,
        onComplete: () => {
          image.setTexture(Asset.CardBack);
          move({ scaleX: 1 });
        },
      });
    }
  }

  /** The Queen has nothing more to say, and the cards fly up around the giant. */
  private win(): void {
    reach(Checkpoint.End);
    this.finishRound();
    playEffect(this, Asset.Won);
    fadeOutMusic(this, ENDS_MS);
    this.said = () => '!!!';
    this.write();
    for (const { image } of this.cards) {
      this.tweens.killTweensOf(image);
      this.tweens.add({ targets: image, x: `+=${Phaser.Math.RND.between(-160, 160)}`, y: -120, angle: Phaser.Math.RND.between(-540, 540), duration: ENDS_MS - 400, ease: 'Quad.easeIn' });
    }
    this.time.delayedCall(ENDS_MS, () => fadeTo(this, SceneKey.Epilogue, { ms: 1200, colour: [255, 255, 255] }));
  }
}
