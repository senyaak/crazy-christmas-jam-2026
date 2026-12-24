import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { type Card, CardGame, CardsEvent, type Happening, Rank, Side, type Suit } from '../cards/CardGame';
import { Checkpoint, Collectable, hasFound, keep, reach } from '../save';
import { playEffect } from '../sound/effects';
import { fadeOutMusic, playMusic } from '../sound/music';
import { LAID, say, Voice, WAITS, WANTS } from '../sound/voices';
import { Stage } from '../stages';
import { onLanguageChange, texts } from '../text/language';
import type { Texts } from '../text/texts';
import { CollectableIcon } from '../ui/CollectableIcon';
import { Note, NotePlace } from '../ui/Note';
import { Bubble } from '../ui/Bubble';
import { CardSoldier } from '../ui/CardSoldier';
import { RulesTable } from '../ui/RulesTable';
import { SuitChoice, suitImage } from '../ui/SuitChoice';
import { KeyName, onKey } from '../ui/onKey';
import { showStage } from '../ui/StageTitle';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { restore } from '../session';
import { SceneKey } from './keys';
import { fadeTo, open, pause } from './open';

/** What stands further away is behind; the belly of Elfos is nearest. */
const DEPTH = { legs: 1, queen: 10, hers: 5, ranks: 20, pile: 30, his: 100, body: 300, fray: 310, words: 400 };
/** Where the feet are. */
const QUEEN = { x: 320, y: 122, scale: 0.8, hops: 6 };
const HERS = { y: 118, scale: 0.5, from: 62, every: 26, most: 210 };
const PILE = { x: 320, y: 214, scale: 0.75 };
const RANKS = { x: 540, y: 200, scale: 0.6, wide: 4, every: 24, deep: 9, shown: 12 };
const HIS = { y: 318, every: 60, width: 330, rises: 16 };
const LEGS_Y = 74;
const BELLY_SINKS = 66;
const TITLE = { x: 120, y: 168 };
const MOVES_MS = 320;
/** She looks at her cards for so long, and a word of hers is heard to its end. */
const THINKS = { first: 2600, next: 1500, rests: 500 };
const WAITS_MS = { first: 9000, next: 11000 };
const SAYS_MS = 1700;
const HERS_MS = 2400;
const ENDS_MS = 3400;
/** One card after the other jumps, and then they beat. */
const BEAT = { every: 22, first: 500, hits: 170 };
const HINT_MS = 9000;
const RED = 0xd83030;
const CROWN = { x: 615, y: 25 };

type Said = (from: Texts['cards']) => string;

export interface CardsSnapshot {
  turn: Side;
  winner: Side | null;
  his: readonly Card[];
  hers: number;
  deck: number;
  top: Card;
  hasTaken: boolean;
  /** The suit that the queen on top asks for. */
  wanted: Suit | null;
  /** He has chosen a queen and is to name a suit. */
  isNaming: boolean;
  /** He looks at what the cards do. */
  areRulesOpen: boolean;
  /** From 0; past his last card are the ranks. */
  chosen: number;
  /** All soldiers are seen from head to foot. */
  areWhole: boolean;
}

/** The game with the Queen, seen with the eyes of the giant Elfos: his cards stand before him, and hers beside her. */
export class CardsScene extends Phaser.Scene {
  private play!: CardGame;
  private soldiers = new Map<Card, CardSoldier>();
  private queen!: Phaser.GameObjects.Image;
  private hers!: Bubble;
  private cards!: Bubble;
  private title!: Phaser.GameObjects.Text;
  private ranks!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private suits!: SuitChoice;
  private icon!: CollectableIcon;
  private found!: Note;
  private rules!: RulesTable;
  /** The suit that is asked for, at the pile. */
  private wish: Phaser.GameObjects.Image | null = null;
  private chosen = 0;
  /** Until the Queen goes, in ms. */
  private thinks = 0;
  /** Until she mocks him. */
  private waits = 0;
  private mocked = 0;
  /** What is being said, so that it changes with the language. */
  private said: { words: Said; left: number } | null = null;
  private barked: { card: Card; words: Said; left: number } | null = null;

