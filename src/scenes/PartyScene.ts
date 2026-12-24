import * as Phaser from 'phaser';
import { Asset, Walk } from '../assets';
import { playBump, playEffect } from '../sound/effects';
import { Dish, type Layout, TABLE_TOP, viewTop } from '../tea/layout';
import type { HeadPlace } from '../tea/Duel';
import { CHIPMUNK, type Controls, type Foe, FoeKind, type Lying, TeaEvent, type TeaParty } from '../tea/TeaParty';
import { onLanguageChange, texts } from '../text/language';
import { HealthBar } from '../ui/HealthBar';
import { holdKeys, KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { restore } from '../session';
import { SceneKey } from './keys';
import { fadeTo, pause } from './open';
import { acornTexture, BRANCH, branchTexture, CANOPY, canopyTexture, FOLIAGE, foliageTexture, nutTexture, peepTexture } from './teaTextures';
import { DEPTH, layTables, LINE } from './tables';
import { SOLES, STILL } from './Walker';

const ELFOS_SCALE = 2;
const LEG_SPEED = 2.2;
/** The wood is further away than the tables. */
const WOOD = { width: 960, moves: 0.35 };
/** The picture goes up after him so softly, in ms. */
const UP_MS = 170;
const PARTS_MS = 130;
const THIN = 0.4;
/** Below the middle of the leaves his feet are at most so far when he is in them. */
const INSIDE = 50;
/** The host and his head are drawn bigger than all others. */
export const HOST_SCALE = 1.5;
/** The middle of the skull is so high over the table when it rolls. */
export const HEAD_MIDDLE = 26;

/** The tint of a skull that is so hot, from 0 to 1. */
export function redHot(heat: number): number {
  return Phaser.Display.Color.GetColor(255, Math.round(255 - heat * 185), Math.round(255 - heat * 215));
}

/** The rules go in steps this small, or a fast dish would jump over a squirrel. */
const STEP = 1 / 60;
const DIES_MS = 1300;
/** The number of the leap in his pictures with his arms up, and where those to the left begin. */
const CARRYING = { leap: 3, left: 4 };
/** Squirrels are of the same kind of sheet as Elfos, with steps, a leap and raised arms; so big they are, and so long is a step. */
const ANIMAL = { scale: 1.5, step: 75 };
const STEPS = [0, 1, 2, 1];
const RAISED = 'cheer/0';

/** What a chipmunk does, in the order of its pictures, in which it looks to the left. */
enum Throw {
  Holds,
  SwingsBack,
  Throws,
  Reaches,
}

/** For so many seconds before the nut flies it swings its arm back, and then throws and reaches after the nut. It leans along by so many degrees. */
const THROWS = { swing: 0.5, throws: 0.1, reaches: 0.45, leans: { back: 7, ahead: -5 } };

/** Where a bee has its sting, from the middle of the picture, when it looks to the left. */
const STING = Phaser.Math.DegToRad(35);
/** When it stings it hangs its tail lower still. */
const TAIL_DOWN = Phaser.Math.DegToRad(30);
/** A click so near to somebody means them. */
const NEAR_CLICK = 40;
/** A click so far above his head means a jump. */
const ABOVE = 90;
const BELOW = 30;
/** His frames are empty below his soles: a little when he stands, more when he lies. */
/** How long, how far to the left and how far down. */
const FLEES: Record<FoeKind, { ms: number; by: number; down: number }> = { [FoeKind.Squirrel]: { ms: 1500, by: 520, down: 0 }, [FoeKind.Bee]: { ms: 900, by: 260, down: -300 }, [FoeKind.Chipmunk]: { ms: 900, by: 60, down: 320 } };
/** What nobody holds any more goes up a little, and then down to the table, where it breaks. */
const DROPS = { up: 12, upMs: 110, ms: 330, turns: 150, aside: 12 };
const SHARDS_MS = 500;
export const FEET = { stands: LINE + 2, lies: LINE + 4 };

const DISH_PICTURE: Record<Dish, Asset> = { [Dish.Cup]: Asset.TeaCup, [Dish.Plate]: Asset.TeaPlate, [Dish.Head]: Asset.TeaSkull };
const FOE_PICTURE: Record<FoeKind, Asset> = { [FoeKind.Squirrel]: Asset.TeaSquirrel, [FoeKind.Chipmunk]: Asset.TeaChipmunk, [FoeKind.Bee]: Asset.TeaBee };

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
  golden: { x: number; y: number } | null;
  nuts: { x: number; y: number; vx: number; vy: number; spent: boolean }[];
  /** How much still runs away or falls, when the party is over. */
  leaving: number;
  /** The branches; one that has broken off has a time until it is there again. */
  boughs: { from: number; to: number; y: number; brittle: boolean; gone: number }[];
  /** The one with the hat, when he fights. */
  host: HostSnapshot | null;
}

