import * as Phaser from 'phaser';
import { Asset, Walk } from '../assets';
import { FULL_HP } from '../health';
import { playBump, playEffect } from '../sound/effects';
import { Dish, Furniture, gapsOf, type Layout, TABLE_TOP } from '../tea/layout';
import type { HeadPlace } from '../tea/Duel';
import { type Controls, type Foe, FoeKind, type Lying, TeaEvent, type TeaParty } from '../tea/TeaParty';
import { onLanguageChange, texts } from '../text/language';
import { HealthBar } from '../ui/HealthBar';
import { holdKeys, KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';
import { fadeTo, pause } from './open';
import { acornTexture, BRANCH, branchTexture, candleTexture, flameTexture, nutTexture, peepTexture, poolTexture, SPLINTER, splinterTexture, SURFACE, tableTexture, trunkTexture } from './teaTextures';
import { SOLES, STILL } from './Walker';

const ELFOS_SCALE = 2;
const LEG_SPEED = 2.2;
/** The wood is further away than the tables. */
const WOOD = { width: 960, moves: 0.35 };
/** The host and his head are drawn bigger than all others. */
export const HOST_SCALE = 1.5;
/** The rules go in steps this small, or a fast dish would jump over a squirrel. */
const STEP = 1 / 60;
const DIES_MS = 1300;
const ROT = 0x9be15a;
const STEAM = 0xf4f1de;
/** Where a bee has its sting, from the middle of the picture, when it looks to the left. */
const STING = Phaser.Math.DegToRad(35);
/** When it stings it hangs its tail lower still. */
const TAIL_DOWN = Phaser.Math.DegToRad(30);
/** A click so near to somebody means them. */
const NEAR_CLICK = 40;
/** A click so far above his head means a jump. */
const ABOVE = 90;
/** So big the cup is drawn over him, or nobody would believe that he is under it. */
const HIDES = 1.25;
const BELOW = 30;
/** All that stands on something ends so far below its height in the rules: one line for everybody. */
export const LINE = 4;
/** His frames are empty below his soles: a little when he stands, more when he lies. */
export const FEET = { stands: LINE + 2, lies: LINE + 4 };
export const DEPTH = { behind: 1, table: 2, host: 2.5, lying: 3, foes: 4, elfos: 5, flying: 6, screen: 20 };

const DISH_PICTURE: Record<Dish, Asset> = { [Dish.Cup]: Asset.TeaCup, [Dish.Plate]: Asset.TeaPlate, [Dish.Head]: Asset.TeaHead };
const FOE_PICTURE: Record<FoeKind, Asset> = { [FoeKind.Squirrel]: Asset.TeaSquirrel, [FoeKind.Chipmunk]: Asset.TeaChipmunk, [FoeKind.Bee]: Asset.TeaBee };
const FURNITURE_PICTURE: Record<Exclude<Furniture, Furniture.Candle>, Asset> = { [Furniture.Pot]: Asset.TeaPot, [Furniture.Cake]: Asset.TeaCake };

export enum TeaPhase {
  Playing = 'playing',
  Dying = 'dying',
  Arriving = 'arriving',
  /** Elfos pokes the host. */
  Opening = 'opening',
  Won = 'won',
}

export interface TeaSnapshot {
  phase: TeaPhase;
  x: number;
  y: number;
  vy: number;
  hp: number;
  carries: Dish | null;
  hidden: boolean;
  foes: { kind: FoeKind; x: number; y: number; vx: number; vy: number; awake: boolean }[];
  lying: { dish: Dish; x: number; y: number }[];
  flying: number;
  acorns: { x: number; y: number }[];
  nuts: { x: number; y: number; vx: number; vy: number }[];
  /** The branches; one that has broken off has a time until it is there again. */
  boughs: { from: number; to: number; y: number; brittle: boolean; gone: number }[];
  /** The one with the hat, when he fights. */
  host: HostSnapshot | null;
}

export interface HostSnapshot {
  hp: number;
  head: HeadPlace;
  shots: { kind: string; x: number; y: number; vx: number; vy: number; rolling: boolean }[];
}

export type Shown = Map<number, Phaser.GameObjects.Image>;

/** What the tea party and the fight at its end have in common: Elfos on tables that are far too big for him, and all that he throws. */
export abstract class PartyScene<P extends TeaParty> extends Phaser.Scene {
  protected phase = TeaPhase.Playing;
  protected party!: P;
  private rest = 0;
  private pressed = { jump: false, down: false, use: false };
  /** Whom a click has pointed at: he turns there, and throws upwards if it is above him. */
  private aim: { run: number; up: boolean } | null = null;
  private wood!: Phaser.GameObjects.TileSprite;
  protected elfos!: Phaser.GameObjects.Sprite;
  protected shadow!: Phaser.GameObjects.Ellipse;
  protected carried!: Phaser.GameObjects.Image;
  private lying: Shown = new Map();
  private flying: Shown = new Map();
  private foes: Shown = new Map();
  private nuts: Shown = new Map();
  private boughs: Shown = new Map();
  private acorns: Shown = new Map();
  protected health!: HealthBar;
  private hint!: Phaser.GameObjects.Text;
  /** What is seen of him under the cup. */
  private peep!: Phaser.GameObjects.Image;
  private held!: Record<'left' | 'right' | 'up' | 'down', () => boolean>;

  constructor(key: SceneKey, protected readonly layout: Layout, private readonly startsAt: number) {
    super(key);
  }

  protected abstract makeParty(): P;

  /** What happens besides that Elfos is hurt, dies, jumps or throws. */
  protected abstract handle(event: TeaEvent): void;

  protected hostSnapshot(): HostSnapshot | null {
    return null;
  }

  /** Whom a click can mean, besides the animals. */
  protected targets(): readonly { x: number; y: number }[] {
    return this.party.foes;
  }

  snapshot(): TeaSnapshot {
    const { x, y, vy, hp, carries, hidden, foes, lying, flying, nuts, acorns, boughs } = this.party;
    return {
      phase: this.phase, x, y, vy, hp,
      carries: carries === null ? null : carries.dish,
      hidden,
      foes: foes.map((foe) => ({ kind: foe.kind, x: foe.x, y: foe.y, vx: foe.vx, vy: foe.vy, awake: foe.awake })),
      lying: lying.map(({ dish: kind, ...dish }) => ({ dish: kind, x: dish.x, y: dish.y })),
      flying: flying.length,
      acorns: acorns.map((acorn) => ({ x: acorn.x, y: acorn.y })),
      nuts: nuts.map((nut) => ({ x: nut.x, y: nut.y, vx: nut.vx, vy: nut.vy })),
      boughs: boughs.map(({ from, to, y: height, brittle, gone }) => ({ from, to, y: height, brittle, gone })),
      host: this.hostSnapshot(),
    };
  }

  create(): void {
    this.phase = TeaPhase.Playing;
    this.party = this.makeParty();
    this.rest = 0;
    this.pressed = { jump: false, down: false, use: false };
    this.aim = null;
    for (const shown of [this.lying, this.flying, this.foes, this.nuts, this.boughs, this.acorns]) shown.clear();
    this.cameras.main.setBounds(0, 0, Math.max(this.layout.width, GAME_WIDTH), GAME_HEIGHT);

    this.wood = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, this.mirroredWood()).setOrigin(0).setScrollFactor(0);
    this.layTables();
    this.shadow = this.add.ellipse(0, 0, 40, 8, 0x000000, 0.35).setDepth(DEPTH.lying);
    this.elfos = this.add.sprite(this.party.x, this.party.y, Asset.Elfos, STILL[Walk.Right]).setOrigin(0.5, SOLES).setScale(ELFOS_SCALE).setDepth(DEPTH.elfos);
    this.peep = this.add.image(0, 0, peepTexture(this)).setOrigin(0.5, 1).setDepth(DEPTH.elfos).setVisible(false);
    this.carried = this.add.image(0, 0, Asset.TeaCup).setDepth(DEPTH.elfos).setVisible(false);
    this.cameras.main.startFollow(this.elfos, true, 0.15, 0, -60, 0);
    this.health = new HealthBar(this, FULL_HP);
    this.hint = this.add.text(GAME_WIDTH / 2, 350, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(0.5).setStroke(Colour.Night, 4).setScrollFactor(0).setDepth(DEPTH.screen);
    onLanguageChange(this, () => this.showHint());
    this.showHint();

    this.held = {
      left: holdKeys(this, [KeyName.Left, KeyName.A]),
      right: holdKeys(this, [KeyName.Right, KeyName.D]),
      up: holdKeys(this, [KeyName.Up, KeyName.W]),
      down: holdKeys(this, [KeyName.Down, KeyName.S]),
    };
    onKey(this, [KeyName.Up, KeyName.W], () => {
      this.pressed.jump = true;
    });
    onKey(this, [KeyName.Down, KeyName.S], () => {
      this.pressed.down = true;
    });
    onKey(this, [KeyName.Space, KeyName.Enter], () => {
      this.pressed.use = true;
    });
    onKey(this, KeyName.Escape, () => pause(this));
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer) => this.click(pointer));
    this.draw();
  }

  override update(time: number, delta: number): void {
    if (this.phase === TeaPhase.Playing) {
      this.rest += delta / 1000;
      while (this.rest >= STEP && this.phase === TeaPhase.Playing) {
        this.rest -= STEP;
        this.show(this.party.step(STEP, this.controls()));
        this.pressed = { jump: false, down: false, use: false };
        this.aim = null;
      }
      this.draw(time);
    }
    this.wood.tilePositionX = Math.round((this.startsAt + this.cameras.main.scrollX) * WOOD.moves);
  }

  protected showHint(): void {
    const { teaHint, branchHint, cupHint } = texts();
    const { carries } = this.party;
    const hint = carries !== null && carries.dish === Dish.Cup ? cupHint : this.layout.branches.length > 0 ? `${teaHint}   ${branchHint}` : teaHint;
    this.hint.setText(this.phase === TeaPhase.Playing ? hint : '');
  }

  private controls(): Controls {
    const { aim, pressed } = this;
    const up = this.held.up();
    const hide = this.held.down() || this.holdsBelow();
    if (aim !== null) return { ...aim, ...pressed, hide };
    const run = Number(this.held.right()) - Number(this.held.left());
    return { run: run === 0 ? this.towardsPointer() : run, up, hide, ...pressed };
  }

  /** The button is held under his feet. */
  private holdsBelow(): boolean {
    const { isDown, x, y } = this.input.activePointer;
    return isDown && y > this.party.y + BELOW && Math.abs(x + this.cameras.main.scrollX - this.party.x) < NEAR_CLICK;
  }

  private towardsPointer(): number {
    const pointer = this.input.activePointer;
    if (!pointer.isDown) return 0;
    const away = pointer.x + this.cameras.main.scrollX - this.party.x;
    return Math.abs(away) < NEAR_CLICK ? 0 : Math.sign(away);
  }

  /** On a dish within reach he takes it, on somebody he throws at them, above his head he jumps, below his feet he drops from a branch. */
  private click(pointer: Phaser.Input.Pointer): void {
    const x = pointer.x + this.cameras.main.scrollX;
    const { party } = this;
    const near = (thing: { x: number; y: number }): boolean => Math.hypot(thing.x - x, thing.y - 20 - pointer.y) < NEAR_CLICK;
    if (party.carries === null) {
      if (party.lying.some((dish) => near(dish) && near(party)) || near(party)) this.pressed.use = true;
    } else if (near(party) || this.targets().some(near)) {
      this.pressed.use = true;
      const away = x - party.x;
      if (!near(party)) this.aim = { run: Math.sign(away), up: Math.abs(away) < party.y - pointer.y - 40 };
    }
    if (!this.pressed.use && pointer.y < party.y - ABOVE) this.pressed.jump = true;
    if (!this.pressed.use && pointer.y > party.y + BELOW) this.pressed.down = true;
  }

  private layTables(): void {
    const { tables, cheeses, puddles, solids, bones, trees } = this.layout;
    for (const x of trees) this.add.image(x, 0, trunkTexture(this)).setOrigin(0.5, 0);
    for (const table of tables) this.add.image(table.from, TABLE_TOP - SURFACE.feet, tableTexture(this, table)).setOrigin(0).setDepth(DEPTH.table);
    for (const { from, to } of cheeses) {
      this.add.image((from + to) / 2, TABLE_TOP + LINE, Asset.TeaCheese).setOrigin(0.5, 1).setDepth(DEPTH.table);
      this.add.image(from, TABLE_TOP, poolTexture(this, 'tea-slime', to - from, { rim: 0x2f7a2a, body: 0x6fd03c, shine: 0xd6ff9a })).setOrigin(0, 0.5).setDepth(DEPTH.table);
      this.rise((from + to) / 2, TABLE_TOP - 56, ROT, 900);
    }
    for (const { from, to } of puddles) {
      this.add.image(from, TABLE_TOP, poolTexture(this, 'tea-puddle', to - from, { rim: 0x5a2a10, body: 0xb8601e, shine: 0xffc878 })).setOrigin(0, 0.5).setDepth(DEPTH.table);
      this.rise((from + to) / 2, TABLE_TOP - 6, STEAM, 420);
    }
    for (const { from, to } of gapsOf(tables)) {
      this.add.image(from - SPLINTER.stub, TABLE_TOP - SURFACE.feet, splinterTexture(this, to - from, true)).setOrigin(0).setDepth(DEPTH.table);
      this.add.image(from - SPLINTER.stub, TABLE_TOP - SURFACE.feet, splinterTexture(this, to - from, false)).setOrigin(0).setDepth(DEPTH.flying);
    }
    for (const { from, to } of bones) this.layBones(from, to);
    for (const { kind, x, y, height } of solids) {
      if (kind === Furniture.Candle) this.lightCandle(x, y, height);
      else this.add.image(x, y + LINE, FURNITURE_PICTURE[kind]).setOrigin(0.5, 1).setDepth(DEPTH.table);
    }
  }

  private lightCandle(x: number, y: number, height: number): void {
    this.add.image(x, y + LINE, candleTexture(this)).setOrigin(0.5, 1).setDepth(DEPTH.lying);
    const top = y - height;
    const glow = this.add.circle(x, top - 6, 22, 0xffb040, 0.22).setDepth(DEPTH.lying);
    const flame = this.add.image(x, top + 2, flameTexture(this)).setOrigin(0.5, 1).setDepth(DEPTH.lying);
    this.tweens.add({ targets: flame, scaleY: 1.25, scaleX: 0.85, duration: 170, yoyo: true, repeat: -1 });
    this.tweens.add({ targets: glow, scale: 1.2, duration: 310, yoyo: true, repeat: -1 });
  }

  /** So close together that nobody thinks he could step between them. */
  private layBones(from: number, to: number): void {
    const count = Math.round((to - from) / 46);
    const wide = (to - from) / count;
    for (let i = 0; i < count; i++) {
      const x = from + (i + 0.5) * wide;
      if (i % 3 === 1) this.add.image(x, TABLE_TOP + LINE, Asset.TeaChicken).setOrigin(0.5, 1).setFlipX(i % 2 === 0).setDepth(DEPTH.table);
      else this.add.image(x, TABLE_TOP + LINE, Asset.TeaBones).setOrigin(0.5, 1).setFlipX(i % 2 === 0).setDepth(DEPTH.table);
    }
  }

  /** Steam over the hot tea, or the stink of the cheese. */
  private rise(x: number, y: number, colour: number, every: number): void {
    for (let i = 0; i < 3; i++) {
      const puff = this.add.rectangle(x + (i - 1) * 14, y, 4, 4, colour, 0.8).setDepth(DEPTH.lying);
      this.tweens.add({ targets: puff, y: y - 34, x: puff.x + (i % 2 === 0 ? 6 : -6), alpha: 0, scale: 2, delay: i * every * 0.6, duration: every * 3, repeat: -1 });
    }
  }

  /** The wood, and beside it the same seen in a mirror: so it goes on without a seam. */
  private mirroredWood(): string {
    const key = 'tea-wood-twice';
    if (this.textures.exists(key)) return key;
    const canvas = this.textures.createCanvas(key, WOOD.width * 2, GAME_HEIGHT);
    if (canvas === null) throw new Error(`cannot create the texture ${key}`);
    canvas.drawFrame(Asset.TeaWood, undefined, 0, 0);
    const { context } = canvas;
    context.save();
    context.scale(-1, 1);
    context.drawImage(canvas.canvas, 0, 0, WOOD.width, GAME_HEIGHT, -WOOD.width * 2, 0, WOOD.width, GAME_HEIGHT);
    context.restore();
    canvas.refresh();
    return key;
  }

  private show(events: readonly TeaEvent[]): void {
    for (const event of events) {
      if (event === TeaEvent.Throw) this.showHint();
      if (event === TeaEvent.Jump) playEffect(this, Asset.Hop);
      else if (event === TeaEvent.Throw || event === TeaEvent.Nut || event === TeaEvent.Mug) playEffect(this, Asset.Whoosh);
      else if (event === TeaEvent.Take) {
        playEffect(this, Asset.Key);
        this.showHint();
      } else if (event === TeaEvent.Hide || event === TeaEvent.Clink) playEffect(this, Asset.Clank);
      else if (event === TeaEvent.Break) playEffect(this, Asset.Smash);
      else if (event === TeaEvent.Crack) playEffect(this, Asset.Key);
      else if (event === TeaEvent.Snap) playBump(this);
      else if (event === TeaEvent.Bee || event === TeaEvent.Dive) playEffect(this, Asset.Buzz);
      else if (event === TeaEvent.Hit) playEffect(this, Asset.Squeak);
      else if (event === TeaEvent.Hurt || event === TeaEvent.Scald || event === TeaEvent.Fall) this.hurt(event);
      else if (event === TeaEvent.Heal) {
        this.health.show(this.party.hp);
        playEffect(this, Asset.Good);
      } else if (event === TeaEvent.Dead) this.die();
      else this.handle(event);
      if (this.phase !== TeaPhase.Playing) return;
    }
  }

  private hurt(event: TeaEvent): void {
    this.health.show(this.party.hp);
    this.cameras.main.shake(160, 0.01);
    if (event === TeaEvent.Scald) playEffect(this, Asset.Sizzle);
    else playBump(this);
  }

  private die(): void {
    this.phase = TeaPhase.Dying;
    this.carried.setVisible(false);
    this.elfos.stop();
    this.elfos.setFrame('lie/0').setAlpha(1);
    this.tweens.add({ targets: this.elfos, y: this.party.groundBelow + FEET.lies, duration: 250, ease: 'Quad.easeIn' });
    this.showHint();
    playEffect(this, Asset.Fall);
    fadeTo(this, SceneKey.GameOver, { ms: DIES_MS });
  }

  protected draw(time = 0): void {
    const { party } = this;
    this.drawElfos(time);
    this.sync(this.boughs, party.boughs.filter(({ gone }) => gone === 0), DEPTH.table, (bough) => branchTexture(this, bough), (image, { from, y, strain }) => image.setOrigin(0, 0).setPosition(from + (strain > 0 ? Math.sin(time / 18) * 2 : 0), y - BRANCH.feet), (image) => this.dropBough(image));
    this.sync(this.lying, party.lying, DEPTH.lying, ({ dish }) => DISH_PICTURE[dish], (image, { dish, x, y }) => image.setOrigin(0.5, 1).setPosition(x, y + LINE).setScale(dish === Dish.Head ? HOST_SCALE : 1), null);
    this.sync(this.flying, party.flying, DEPTH.flying, ({ dish }) => DISH_PICTURE[dish], (image, { dish, x, y, vx }) => image.setScale(dish === Dish.Head ? HOST_SCALE : 1).setPosition(x, y - 10).setAngle(dish === Dish.Plate ? Math.sin(time / 40) * 12 : (time * (vx < 0 ? -0.7 : 0.7)) % 360), (image) => this.shatter(image));
    this.sync(this.foes, party.foes, DEPTH.foes, ({ kind }) => FOE_PICTURE[kind], (image, foe) => this.drawFoe(image, foe, time), (image) => this.knockOut(image));
    this.sync(this.acorns, party.acorns, DEPTH.lying, () => acornTexture(this), (image, { x, y }) => image.setOrigin(0.5, 1).setPosition(x, y + Math.round(Math.sin(time / 260 + x) * 3)).setAngle(Math.sin(time / 420 + x) * 8), (image) => this.eatAcorn(image));
    this.sync(this.nuts, party.nuts, DEPTH.flying, () => nutTexture(this), (image, { x, y }) => image.setPosition(x, y - 6).setAngle((time * 0.5) % 360), null);
  }

  private drawElfos(time: number): void {
    const { party, elfos } = this;
    const way = party.facing < 0 ? Walk.Left : Walk.Right;
    elfos.setPosition(party.x, party.y + FEET.stands).setAlpha(party.isSafe && Math.floor(time / 70) % 2 === 0 ? 0.3 : 1);
    if (!party.onGround) {
      elfos.stop();
      elfos.setFrame(party.facing < 0 ? 'jump_left/0' : 'jump_right/0');
    } else if (party.running) {
      elfos.play(way, true);
      elfos.anims.timeScale = LEG_SPEED;
    } else {
      elfos.stop();
      elfos.setFrame(STILL[way]);
    }
    const ground = party.groundUnder;
    this.shadow.setPosition(party.x, (ground === null ? TABLE_TOP : ground) + LINE - 1).setVisible(ground !== null).setScale(party.onGround ? 1 : 0.6);
    const { carries } = party;
    this.carried.setVisible(carries !== null);
    if (carries !== null) this.carried.setTexture(DISH_PICTURE[carries.dish]).setScale(carries.dish === Dish.Head ? HOST_SCALE : 1).setOrigin(0.5, 1).setPosition(party.x, party.y - (party.onGround ? 39 : 36) + (party.running ? Math.round(Math.sin(time / 60)) : 0));
    this.elfos.setVisible(!party.hidden);
    this.peep.setVisible(party.hidden);
    this.carried.setFlipY(party.hidden);
    if (party.hidden) this.drawHidden(time);
  }

  /** The cup stands upside down over him, a little lifted, and he looks out below. */
  private drawHidden(time: number): void {
    const { x, y } = this.party;
    const blinks = time % 2600 < 130;
    const looks = Math.round(Math.sin(time / 700)) * 2;
    this.peep.setPosition(x + looks, y + LINE).setTexture(peepTexture(this, !blinks));
    this.carried.setScale(HIDES).setPosition(x + 3, y - 8 + (time % 1900 < 90 ? -2 : 0));
  }

  private drawFoe(image: Phaser.GameObjects.Image, { kind, x, y, vx, vy, diving }: Foe, time: number): void {
    if (kind === FoeKind.Bee) {
      const right = vx > 0;
      image.setFlipX(right).setPosition(x, y - 14 + Math.sin(time / 90) * 3);
      if (!diving) {
        image.setRotation(0).setScale(1, 1 + Math.sin(time / 18) * 0.06);
        return;
      }
      // Tail first: it flies where its sting points
      image.setFlipX(!right).setRotation(Phaser.Math.Angle.Wrap(Math.atan2(vy, vx) + (right ? TAIL_DOWN - STING : STING - Math.PI - TAIL_DOWN)));
      return;
    }
    image.setOrigin(0.5, 1).setPosition(x, y + LINE);
    if (kind === FoeKind.Squirrel) image.setFlipX(vx > 0).setAngle(vx === 0 ? 0 : Math.sin(time / 55) * 6);
    else image.setFlipX(this.party.x > x).setScale(1, 1 + Math.sin(time / 160) * 0.03);
  }

  /** Shows what there is, and lets go of what is there no more. */
  protected sync<T extends Pick<Lying, 'id'>>(
    shown: Shown, things: readonly T[], depth: number, texture: (thing: T) => string,
    place: (image: Phaser.GameObjects.Image, thing: T) => void, gone: ((image: Phaser.GameObjects.Image) => void) | null,
  ): void {
    const ids = new Set(things.map(({ id }) => id));
    for (const [id, image] of shown) {
      if (ids.has(id)) continue;
      shown.delete(id);
      if (gone !== null && this.isInView(image)) gone(image);
      else image.destroy();
    }
    for (const thing of things) {
      let image = shown.get(thing.id);
      if (image === undefined) {
        image = this.add.image(0, 0, texture(thing)).setDepth(depth);
        shown.set(thing.id, image);
      }
      place(image, thing);
    }
  }

  private isInView({ x, y }: { x: number; y: number }): boolean {
    const left = this.cameras.main.scrollX;
    return x > left && x < left + GAME_WIDTH && y > 0 && y < GAME_HEIGHT;
  }

  /** Whoever is hit flashes, sees stars, and tumbles towards the player and out of the picture. */
  private knockOut(image: Phaser.GameObjects.Image): void {
    const { x, y } = image;
    const middle = y - image.displayHeight / 2;
    const away = x < this.party.x ? -1 : 1;
    image.setOrigin(0.5).setPosition(x, middle).setDepth(DEPTH.screen - 1).setScale(1).setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(80, () => image.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
    for (let i = 0; i < 7; i++) {
      const way = (i / 7) * Math.PI * 2;
      const star = this.add.star(x, middle, 5, 3, 8, i % 2 === 0 ? 0xffe36e : 0xffffff).setDepth(DEPTH.flying);
      this.tweens.add({ targets: star, x: x + Math.cos(way) * 58, y: middle + Math.sin(way) * 46, angle: 200, scale: 0, duration: 480, ease: 'Quad.easeOut', onComplete: () => star.destroy() });
    }
    this.tweens.add({ targets: image, x: x + away * 130, angle: away * 900, scale: 2.4, delay: 80, duration: 1050 });
    this.tweens.chain({
      targets: image,
      tweens: [
        { y: middle - 110, delay: 80, duration: 400, ease: 'Quad.easeOut' },
        { y: GAME_HEIGHT + 90, duration: 650, ease: 'Quad.easeIn', onComplete: () => image.destroy() },
      ],
    });
  }

  /** The acorn grows and is gone, and sparks fly up around him. */
  private eatAcorn(image: Phaser.GameObjects.Image): void {
    const { x, y } = image;
    image.setDepth(DEPTH.flying);
    this.tweens.add({ targets: image, y: y - 26, scale: 1.8, alpha: 0, duration: 380, ease: 'Quad.easeOut', onComplete: () => image.destroy() });
    for (let i = 0; i < 8; i++) {
      const spark = this.add.rectangle(x + (i - 3.5) * 7, y + 6 + (i % 3) * 10, 4, 4, i % 2 === 0 ? 0xffe36e : 0x8dff7a).setDepth(DEPTH.flying);
      this.tweens.add({ targets: spark, y: spark.y - 44, alpha: 0, delay: (i % 4) * 50, duration: 520, onComplete: () => spark.destroy() });
    }
  }

  private dropBough(image: Phaser.GameObjects.Image): void {
    this.tweens.add({ targets: image, y: GAME_HEIGHT + 40, angle: 12, duration: 600, ease: 'Quad.easeIn', onComplete: () => image.destroy() });
  }

  /** A dish breaks into pieces, a head stays whole. */
  protected shatter(image: Phaser.GameObjects.Image): void {
    if (image.texture.key === Asset.TeaHead) {
      image.destroy();
      return;
    }
    const { RND } = Phaser.Math;
    for (let i = 0; i < 9; i++) {
      const size = RND.pick([4, 6]);
      const shard = this.add.rectangle(image.x, image.y, size, size, RND.pick([0xffffff, 0xd8dce8, 0x2f74e0])).setDepth(DEPTH.flying);
      this.tweens.add({ targets: shard, x: shard.x + RND.between(-50, 50), angle: 360, duration: 500 });
      this.tweens.chain({ targets: shard, tweens: [{ y: shard.y - RND.between(10, 50), duration: 180, ease: 'Quad.easeOut' }, { y: shard.y + 50, alpha: 0, duration: 320, ease: 'Quad.easeIn', onComplete: () => shard.destroy() }] });
    }
    image.destroy();
  }
}