  constructor() {
    super(SceneKey.Cards);
  }

  snapshot(): CardsSnapshot {
    const { turn, winner, hands, deck, top, hasTaken, wanted } = this.play;
    return { turn, winner, his: hands[Side.Elfos], hers: hands[Side.Queen].length, deck: deck.length, top, hasTaken, wanted, isNaming: this.suits.isOpen, areRulesOpen: this.rules.isOpen, chosen: this.chosen, areWhole: [...this.soldiers.values()].every(({ isWhole }) => isWhole) };
  }

  /** For the session. */
  keepState(): object | null {
    return this.play.winner === null ? { play: this.play } : null;
  }

  create(): void {
    reach(Checkpoint.Cards);
    this.play = new CardGame(Phaser.Math.RND);
    const goesOn = restore(this, { play: this.play });
    this.chosen = this.mocked = 0;
    this.said = this.barked = null;
    this.thinks = THINKS.first;
    this.waits = WAITS_MS.first;
    this.cameras.main.fadeIn(500);
    playMusic(this, Asset.CardsMusic);
    this.add.image(0, 0, Asset.CardsLawn).setOrigin(0);
    this.add.image(0, LEGS_Y, Asset.CardsLegs).setOrigin(0).setDepth(DEPTH.legs);
    const body = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT + BELLY_SINKS, Asset.CardsBody).setOrigin(0.5, 1).setDepth(DEPTH.body);
    this.tweens.add({ targets: body, scaleY: 1.03, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.add.ellipse(QUEEN.x, QUEEN.y, 56, 8, 0x05060a, 0.35).setDepth(DEPTH.queen);
    this.queen = this.add.image(QUEEN.x, QUEEN.y, Asset.Queen).setOrigin(0.5, 1).setScale(QUEEN.scale).setDepth(DEPTH.queen);
    this.soldiers.clear();
    const { hands, deck, pile } = this.play;
    for (const card of [...deck, ...pile, ...Object.values(hands).flat()]) this.soldiers.set(card, this.enlist(card));
    this.hers = new Bubble(this, undefined, DEPTH.words);
    this.cards = new Bubble(this, undefined, DEPTH.words);
    this.title = this.add.text(TITLE.x, TITLE.y, '', textStyle(FontSize.Normal, Colour.Selected)).setOrigin(0.5, 0).setStroke(Colour.Night, 6).setDepth(DEPTH.words);
    this.ranks = this.add.text(RANKS.x, RANKS.y + 4, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(0.5, 0).setStroke(Colour.Night, 4).setDepth(DEPTH.words);
    this.hint = this.add.text(GAME_WIDTH / 2 - 16, 344, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(0.5).setStroke(Colour.Night, 4).setDepth(DEPTH.words);
    this.time.delayedCall(HINT_MS, () => this.hint.setVisible(false));
    onLanguageChange(this, () => {
      for (const soldier of this.soldiers.values()) soldier.write();
      this.write();
    });
    this.wish = null;
    this.suits = new SuitChoice(this, DEPTH.words, (suit) => this.name(suit));
    this.rules = new RulesTable(this, DEPTH.words);
    this.icon = new CollectableIcon(this, Collectable.Crown, { ...CROWN, depth: DEPTH.words });
    this.found = new Note(this, NotePlace.Top, () => texts().collectableFound);
    this.place(0);
    this.write();
    this.listen();
    if (!goesOn) showStage(this, Stage.Cards);
  }

  private enlist(card: Card): CardSoldier {
    const soldier = new CardSoldier(this, card);
    const zone = soldier.setInteractive();
    zone.on(Phaser.Input.Events.POINTER_OVER, () => this.point(card));
    zone.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (this.point(card)) this.act();
    });
    return soldier;
  }

  private listen(): void {
    const step = (way: number) => (): void => {
      if (this.suits.isOpen) {
        this.suits.step(way);
        return;
      }
      const all = this.his.length + 1;
      this.choose((this.chosen + way + all) % all);
    };
    onKey(this, [KeyName.Left, KeyName.A], step(-1));
    onKey(this, [KeyName.Right, KeyName.D], step(1));
    onKey(this, [KeyName.Space, KeyName.Enter], () => this.act());
    onKey(this, KeyName.Escape, () => pause(this));
  }

  private get his(): readonly Card[] {
    return this.play.hands[Side.Elfos];
  }

  private choose(index: number): void {
    if (index === this.chosen) return;
    this.chosen = index;
    playEffect(this, Asset.Hop);
    this.place(90);
  }

  /** False when it is a card that he cannot choose. */
  private point(card: Card): boolean {
    if (this.suits.isOpen) return false;
    const index = this.his.indexOf(card);
    if (index < 0 && !this.play.deck.includes(card)) return false;
    this.choose(index < 0 ? this.his.length : index);
    return true;
  }

  override update(_time: number, delta: number): void {
    const { play } = this;
    // While he reads the rules nobody goes and nobody mocks him
    this.rules.update();
    if (this.rules.isOpen) return;
    if (this.said !== null) {
      this.said.left -= delta;
      if (this.said.left <= 0) {
        this.said = null;
        this.write();
      }
    }
    if (this.barked !== null) {
      this.barked.left -= delta;
      if (this.barked.left <= 0) {
        this.barked = null;
        this.write();
      }
    }
    if (play.winner !== null) return;
    if (play.turn === Side.Queen) {
      this.thinks -= delta;
      if (this.thinks <= 0) this.queenGoes();
      return;
    }
    this.waits -= delta;
    if (this.waits > 0) return;
    this.waits = WAITS_MS.next;
    const which = this.mocked % WAITS.length;
    this.mocked += 1;
    this.shout(({ waits }) => waits[which], WAITS[which]);
  }

  /** Lays the chosen card, or takes one from the ranks. */
  private act(): void {
    const { play, his, chosen } = this;
    if (play.turn !== Side.Elfos || play.winner !== null || this.rules.isOpen) return;
    this.waits = WAITS_MS.first;
    if (this.suits.isOpen) {
      this.suits.take();
      return;
    }
    if (chosen >= his.length) {
      this.show(play.take(Side.Elfos), null);
      return;
    }
    const card = his[chosen];
    if (card.rank === Rank.Queen && play.goes(card) && his.length > 1) {
      this.suits.open(card.suit);
      this.write();
      return;
    }
    const happened = play.lay(Side.Elfos, card);
    if (happened.length > 0) this.show(happened, card);
    else {
      playEffect(this, Asset.Bad);
      this.soldierOf(card).refuse();
    }
  }

  /** The queen that he has chosen is laid, and asks for the suit. */
  private name(suit: Suit): void {
    const card = this.his[this.chosen];
    this.suits.close();
    this.show(this.play.lay(Side.Elfos, card, suit), card);
  }

  private queenGoes(): void {
    const card = this.play.choice();
    const isFirst = this.play.pile.length === 1;
    const happened = card === null ? this.play.take(Side.Queen) : this.play.lay(Side.Queen, card, this.play.favourite());
    this.show(happened, card);
    if (isFirst) this.shout(({ destroy }) => destroy, Voice.QueenDestroy);
  }

  private show(happened: readonly Happening[], card: Card | null): void {
    const { play } = this;
    playEffect(this, card === null ? Asset.Whoosh : Asset.Slap);
    this.thinks = THINKS.next + (card === null ? 0 : THINKS.rests);
    this.waits = WAITS_MS.first;
    this.chosen = Math.min(this.chosen, this.his.length);
    // A new card is the one he wants to see
    if (happened.some(({ event, side }) => event === CardsEvent.Took && side === Side.Elfos) && play.hasTaken) this.chosen = this.his.length - 1;
    this.place(MOVES_MS);
    if (card !== null) {
      const isHis = happened[0].side === Side.Elfos;
      if (happened.some(({ event }) => event === CardsEvent.Won)) {
        this.end(isHis);
        return;
      }
      if (isHis) this.bark(card);
      else this.comment(card);
    }
    this.write();
  }

  /** What she says to a card of hers. */
  private comment({ rank }: Card): void {
    if (rank === Rank.Six) this.shout(({ take }) => take, Voice.QueenTake);
    else if (rank === Rank.Seven) this.shout(({ takeTwo }) => takeTwo, Voice.QueenTakeTwo);
    else if (rank === Rank.Eight) this.shout(({ swap }) => swap, Voice.QueenSwap);
    else if (rank === Rank.Queen) {
      const suit = this.play.wanted;
      if (suit !== null) this.shout(({ wants }) => wants[suit], WANTS[suit]);
    } else if (rank === Rank.Ace) this.shout(({ skip }) => skip, Voice.QueenSkip);
  }

  /** His card says something, and when it hurts her she answers. */
  private bark(card: Card): void {
    const which = Phaser.Math.RND.between(0, LAID.length - 1);
    this.barked = { card, words: ({ laid }) => laid[which], left: SAYS_MS };
    this.said = null;
    say(this, LAID[which]);
    if (![Rank.Seven, Rank.Eight, Rank.Ace].includes(card.rank)) return;
    this.thinks += SAYS_MS;
    this.time.delayedCall(SAYS_MS, () => {
      if (this.play.winner === null && this.play.top === card) this.shout(({ hurt }) => hurt, Voice.QueenHurt);
    });
  }

  private shout(words: Said, voice: Voice): void {
    this.said = { words, left: HERS_MS };
    this.write();
    say(this, voice);
    this.tweens.killTweensOf(this.queen);
    this.queen.setY(QUEEN.y);
    this.tweens.add({ targets: this.queen, y: QUEEN.y - QUEEN.hops, duration: 90, yoyo: true, repeat: 1 });
  }

  private write(): void {
    const { cards } = texts();
    const isHis = this.play.turn === Side.Elfos && this.play.winner === null;
    this.title.setText(isHis ? (this.suits.isOpen ? cards.whichSuit : cards.yourTurn) : '');
    this.hint.setText(cards.hint);
    this.ranks.setText(`${cards.ranks} ${this.play.deck.length}`);
    if (this.said === null) this.hers.hide();
    else this.hers.say(this.said.words(cards), QUEEN.x + 30, QUEEN.y - 88, RED);
    if (this.barked === null) this.cards.hide();
    else this.cards.say(this.barked.words(cards), PILE.x, PILE.y - 74);
  }

  private soldierOf(card: Card): CardSoldier {
    const soldier = this.soldiers.get(card);
    if (soldier === undefined) throw new Error(`there is no soldier for ${card.rank} of ${card.suit}`);
    return soldier;
  }

  /** Everybody goes where he belongs: in a hand, on the pile or in the ranks. */
  private place(ms: number): void {
    const { hands, pile, deck, turn } = this.play;
    const { his } = this;
    const every = Math.min(HIS.every, HIS.width / Math.max(1, his.length - 1));
    his.forEach((card, i) => {
      const isChosen = i === this.chosen;
      const x = GAME_WIDTH / 2 + (i - (his.length - 1) / 2) * every;
      this.soldierOf(card).go({ x, y: HIS.y - (isChosen ? HIS.rises : 0), scale: 1, depth: DEPTH.his + i, isOpen: true, isDim: turn === Side.Elfos && !this.play.goes(card) }, ms);
    });
    const hers = hands[Side.Queen];
    const left = Math.ceil(hers.length / 2);
    hers.forEach((card, i) => {
      const isLeft = i < left;
      const many = isLeft ? left : hers.length - left;
      const nth = isLeft ? i : i - left;
      const x = QUEEN.x + (isLeft ? -1 : 1) * (HERS.from + nth * Math.min(HERS.every, HERS.most / Math.max(1, many)));
      this.soldierOf(card).go({ x, y: HERS.y, scale: HERS.scale, depth: DEPTH.hers - nth * 0.01, isOpen: false, isDim: false }, ms);
    });
    pile.forEach((card, i) => {
      const under = pile.length - 1 - i;
      this.soldierOf(card).go({ x: PILE.x - Math.min(under, 3) * 5, y: PILE.y - Math.min(under, 3) * 3, scale: PILE.scale, depth: DEPTH.pile + i * 0.01, isOpen: true, isDim: under > 0, isHidden: under > 3 }, ms);
    });
    if (this.wish !== null) this.wish.destroy();
    this.wish = this.play.wanted === null ? null : suitImage(this, this.play.wanted).setPosition(PILE.x + 52, PILE.y - 40).setDepth(DEPTH.words);
    const isAimed = this.chosen >= his.length;
    deck.forEach((card, i) => {
      const nth = deck.length - 1 - i;
      const shown = nth % RANKS.shown;
      const row = Math.floor(shown / RANKS.wide);
      const x = RANKS.x + ((shown % RANKS.wide) - (RANKS.wide - 1) / 2) * RANKS.every;
      const y = RANKS.y - row * RANKS.deep - (isAimed && nth === 0 ? HIS.rises : 0);
      this.soldierOf(card).go({ x, y, scale: RANKS.scale, depth: DEPTH.ranks - row, isOpen: false, isDim: false, isHidden: nth >= RANKS.shown }, ms);
    });
    this.ranks.setColor(isAimed ? Colour.Selected : Colour.Text);
  }

  /** The cards throw themselves on the loser: on the Queen, or into the face of the player. */
  private beat(isWon: boolean): void {
    const { RND } = Phaser.Math;
    const at = isWon ? { x: QUEEN.x, y: QUEEN.y - 4, aside: 46, up: 20, scale: 0.6 } : { x: GAME_WIDTH / 2, y: GAME_HEIGHT, aside: 220, up: 60, scale: 2.2 };
    let nth = 0;
    for (const soldier of this.soldiers.values()) {
      soldier.beat({ x: at.x + RND.between(-at.aside, at.aside), y: at.y - RND.between(0, at.up), scale: at.scale }, nth * BEAT.every, DEPTH.fray + nth);
      nth += 1;
    }
    this.time.addEvent({
      delay: BEAT.hits, repeat: Math.floor((ENDS_MS - BEAT.first) / BEAT.hits) - 1, startAt: -BEAT.first,
      callback: () => {
        playEffect(this, Asset.Slap);
        this.cameras.main.shake(90, isWon ? 0.004 : 0.014);
        if (isWon) this.queen.setAngle(RND.between(-14, 14));
      },
    });
  }

  private end(isWon: boolean): void {
    this.barked = null;
    this.write();
    this.ranks.setVisible(false);
    fadeOutMusic(this, ENDS_MS);
    this.beat(isWon);
    if (!isWon) {
      playEffect(this, Asset.Bad);
      this.shout(({ head }) => head, Voice.QueenHead);
      this.time.delayedCall(ENDS_MS, () => open(this, SceneKey.GameOver));
      return;
    }
    reach(Checkpoint.End);
    if (!hasFound(Collectable.Crown)) {
      keep(Collectable.Crown);
      this.found.show();
      this.icon.fill();
    }
    playEffect(this, Asset.Won);
    this.shout(({ wrong }) => wrong, Voice.QueenWrong);
    this.time.delayedCall(ENDS_MS, () => fadeTo(this, SceneKey.Epilogue, { ms: 1200, colour: [255, 255, 255] }));
  }
}