export interface HostSnapshot {
  /** Whether he still has his hat on. */
  hat: boolean;
  /** How hot the head is on his neck, and off it, from 0 to 1. */
  boiling: number;
  heat: number;
  hp: number;
  head: HeadPlace;
  shots: { kind: string; x: number; y: number; vx: number; vy: number; rolling: boolean }[];
  glares: { x: number; y: number; vx: number; vy: number }[];
}

export type Shown = Map<number, Phaser.GameObjects.Image>;

/** What the tea party and the fight at its end have in common: Elfos on tables that are far too big for him, and all that he throws. */
export abstract class PartyScene<P extends TeaParty> extends Phaser.Scene {
  protected phase = TeaPhase.Playing;
  /** From where the player has left it, not from the beginning. */
  protected goesOn = false;
  protected party!: P;
  private rest = 0;
  private pressed = { jump: false, down: false, use: false };
  /** Whom a click has pointed at: he turns there, and throws upwards if it is above him. */
  private aim: { run: number; up: boolean } | null = null;
  private wood!: Phaser.GameObjects.TileSprite;
  private canopy!: Phaser.GameObjects.TileSprite;
  /** The height he stood at last: the picture follows that, and not every jump. */
  private level = TABLE_TOP;
  protected elfos!: Phaser.GameObjects.Sprite;
  protected shadow!: Phaser.GameObjects.Ellipse;
  protected carried!: Phaser.GameObjects.Image;
  protected headTurn = 0;
  /** From 0 to 1. */
  protected headHeat = 0;
  /** Elfos with his arms up, instead of the other one, as long as he carries something. */
  private carrier!: Phaser.GameObjects.Image;
  private lying: Shown = new Map();
  private flying: Shown = new Map();
  private foes: Shown = new Map();
  private nuts: Shown = new Map();
  private boughs: Shown = new Map();
  private acorns: Shown = new Map();
  private golden: Shown = new Map();
  /** Who runs away, and what falls down. */
  protected leaving = new Set<Phaser.GameObjects.Image>();
  protected health!: HealthBar;
  private hint!: Phaser.GameObjects.Text;
  /** What is seen of him under the cup. */
  private peep!: Phaser.GameObjects.Image;
  private leaves: Phaser.GameObjects.Image[] = [];
  private sparks: Phaser.GameObjects.Star[] = [];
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
    const { x, y, vy, hp, carries, hidden, foes, lying, flying, nuts, acorns, golden, boughs } = this.party;
    return {
      phase: this.phase, x, y, vy, hp,
      carries: carries === null ? null : carries.dish,
      hidden,
      foes: foes.map((foe) => ({ kind: foe.kind, x: foe.x, y: foe.y, vx: foe.vx, vy: foe.vy, awake: foe.awake })),
      lying: lying.map(({ dish: kind, ...dish }) => ({ dish: kind, x: dish.x, y: dish.y })),
      flying: flying.length,
      acorns: acorns.map((acorn) => ({ x: acorn.x, y: acorn.y })),
      golden: golden === null ? null : { x: golden.x, y: golden.y },
      nuts: nuts.map((nut) => ({ spent: nut.spent, x: nut.x, y: nut.y, vx: nut.vx, vy: nut.vy })),
      boughs: boughs.map(({ from, to, y: height, brittle, gone }) => ({ from, to, y: height, brittle, gone })),
      leaving: this.leaving.size,
      host: this.hostSnapshot(),
    };
  }

  /** For the session. */
  keepState(): object | null {
    return this.phase === TeaPhase.Playing ? { party: this.party } : null;
  }

  create(): void {
    this.phase = TeaPhase.Playing;
    this.party = this.makeParty();
    this.goesOn = restore(this, { party: this.party });
    this.rest = 0;
    this.pressed = { jump: false, down: false, use: false };
    this.aim = null;
    this.sparks = [];
    this.leaves = [];
    for (const shown of [this.lying, this.flying, this.foes, this.nuts, this.boughs, this.acorns, this.golden]) shown.clear();
    this.leaving.clear();
    this.cameras.main.setBounds(0, this.layout.top, Math.max(this.layout.width, GAME_WIDTH), GAME_HEIGHT - this.layout.top);
    this.level = this.goesOn ? Math.min(TABLE_TOP, this.party.y) : TABLE_TOP;

    this.wood = this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, this.mirroredWood()).setOrigin(0).setScrollFactor(0);
    this.canopy = this.add.tileSprite(0, 0, GAME_WIDTH, CANOPY.height, canopyTexture(this)).setOrigin(0, 1).setScrollFactor(0);
    layTables(this, this.layout);
    this.hangLeaves();
    this.shadow = this.add.ellipse(0, 0, 40, 8, 0x000000, 0.35).setDepth(DEPTH.lying);
    this.elfos = this.add.sprite(this.party.x, this.party.y, Asset.Elfos, STILL[Walk.Right]).setOrigin(0.5, SOLES).setScale(ELFOS_SCALE).setDepth(DEPTH.elfos);
    this.carrier = this.add.image(0, 0, Asset.ElfosCarrying).setOrigin(0.5, SOLES).setScale(ELFOS_SCALE).setDepth(DEPTH.elfos).setVisible(false);
    this.carried = this.add.image(0, 0, Asset.TeaCup).setDepth(DEPTH.elfos).setVisible(false);
    this.peep = this.add.image(0, 0, peepTexture(this)).setDepth(DEPTH.elfos).setVisible(false);
    this.cameras.main.startFollow(this.elfos, true, 0.15, 0, -60, 0);
    this.cameras.main.scrollY = this.goesOn ? viewTop(this.level) : 0;
    this.health = new HealthBar(this, this.party.fullHp);
    if (this.goesOn) this.health.show(this.party.hp);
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
      this.settle(this.phase);
      this.lookUp(delta);
      this.partLeaves(delta);
    }
    const { scrollX, scrollY } = this.cameras.main;
    this.wood.tilePositionX = this.canopy.tilePositionX = Math.round((this.startsAt + scrollX) * WOOD.moves);
    this.wood.setY(Math.round(-scrollY * WOOD.moves));
    this.canopy.setY(this.wood.y + (scrollY < 0 ? CANOPY.over : 0));
  }

  /** The last picture of the game may have shown him blinking, or in the middle of a leap. */
  private settle(phase: TeaPhase): void {
    if (phase === TeaPhase.Playing) return;
    this.elfos.setAlpha(1);
    if (phase === TeaPhase.Arriving) this.elfos.play(Walk.Right, true);
  }

  /** The picture goes up with him when he stands on something high, and down when he falls. */
  private lookUp(delta: number): void {
    const { y, onGround } = this.party;
    if (onGround || y > this.level) this.level = y;
    const camera = this.cameras.main;
    const away = viewTop(this.level) - camera.scrollY;
    camera.scrollY = Math.abs(away) < 0.5 ? viewTop(this.level) : camera.scrollY + away * (1 - Math.exp(-delta / UP_MS));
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
    return isDown && y + this.cameras.main.scrollY > this.party.y + BELOW && Math.abs(x + this.cameras.main.scrollX - this.party.x) < NEAR_CLICK;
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
    const y = pointer.y + this.cameras.main.scrollY;
    const { party } = this;
    const near = (thing: { x: number; y: number }): boolean => Math.hypot(thing.x - x, thing.y - 20 - y) < NEAR_CLICK;
    if (party.carries === null) {
      if (party.lying.some((dish) => near(dish) && near(party)) || near(party)) this.pressed.use = true;
    } else if (near(party) || this.targets().some(near)) {
      this.pressed.use = true;
      const away = x - party.x;
      if (!near(party)) this.aim = { run: Math.sign(away), up: Math.abs(away) < party.y - y - 40 };
    }
    if (!this.pressed.use && y < party.y - ABOVE) this.pressed.jump = true;
    if (!this.pressed.use && y > party.y + BELOW) this.pressed.down = true;
  }

  private hangLeaves(): void {
    this.layout.leaves.forEach(({ x, y }, i) => {
      const leaves = this.add.image(x, y, foliageTexture(this, i % FOLIAGE.kinds)).setFlipX(i % 2 === 1).setDepth(DEPTH.leaves);
      this.leaves.push(leaves);
      this.tweens.add({ targets: leaves, y: y + 3, angle: i % 2 === 0 ? 1.2 : -1.2, delay: i * 170, duration: 1900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    });
    const { golden } = this.party;
    if (golden === null) return;
    // It glitters through the leaves
    for (let i = 0; i < 3; i++) {
      const spark = this.add.star(golden.x + (i - 1) * 13, golden.y - 14 - (i % 2) * 14, 4, 2, 7, 0xfff3a8).setDepth(DEPTH.leaves).setScale(0);
      this.sparks.push(spark);
      this.tweens.add({ targets: spark, scale: 1, angle: 90, delay: i * 430, duration: 260, yoyo: true, repeat: -1, repeatDelay: 900 });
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
    this.dropDish();
    this.elfos.stop();
    this.elfos.setFrame('lie/0').setAlpha(1);
    this.tweens.add({ targets: this.elfos, y: this.party.groundBelow + FEET.lies, duration: 250, ease: 'Quad.easeIn' });
    this.showHint();
    playEffect(this, Asset.Fall);
    fadeTo(this, SceneKey.GameOver, { ms: DIES_MS });
  }

  /** He lets go of what he carries, and it breaks on the table. */
  protected letFall(): void {
    const { party, carried } = this;
    if (party.carries !== null) {
      const { x, y } = carried.getCenter();
      this.breakDown(this.add.image(x, y, carried.texture.key).setDepth(DEPTH.flying));
      party.carries = null;
    }
    this.dropDish();
  }

  private breakDown(image: Phaser.GameObjects.Image): void {
    this.leaving.add(image);
    const { x, y } = image;
    this.tweens.add({ targets: image, x: x + DROPS.aside, angle: image.angle + DROPS.turns, duration: DROPS.upMs + DROPS.ms });
    this.tweens.chain({ targets: image, tweens: [
      { y: y - DROPS.up, duration: DROPS.upMs, ease: 'Quad.easeOut' },
      { y: TABLE_TOP + LINE - image.displayHeight / 2, duration: DROPS.ms, ease: 'Quad.easeIn', onComplete: () => {
        playEffect(this, Asset.Smash);
        this.shatter(image);
        this.time.delayedCall(SHARDS_MS, () => this.leaving.delete(image));
      } },
    ] });
  }

  /** The rules are over: nothing is in his hands any more. */
  protected dropDish(): void {
    this.carried.setVisible(false);
    this.carrier.setVisible(false);
    this.elfos.setVisible(true);
  }

  /** Whoever has jumped up into the leaves sees through them. Whoever goes by below does not learn that there is something. */
  private partLeaves(delta: number): void {
    const { x, y } = this.party;
    for (const leaves of this.leaves) {
      const isBehind = Math.abs(x - leaves.x) < FOLIAGE.width / 2 && y < leaves.y + INSIDE && y > leaves.y - FOLIAGE.height * 0.8;
      leaves.setAlpha(Phaser.Math.Linear(leaves.alpha, isBehind ? THIN : 1, Math.min(1, delta / PARTS_MS)));
    }
  }

  /** The golden acorn is his. */
  protected stopGlitter(): void {
    for (const spark of this.sparks) spark.destroy();
    this.sparks = [];
  }

  protected draw(time = 0): void {
    const { party } = this;
    this.drawElfos(time);
    this.sync(this.boughs, party.boughs.filter(({ gone }) => gone === 0), DEPTH.table, (bough) => branchTexture(this, bough), (image, { from, y, strain }) => image.setOrigin(0, 0).setPosition(from + (strain > 0 ? Math.sin(time / 18) * 2 : 0), y - BRANCH.feet), (image) => this.dropBough(image));
    this.sync(this.lying, party.lying, DEPTH.lying, ({ dish }) => DISH_PICTURE[dish], (image, { dish, x, y }) => {
      if (dish === Dish.Head) this.poseHead(image, x, y);
      else image.setOrigin(0.5, 1).setPosition(x, y + LINE);
    }, null);
    this.sync(this.flying, party.flying, DEPTH.flying, ({ dish }) => DISH_PICTURE[dish], (image, { dish, x, y, vx }) => {
      if (dish === Dish.Head) this.rollHead(image, x, y, vx);
      else image.setPosition(x, y - 10).setAngle(dish === Dish.Plate ? Math.sin(time / 40) * 12 : (time * (vx < 0 ? -0.7 : 0.7)) % 360);
    }, (image) => this.shatter(image));
    this.sync(this.foes, party.foes, DEPTH.foes, ({ kind }) => FOE_PICTURE[kind], (image, foe) => this.drawFoe(image, foe, time), (image) => this.knockOut(image));
    this.sync(this.acorns, party.acorns, DEPTH.lying, () => acornTexture(this), (image, { x, y }) => image.setOrigin(0.5, 1).setPosition(x, y + Math.round(Math.sin(time / 260 + x) * 3)).setAngle(Math.sin(time / 420 + x) * 8), (image) => this.eatAcorn(image));
    this.sync(this.golden, party.golden === null ? [] : [party.golden], DEPTH.lying, () => acornTexture(this, true), (image, { x, y }) => image.setOrigin(0.5, 1).setPosition(x, y + LINE).setAngle(Math.sin(time / 420) * 6), (image) => this.eatAcorn(image));
    this.sync(this.nuts, party.nuts, DEPTH.flying, () => nutTexture(this), (image, { x, y }) => image.setPosition(x, y - 6).setAngle((time * 0.5) % 360), null);
  }

  /** The skull stays turned as it was when it stopped, whether it lies, is carried or flies; hot it is red. */
  protected poseHead(image: Phaser.GameObjects.Image, x: number, y: number): void {
    image.setOrigin(0.5).setScale(HOST_SCALE).setPosition(x, y - HEAD_MIDDLE).setAngle(this.headTurn).setTint(redHot(this.headHeat));
  }

  /** As far round as it goes. */
  protected rollHead(image: Phaser.GameObjects.Image, x: number, y: number, vx: number): void {
    this.headTurn += (vx / 60) * 2.2;
    this.poseHead(image, x, y);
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
    const top = party.y - (party.onGround ? 42 : 44) + (party.running ? Math.round(Math.sin(time / 60)) : 0);
    if (carries !== null) {
      this.carried.setTexture(DISH_PICTURE[carries.dish]);
      if (carries.dish === Dish.Head) this.poseHead(this.carried, party.x, top - LINE);
      else this.carried.setScale(1).setAngle(0).clearTint().setOrigin(0.5, 1).setPosition(party.x, top);
    }
    const isCarrying = carries !== null && !party.hidden;
    // The name of a frame ends with the number of the step
    const step = party.onGround ? Number(elfos.frame.name.slice(-1)) : CARRYING.leap;
    this.carrier.setVisible(isCarrying).setAlpha(elfos.alpha).setPosition(elfos.x, elfos.y).setFrame(step + (party.facing < 0 ? CARRYING.left : 0));
    this.elfos.setVisible(!party.hidden && !isCarrying);
    this.peep.setVisible(party.hidden);
    this.carried.setFlipY(party.hidden);
    if (party.hidden) this.drawHidden(time);
  }

  /** The cup stands upside down over him, and his eyes look out of the middle of it. */
  private drawHidden(time: number): void {
    const { x, y } = this.party;
    const blinks = time % 2600 < 130;
    const looks = Math.round(Math.sin(time / 700)) * 2;
    const top = y + LINE - (time % 1900 < 90 ? 2 : 0);
    this.peep.setPosition(x + looks, top - 11).setTexture(peepTexture(this, !blinks));
    this.carried.setPosition(x + 2, top);
  }

  private drawFoe(image: Phaser.GameObjects.Image, foe: Foe, time: number): void {
    const { kind, x, y, vx, vy, diving } = foe;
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
    if (kind === FoeKind.Chipmunk) {
      this.drawThrower(image, foe);
      return;
    }
    image.setFrame(this.squirrelFrame(foe, time)).setOrigin(0.5, SOLES).setScale(ANIMAL.scale).setPosition(x, y + LINE);
  }

  private squirrelFrame({ vx, vy }: Foe, time: number): string {
    const way = vx > 0 ? 'right' : 'left';
    if (vy !== 0) return `jump_${way}/0`;
    return `${way}/${vx === 0 ? 1 : STEPS[Math.floor(time / ANIMAL.step) % STEPS.length]}`;
  }

  /** One sees that a nut is coming. */
  private drawThrower(image: Phaser.GameObjects.Image, { x, y, wait, awake }: Foe): void {
    const { swing, throws, reaches, leans } = THROWS;
    const thrown = CHIPMUNK.every - wait;
    let frame = Throw.Holds;
    let lean = 0;
    if (awake && thrown < throws) [frame, lean] = [Throw.Throws, 0];
    else if (awake && thrown < reaches) [frame, lean] = [Throw.Reaches, leans.ahead * (1 - (thrown - throws) / (reaches - throws))];
    // Further and further back, until it throws
    else if (awake && wait > 0 && wait < swing) [frame, lean] = [Throw.SwingsBack, leans.back * (1 - wait / swing)];
    const isRight = this.party.x > x;
    image.setFrame(frame).setFlipX(isRight).setAngle(isRight ? -lean : lean).setOrigin(0.5, 1).setPosition(x, y + LINE + 1);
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
    const top = this.cameras.main.scrollY;
    return x > left && x < left + GAME_WIDTH && y > top && y < top + GAME_HEIGHT;
  }

  /** Nobody disturbs what comes now: the squirrels run away, the bees fly off, the chipmunks jump down, and what is in the air falls and breaks. */
  protected scatter(): void {
    const { party } = this;
    for (const { id, kind } of party.foes) {
      const image = this.foes.get(id);
      if (image === undefined) continue;
      const { x, y } = image;
      const { ms, by, down } = FLEES[kind];
      this.leaving.add(image);
      const gone = (): void => {
        this.leaving.delete(image);
        image.destroy();
      };
      if (kind === FoeKind.Bee) this.tweens.add({ targets: image.setFlipX(false).setRotation(0), x: x - by, y: y + down, duration: ms, ease: 'Quad.easeIn', onComplete: gone });
      else if (kind === FoeKind.Chipmunk) this.tweens.add({ targets: image.setDepth(DEPTH.screen - 1), x: x - by, y: { value: y + down, ease: 'Back.easeIn' }, angle: -160, duration: ms, onComplete: gone });
      else {
        image.setY(TABLE_TOP + LINE);
        this.tweens.add({ targets: image, x: x - by, duration: ms, onUpdate: () => image.setFrame(`left/${STEPS[Math.floor(this.time.now / ANIMAL.step) % STEPS.length]}`), onComplete: gone });
      }
    }
    for (const image of this.flying.values()) {
      if (image.texture.key === Asset.TeaSkull) this.tweens.add({ targets: image, alpha: 0, duration: 200, onComplete: () => image.destroy() });
      else this.breakDown(image);
    }
    for (const nut of this.nuts.values()) this.tweens.add({ targets: nut, y: TABLE_TOP, alpha: { value: 0, delay: DROPS.ms, duration: 150 }, duration: DROPS.ms, ease: 'Quad.easeIn', onComplete: () => nut.destroy() });
    for (const shown of [this.nuts, this.flying, this.foes]) shown.clear();
    [party.foes, party.nuts, party.flying] = [[], [], []];
  }

  /** Whoever is hit flashes, sees stars, and tumbles towards the player and out of the picture. */
  private knockOut(image: Phaser.GameObjects.Image): void {
    const { x, y } = image;
    const middle = y - image.displayHeight / 2;
    // It throws up its arms
    if (image.texture.has(RAISED)) image.setFrame(RAISED);
    else if (image.texture.key === Asset.TeaChipmunk) image.setFrame(Throw.Throws);
    const { scaleX: scale } = image;
    const away = x < this.party.x ? -1 : 1;
    image.setOrigin(0.5).setPosition(x, middle).setDepth(DEPTH.screen - 1).setScale(scale).setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(80, () => image.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
    for (let i = 0; i < 7; i++) {
      const way = (i / 7) * Math.PI * 2;
      const star = this.add.star(x, middle, 5, 3, 8, i % 2 === 0 ? 0xffe36e : 0xffffff).setDepth(DEPTH.flying);
      this.tweens.add({ targets: star, x: x + Math.cos(way) * 58, y: middle + Math.sin(way) * 46, angle: 200, scale: 0, duration: 480, ease: 'Quad.easeOut', onComplete: () => star.destroy() });
    }
    this.tweens.add({ targets: image, x: x + away * 130, angle: away * 900, scale: scale * 2.4, delay: 80, duration: 1050 });
    this.tweens.chain({
      targets: image,
      tweens: [
        { y: middle - 110, delay: 80, duration: 400, ease: 'Quad.easeOut' },
        { y: this.cameras.main.scrollY + GAME_HEIGHT + 90, duration: 650, ease: 'Quad.easeIn', onComplete: () => image.destroy() },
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
    this.tweens.add({ targets: image, y: image.y + GAME_HEIGHT, angle: 12, duration: 600, ease: 'Quad.easeIn', onComplete: () => image.destroy() });
  }

  /** A dish breaks into pieces, a head stays whole. */
  protected shatter(image: Phaser.GameObjects.Image): void {
    if (image.texture.key === Asset.TeaSkull) {
      image.destroy();
      return;
    }
    const { RND } = Phaser.Math;
    for (let i = 0; i < 9; i++) {
      const size = RND.pick([4, 6]);
      const shard = this.add.rectangle(image.x, image.y, size, size, RND.pick([0xffffff, 0xd8dce8, 0x2f74e0])).setDepth(DEPTH.flying);
      this.tweens.add({ targets: shard, x: shard.x + RND.between(-50, 50), angle: 360, duration: SHARDS_MS });
      this.tweens.chain({ targets: shard, tweens: [{ y: shard.y - RND.between(10, 50), duration: 180, ease: 'Quad.easeOut' }, { y: shard.y + 50, alpha: 0, duration: 320, ease: 'Quad.easeIn', onComplete: () => shard.destroy() }] });
    }
    image.destroy();
  }
}
