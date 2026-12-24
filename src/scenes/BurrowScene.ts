import * as Phaser from 'phaser';
import { Asset, Walk } from '../assets';
import { Burrow, BurrowEvent, ELFOS, Mood, NOSE, type Squirrel, THROWER, WATCH } from '../oak/Burrow';
import { Owl, OWL_HP, OwlMood } from '../oak/Owl';
import { ARENA, BREAKS, DOORS, GATES, GRIN, LEAVES, LEDGES, PERCHES, ROUND, Side } from '../oak/shaft';
import { Checkpoint, Collectable, hasDr47, healthFor, keep, reach, readSave } from '../save';
import { playBump, playEffect } from '../sound/effects';
import { say, Voice } from '../sound/voices';
import { fadeOutMusic, playMusic } from '../sound/music';
import { texts } from '../text/language';
import { Bubble } from '../ui/Bubble';
import { CollectableIcon } from '../ui/CollectableIcon';
import { HealthBar } from '../ui/HealthBar';
import { Note, NotePlace } from '../ui/Note';
import { holdKeys, KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, NEON, textStyle } from '../view';
import { darkAt, darkTexture } from './dark';
import { Edges } from './edges';
import { restore } from '../session';
import { SceneKey } from './keys';
import { fadeTo, open, pause } from './open';
import { castShadow, strikeThrough } from './owl';
import { nutTexture } from './teaTextures';
import { BentPicture, heightOf, MIDDLE, type Seen, seen, Trunk } from './trunk';
import { SOLES, STILL } from './Walker';

const DEPTH = { sky: 0, behind: 1, wall: 2, rooms: 3, ledges: 4, squirrels: 5, elfos: 6, leaves: 7, dark: 8, glow: 9, head: 9.5, beam: 10, edges: 11, words: 12, veil: 14 };
const SCALE = 1.5;
const SINKS = 5;
const LEG_SPEED = 2.2;
/** His feet are so far down in the picture, and in the fight, where there is nothing below. */
const VIEW = { feet: 205, arena: 265, follows: 7 };
const SQUIRREL = { scale: 1.4, step: 75 };
const STEPS = [0, 1, 2, 1];
/** A ledge in its picture. */
const LEDGE = { top: 3, height: 24 };
/** Where his hand glows, from his feet: hanging down, and stretched out while he shoots. The picture for that has the hand at the right. */
const HAND = { down: { x: 9, y: -13 }, out: { x: 17, y: -14 }, seconds: 0.35, frame: 1, origin: 16 / 40 };
/** After a shot there is so much less light. */
const DIM = 0.42;
const HINT_MS = 9000;
/** Eyes glow only where one can hardly see their squirrel any more: from so dark on, and fully from so dark on. */
const EYES = { from: 0.7, full: 0.95 };
/** Where the eye that is nearer to us begins in the picture of a squirrel that looks to the right, from the middle and the top; the other one is a little ahead of it. */
const EYE_AT = { stands: { x: 0, y: 13 }, steps: { x: 0, y: 14 }, leaps: { x: 2, y: 13 }, ahead: 3 };
const NUT = { scale: 1.3, turns: 420 };
const KILLER_MS = 3600;
const DIES_MS = 1100;
const WINS_MS = 3600;
const NEAR = 8;
const ABOVE = 34;
/** A click so near to a squirrel or to the owl is a shot. */
const CLICK = 46;
/** The big holes, and her head in them. */
const GATE = { width: 128, height: 172, head: 1.25, y: 84 };
/** The light of the moon in the holes to the outside is seen from far away; the part of their picture that is open. */
const MOONLIGHT = { colour: 0x5f7fd8, alpha: 0.3, width: 0.56, height: 0.62 };
/** The floors go so far to both sides, in so long pieces; their colours, from the top down. */
const FLOOR = { sees: 370, step: 10, boards: [[0x2a140c, 0, 22], [0xd98f4e, 0, 3], [0x8a4f2a, 3, 14], [0x5c3018, 11, 15]] } as const;
const SKY = { y: -60, sinks: 0.1, far: 0.35, moon: { x: 470, y: 95 } };

/** The squirrels live here. */
const ROOMS: readonly (readonly [asset: Asset, x: number, floor: number, up?: number])[] = [
  [Asset.OakBed, 690, 360], [Asset.OakPortrait, 690, 360, 78], [Asset.OakDresser, 560, 360], [Asset.OakTable, 1130, 360], [Asset.OakPortrait2, 1130, 360, 92], [Asset.OakArmchair, 1230, 360],
  [Asset.Cat1, 1390, 360, 80], [Asset.OakBed, 1450, 360], [Asset.OakDresser, 200, 360], [Asset.OakPortrait, 90, 360, 85], [Asset.OakArmchair, 20, 360],
  [Asset.OakTable, 620, 800], [Asset.OakPortrait2, 620, 800, 95], [Asset.OakArmchair, 720, 800], [Asset.OakBed, 1010, 800], [Asset.Cat2, 1010, 800, 80], [Asset.OakDresser, 1110, 800],
  [Asset.OakPortrait, 1330, 800, 80], [Asset.OakBed, 1380, 800], [Asset.OakTable, 60, 800], [Asset.Cat1, 60, 800, 100], [Asset.OakArmchair, 160, 800],
  [Asset.OakPortrait, 1310, 560, 30], [Asset.OakPortrait2, 1040, 1010, 30], [Asset.Cat2, 830, 1100, 20], [Asset.OakPortrait, 900, 1290, 60],
  [Asset.OakDresser, 480, 1500], [Asset.OakArmchair, 560, 1500], [Asset.OakTable, 1000, 1500], [Asset.OakBed, 1530, 1500],
];

export enum BurrowPhase {
  Playing = 'playing',
  Dead = 'dead',
  Won = 'won',
}

export interface BurrowSnapshot {
  phase: BurrowPhase;
  side: Side;
  x: number;
  y: number;
  hp: number;
  reload: number;
  hidden: boolean;
  squirrels: { mood: Mood; x: number; y: number }[];
  owl: { hp: number; mood: OwlMood; gate: number } | null;
  nuts: { x: number; y: number }[];
  /** How strong the edges of the picture are red, and blue. */
  edges: { red: number; mist: number };
  /** How much of the light there is. */
  light: number;
}

/** What is fastened to the trunk on one of its sides. */
interface Fixture {
  image: Phaser.GameObjects.Image;
  side: Side;
  x: number;
  y: number;
  /** Zero is flat on the wall: that gets narrower where the trunk turns away. */
  out: number;
  depth: number;
  /** Of its picture in the middle; a ledge is cut to its width instead. */
  size?: { x: number; y: number };
  /** What lies flat on the wall inside is seen by this instead of its image. */
  bent?: BentPicture;
}

/** Through the dark oak, floor by floor, in and out, and down to the owl. */
export class BurrowScene extends Phaser.Scene {
  private phase = BurrowPhase.Playing;
  private burrow!: Burrow;
  private trunk!: Trunk;
  private sky: Phaser.GameObjects.Image[] = [];
  private moon!: Phaser.GameObjects.Image;
  private fixtures: Fixture[] = [];
  private floors!: Phaser.GameObjects.Graphics;
  private head!: Phaser.GameObjects.Image;
  private grin!: { eyes: Phaser.GameObjects.Image; smile: Phaser.GameObjects.Image; glass: Phaser.GameObjects.Graphics };
  private throwers: Phaser.GameObjects.Image[] = [];
  private nuts = new Map<number, Phaser.GameObjects.Image>();
  private edges!: Edges;
  private squirrels = new Map<number, Phaser.GameObjects.Image>();
  private eyes!: Phaser.GameObjects.Graphics;
  private elfos!: Phaser.GameObjects.Sprite;
  private shooter!: Phaser.GameObjects.Image;
  private hand!: Phaser.GameObjects.Container;
  private dark!: Phaser.GameObjects.Image;
  private beam!: Phaser.GameObjects.Graphics;
  private veil!: Phaser.GameObjects.Rectangle;
  private health!: HealthBar;
  private owlHealth: HealthBar | null = null;
  private icon!: CollectableIcon;
  private found!: Note;
  private hint!: Phaser.GameObjects.Text;
  private speech: Bubble | null = null;
  private hintSeen = false;
  /** It is told how to get at the owl. */
  private lures = false;
  private top = 0;
  private pressed = { jump: false, shoot: false, enter: false };
  private held!: Record<'left' | 'right' | 'jump', () => boolean>;

  constructor() {
    super(SceneKey.Burrow);
  }

  snapshot(): BurrowSnapshot {
    const { side, x, y, hp, reload, isHidden, squirrels, owl, nuts } = this.burrow;
    return {
      phase: this.phase, side, x, y, hp, reload, hidden: side === Side.Outside && isHidden,
      squirrels: squirrels.map(({ mood, x: at, y: down }) => ({ mood, x: at, y: down })),
      owl: owl === null ? null : { hp: owl.hp, mood: owl.mood, gate: owl.gate },
      nuts: nuts.map(({ x: at, y: down }) => ({ x: at, y: down })),
      edges: this.edges.shown,
      light: this.light,
    };
  }

  /** For the session. */
  keepState(): object | null {
    const { burrow, hintSeen } = this;
    return this.phase === BurrowPhase.Playing ? { owl: burrow.owl, hasOwl: burrow.owl !== null, burrow: { ...burrow, owl: null }, hintSeen } : null;
  }

  create(): void {
    const save = readSave();
    const inArena = save !== null && save.checkpoint === Checkpoint.Arena;
    if (!inArena) reach(Checkpoint.Burrow);
    this.phase = BurrowPhase.Playing;
    this.burrow = new Burrow(healthFor(Collectable.Marbles));
    if (inArena) this.burrow.beginInArena();
    const kept = { owl: new Owl(), hasOwl: false, burrow: this.burrow, hintSeen: false };
    const goesOn = restore(this, kept);
    this.burrow.owl = kept.hasOwl ? kept.owl : null;
    this.top = this.wantedTop();
    this.pressed = { jump: false, shoot: false, enter: false };
    this.hintSeen = kept.hintSeen;
    this.lures = false;
    this.owlHealth = null;
    this.fixtures = [];
    this.squirrels.clear();
    this.nuts.clear();
    this.cameras.main.setBackgroundColor('#040208').fadeIn(500);
    playMusic(this, inArena ? Asset.BossMusic : Asset.OakMusic);

    this.sky = [0, 1].map(() => this.add.image(0, SKY.y, Asset.Sky).setOrigin(0).setDepth(DEPTH.sky));
    this.moon = this.add.image(0, SKY.moon.y, Asset.Moon).setDepth(DEPTH.sky);
    this.trunk = new Trunk(this);
    this.trunk.picture.setDepth(DEPTH.wall);
    this.furnish();
    this.eyes = this.add.graphics().setDepth(DEPTH.glow);
    this.elfos = this.add.sprite(MIDDLE, 0, Asset.Elfos, STILL[Walk.Right]).setOrigin(0.5, SOLES).setScale(SCALE).setDepth(DEPTH.elfos);
    this.shooter = this.add.image(MIDDLE, 0, Asset.ElfosPoke, HAND.frame).setOrigin(HAND.origin, SOLES).setScale(SCALE).setDepth(DEPTH.elfos);
    this.dark = this.add.image(0, 0, darkTexture(this)).setDepth(DEPTH.dark);
    this.hand = this.add.container(0, 0, [[11, 0.18], [7, 0.35], [4, 0.9]].map(([radius, alpha]) => this.add.circle(0, 0, radius, 0xff3030, alpha))).setDepth(DEPTH.glow);
    this.beam = this.add.graphics().setDepth(DEPTH.beam);
    this.edges = new Edges(this, DEPTH.edges);
    this.veil = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000).setOrigin(0).setAlpha(0).setDepth(DEPTH.veil);
    this.health = new HealthBar(this, this.burrow.full);
    if (goesOn) this.health.show(this.burrow.hp);
    if (kept.hasOwl) {
      this.showOwlHealth(kept.owl.hp);
      this.breakLedges((fixture) => {
        fixture.y = ARENA + 200;
      });
    }
    this.icon = new CollectableIcon(this, Collectable.Marbles);
    this.found = new Note(this, NotePlace.Top, () => texts().collectableFound);
    this.hint = this.add.text(GAME_WIDTH / 2, 344, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(0.5).setStroke(Colour.Night, 4).setDepth(DEPTH.words);
    this.time.delayedCall(HINT_MS, () => {
      this.hintSeen = true;
    });
    if (hasDr47() && !inArena && !goesOn) this.boast();
    this.listen();
    this.draw(0);
  }

  private listen(): void {
    const jumps = [KeyName.Up, KeyName.W];
    this.held = { left: holdKeys(this, [KeyName.Left, KeyName.A]), right: holdKeys(this, [KeyName.Right, KeyName.D]), jump: holdKeys(this, jumps) };
    onKey(this, jumps, () => {
      this.pressed.jump = true;
    });
    onKey(this, KeyName.Space, () => {
      this.pressed.shoot = true;
    });
    onKey(this, [KeyName.Down, KeyName.S], () => {
      this.pressed.enter = true;
    });
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer) => this.click(pointer));
    onKey(this, KeyName.Escape, () => pause(this));
  }

  /** On an enemy or the glass it is Space, on a hole where he stands it is S, and above him it is a jump. */
  private click({ x, y }: Phaser.Input.Pointer): void {
    const { burrow } = this;
    const isAt = (at: number, down: number, near = CLICK): boolean => {
      const spot = this.spotOf(at, down);
      return Math.abs(spot.x - x) < near && Math.abs(spot.y - y) < near;
    };
    const isEnemy = burrow.side === Side.Inside && burrow.squirrels.some((squirrel) => isAt(squirrel.x, squirrel.y - 12));
    const isOwl = burrow.owl !== null && isAt(GATES[burrow.owl.gate], ARENA - GATE.y, 80);
    const isGlass = burrow.side === Side.Inside && !burrow.grin.gone && !burrow.onGround && isAt(GRIN.x, GRIN.y);
    if (isEnemy || isOwl || isGlass) this.pressed.shoot = true;
    else if (burrow.atDoor && isAt(burrow.x, burrow.y - 34, 34)) this.pressed.enter = true;
    else if (y + this.top < burrow.y - ABOVE) this.pressed.jump = true;
  }

  private furnish(): void {
    const fix = (side: Side, asset: Asset, x: number, y: number, depth: number, origin: number, out = 0): Phaser.GameObjects.Image => {
      const image = this.add.image(0, 0, asset).setOrigin(0.5, origin);
      this.fixtures.push({ image, side, x, y, out, depth });
      return image;
    };
    for (const [asset, x, floor, up = 0] of ROOMS) fix(Side.Inside, asset, x, floor - up, DEPTH.rooms, 1);
    for (const { x, y } of DOORS) for (const side of [Side.Inside, Side.Outside]) fix(side, Asset.Hollow, x, y + 6, DEPTH.rooms, 1).setScale(0.86);
    for (const x of GATES) fix(Side.Inside, Asset.Hollow, x, ARENA + 4, DEPTH.rooms, 1).setDisplaySize(GATE.width, GATE.height);
    this.head = fix(Side.Inside, Asset.OwlHead, 0, 0, DEPTH.glow, 0.5, 60).setVisible(false);
    fix(Side.Inside, Asset.CatFrame, GRIN.x, GRIN.y, DEPTH.rooms, 0.5);
    this.grin = {
      smile: fix(Side.Inside, Asset.CatSmile, GRIN.x, GRIN.y + 9, DEPTH.glow, 0.5),
      eyes: fix(Side.Inside, Asset.CatEyes, GRIN.x, GRIN.y - 9, DEPTH.glow, 0.5),
      glass: this.add.graphics().setDepth(DEPTH.rooms),
    };
    for (const { x, y } of LEAVES) fix(Side.Outside, Asset.OakLeaves, x, y + 14, DEPTH.leaves, 1, 30).setScale(1.12);
    this.floors = this.add.graphics().setDepth(DEPTH.ledges);
    for (const { side, x, y, width } of LEDGES) {
      if (width === ROUND) continue;
      const image = this.add.image(0, 0, Asset.OakLedge).setOrigin(0, LEDGE.top / 28);
      this.fixtures.push({ image, side, x, y, out: width, depth: DEPTH.ledges });
      image.setData('ledge', true);
    }
    for (const { x, y } of PERCHES) {
      const image = this.add.image(0, 0, Asset.OakLedge).setOrigin(0, LEDGE.top / 28).setData('ledge', true).setData('perch', true);
      this.fixtures.push({ image, side: Side.Inside, x, y, out: 60, depth: DEPTH.ledges });
    }
    for (const fixture of this.fixtures) if (fixture.image.getData('ledge') !== true) fixture.size = { x: fixture.image.scaleX, y: fixture.image.scaleY };
    for (const fixture of this.fixtures) {
      const { image, side, out, depth } = fixture;
      const isLedge = image.getData('ledge') === true;
      if (side === Side.Inside && (isLedge || depth === DEPTH.rooms)) fixture.bent = new BentPicture(this, image, isLedge ? out : image.displayWidth, image.displayHeight);
    }
    this.throwers = PERCHES.map(() => this.add.image(0, 0, Asset.TeaSquirrel, 'left/1').setOrigin(0.5, SOLES).setScale(SQUIRREL.scale).setDepth(DEPTH.squirrels).setVisible(false));
  }

  /** DR-47 is proud of what Rudolph has done. */
  private boast(): void {
    playEffect(this, Asset.Robot);
    const speech = new Bubble(this, undefined, DEPTH.words);
    this.speech = speech;
    this.time.delayedCall(Math.max(KILLER_MS, say(this, Voice.DrKiller)), () => {
      speech.hide();
      this.speech = null;
    });
  }

  override update(time: number, delta: number): void {
    if (this.phase === BurrowPhase.Playing) {
      const { jump, shoot, enter } = this.pressed;
      this.pressed = { jump: false, shoot: false, enter: false };
      const controls = { run: this.run(), jump, shoot, enter, held: this.held.jump() || this.input.activePointer.isDown };
      for (const event of this.burrow.step(delta / 1000, controls)) this.show(event);
    }
    const wanted = this.wantedTop();
    this.top += (wanted - this.top) * Math.min(1, (delta / 1000) * VIEW.follows);
    this.edges.draw(delta / 1000, this.phase === BurrowPhase.Playing ? this.burrow.danger : 0, this.burrow.side === Side.Outside && this.burrow.isHidden);
    this.draw(time);
  }

  private run(): number {
    const run = Number(this.held.right()) - Number(this.held.left());
    const pointer = this.input.activePointer;
    if (run !== 0 || !pointer.isDown) return run;
    const away = pointer.x - MIDDLE;
    return Math.abs(away) < NEAR ? 0 : Math.sign(away);
  }

  private wantedTop(): number {
    const { y, owl } = this.burrow;
    return owl === null && y < ARENA - 60 ? y - VIEW.feet : ARENA - VIEW.arena;
  }

  /** Weaker right after a shot, and then more and more again; it flickers a little. */
  private get light(): number {
    return 1 - DIM * (this.burrow.reload / NOSE.seconds);
  }

  private show(event: BurrowEvent): void {
    const { burrow } = this;
    const camera = this.cameras.main;
    switch (event) {
      case BurrowEvent.Jump:
        playEffect(this, Asset.Hop);
        break;
      case BurrowEvent.Threat:
        playEffect(this, Asset.Squeak);
        break;
      case BurrowEvent.Leap:
        playEffect(this, Asset.Whoosh);
        break;
      case BurrowEvent.Hurt:
        this.health.show(burrow.hp);
        break;
      case BurrowEvent.Crash:
        playBump(this);
        camera.shake(180, 0.014);
        break;
      case BurrowEvent.Shot:
        this.shine();
        break;
      case BurrowEvent.Dull:
        playEffect(this, Asset.Key);
        break;
      case BurrowEvent.Through:
        playEffect(this, Asset.Hop);
        this.cover();
        break;
      case BurrowEvent.Lost:
        playEffect(this, Asset.Fall);
        this.cover();
        break;
      case BurrowEvent.OwlComes:
        playEffect(this, Asset.Hoot);
        castShadow(this, WATCH.warns * 1000, DEPTH.words);
        break;
      case BurrowEvent.OwlStrikes:
        playEffect(this, Asset.Claws);
        strikeThrough(this, MIDDLE, this.elfosY - ELFOS.height / 2, DEPTH.words);
        break;
      case BurrowEvent.Slap:
        playEffect(this, Asset.Slap);
        camera.shake(70, 0.005);
        this.poke();
        break;
      case BurrowEvent.Breaks:
        this.breakGlass();
        break;
      case BurrowEvent.Found:
        this.pickUp();
        break;
      case BurrowEvent.Battle:
        this.meetOwl();
        break;
      case BurrowEvent.Glares:
        playEffect(this, Asset.Hoot);
        break;
      case BurrowEvent.Bites:
        playEffect(this, Asset.Smash);
        camera.shake(120, 0.008);
        break;
      case BurrowEvent.OwlHurt:
        this.hurtOwl();
        break;
      case BurrowEvent.Beaten:
        this.win();
        break;
      case BurrowEvent.Dead:
        this.die();
        break;
      case BurrowEvent.Throw:
        playEffect(this, Asset.Whoosh);
        break;
      case BurrowEvent.NutBreaks:
        playEffect(this, Asset.Pop);
        break;
      case BurrowEvent.Land:
        break;
    }
  }

  private cover(): void {
    this.top = this.wantedTop();
    this.tweens.add({ targets: this.veil, alpha: { from: 1, to: 0 }, duration: 320 });
  }

  private shine(): void {
    const { burrow, beam } = this;
    playEffect(this, Asset.Laser);
    const to = burrow.hitsOwl && this.head.visible ? { x: this.head.x, y: this.head.y } : this.spotOf(burrow.aim.x, burrow.aim.y);
    const from = this.handAt();
    this.tweens.killTweensOf(beam);
    beam.clear().setAlpha(1);
    for (const [thick, colour, alpha] of [[9, 0xff2030, 0.35], [5, 0xff2030, 1], [2, 0xffffff, 1]] as const) beam.lineStyle(thick, colour, alpha).lineBetween(from.x, from.y, to.x, to.y);
    beam.fillStyle(0xffffff).fillCircle(to.x, to.y, 5);
    this.tweens.add({ targets: beam, alpha: 0, delay: 60, duration: 220 });
    this.cameras.main.flash(80, 120, 10, 20);
    for (let i = 0; i < 10; i++) this.spark(to.x, to.y, i % 2 === 0 ? 0xff5a4a : 0xffd23f);
  }

  private spark(x: number, y: number, colour: number, size = 3): void {
    const { RND } = Phaser.Math;
    const spark = this.add.rectangle(x, y, size, size, colour).setDepth(DEPTH.beam);
    this.tweens.add({ targets: spark, x: x + RND.between(-50, 50), y: y + RND.between(-45, 40), alpha: 0, duration: RND.between(250, 520), ease: 'Quad.easeOut', onComplete: () => spark.destroy() });
  }

  /** He strikes at the glass. */
  private poke(): void {
    this.elfos.setTexture(Asset.Elfos, 'cheer/0');
    for (let i = 0; i < 4; i++) this.spark(MIDDLE, GRIN.y - this.top, 0xd8f0ff, 2);
  }

  private breakGlass(): void {
    playEffect(this, Asset.Smash);
    this.cameras.main.shake(160, 0.01);
    const { x, y } = this.spotOf(GRIN.x, GRIN.y);
    for (let i = 0; i < 26; i++) this.spark(x + Phaser.Math.RND.between(-22, 22), y + Phaser.Math.RND.between(-22, 22), i % 3 === 0 ? 0xffffff : 0xb8e4f4, 4);
    // The smile sinks, still smiling, and is gone
    const smile = this.fixtures.find(({ image }) => image === this.grin.smile);
    if (smile === undefined) throw new Error('the smile is not there');
    this.tweens.add({ targets: smile, y: GRIN.floor - 14, duration: 1500, ease: 'Sine.easeIn' });
    this.tweens.add({ targets: this.grin.smile, alpha: 0, delay: 700, duration: 1100 });
  }

  private pickUp(): void {
    keep(Collectable.Marbles);
    playEffect(this, Asset.Good);
    this.found.show();
    this.icon.fill();
    this.health.show(this.burrow.hp, this.burrow.full);
  }

  private meetOwl(): void {
    reach(Checkpoint.Arena);
    playMusic(this, Asset.BossMusic);
    playEffect(this, Asset.Rumble);
    this.cameras.main.shake(400, 0.01);
    this.showOwlHealth(OWL_HP);
    this.hintSeen = true;
    this.lures = true;
    this.time.delayedCall(HINT_MS, () => {
      this.lures = false;
    });
    this.breakLedges((fixture) => {
      this.tweens.add({ targets: fixture, y: ARENA + 200, duration: 700, delay: Phaser.Math.RND.between(0, 200), ease: 'Quad.easeIn' });
    });
  }

  private showOwlHealth(hp: number): void {
    this.owlHealth = new HealthBar(this, OWL_HP, GAME_WIDTH - 52);
    if (hp < OWL_HP) this.owlHealth.show(hp);
  }

  /** The lowest ones break off when the owl comes. */
  private breakLedges(fall: (fixture: Fixture) => void): void {
    for (const fixture of this.fixtures) {
      if (fixture.side !== Side.Inside || fixture.image.getData('ledge') !== true || fixture.image.getData('perch') === true || fixture.y <= BREAKS) continue;
      fall(fixture);
    }
  }

  private hurtOwl(): void {
    const { owl } = this.burrow;
    if (owl === null || this.owlHealth === null) return;
    this.owlHealth.show(owl.hp);
    playEffect(this, Asset.Sizzle);
    this.cameras.main.shake(140, 0.012);
    this.head.setTintMode(Phaser.TintModes.FILL).setTint(0xffffff);
    this.time.delayedCall(110, () => this.head.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
  }

  /** As black as the squirrels, she falls out of the hole. */
  private win(): void {
    this.phase = BurrowPhase.Won;
    reach(Checkpoint.Roses);
    this.hurtOwl();
    fadeOutMusic(this, 900);
    const { head } = this;
    const at = { x: head.x, y: head.y, scale: head.scaleY };
    const black = this.add.image(at.x, at.y, Asset.OwlHead).setScale(at.scale).setTint(0x5a5464).setDepth(DEPTH.beam);
    for (let i = 0; i < 24; i++) this.spark(at.x, at.y, i % 2 === 0 ? 0x2a2630 : 0xff5a4a, 5);
    this.tweens.add({ targets: black, angle: { from: -4, to: 4 }, duration: 60, yoyo: true, repeat: 10 });
    this.tweens.add({ targets: black, y: at.y + 260, angle: 40, delay: 1300, duration: 700, ease: 'Quad.easeIn' });
    this.time.delayedCall(1300, () => playEffect(this, Asset.Fall));
    this.time.delayedCall(1900, () => playEffect(this, Asset.Won));
    this.tweens.add({ targets: this.dark, alpha: 0.25, delay: 1500, duration: 1200 });
    this.time.delayedCall(WINS_MS, () => fadeTo(this, SceneKey.Roses, { ms: 900, colour: [255, 240, 180] }));
  }

  private die(): void {
    this.phase = BurrowPhase.Dead;
    fadeOutMusic(this, DIES_MS);
    this.time.delayedCall(DIES_MS, () => open(this, SceneKey.GameOver));
  }

  private get elfosY(): number {
    return Math.round(this.burrow.y - this.top);
  }

  /** Where something on the wall is in the picture. */
  private spotOf(x: number, y: number): { x: number; y: number; facing: number; scale: number; squeeze: number } {
    const { left, right, facing, scale, squeeze } = seen(this.burrow.side, this.burrow.x, x, 0, 0);
    return { x: (left + right) / 2, y: heightOf(y - this.top, scale), facing, scale, squeeze };
  }

  /** He holds his hand out for a moment. */
  private get isShooting(): boolean {
    return this.phase === BurrowPhase.Playing && this.burrow.reload > NOSE.seconds - HAND.seconds;
  }

  private handAt(): { x: number; y: number } {
    const { x, y } = this.isShooting ? HAND.out : HAND.down;
    return { x: MIDDLE + this.burrow.facing * x, y: this.elfosY + y };
  }

  private draw(time: number): void {
    const { burrow } = this;
    const outside = burrow.side === Side.Outside;
    this.trunk.draw(burrow.side, burrow.x, this.top);
    this.drawSky(outside);
    for (const fixture of this.fixtures) this.drawFixture(fixture);
    this.drawFloors();
    this.drawGrin();
    this.drawOwl(time);
    this.drawSquirrels(time);
    this.drawElfos(time);
    this.drawLight(outside, time);
    this.drawWords();
  }

  private drawSky(outside: boolean): void {
    const aside = Phaser.Math.Wrap(Math.round(this.burrow.x * SKY.far), 0, GAME_WIDTH * 2);
    this.sky.forEach((picture, i) => {
      const x = Phaser.Math.Wrap(i * GAME_WIDTH - aside, -GAME_WIDTH, GAME_WIDTH);
      picture.setVisible(outside).setPosition(x, SKY.y - Math.round(this.top * SKY.sinks)).setFlipX(i === 1);
    });
    this.moon.setVisible(outside).setX(Phaser.Math.Wrap(SKY.moon.x - Math.round(this.burrow.x * SKY.far), -80, ROUND * SKY.far + 200));
  }

  private drawFixture({ image, side, x, y, out, depth, size, bent }: Fixture): void {
    const { burrow } = this;
    const down = y - Math.round(this.top);
    if (image === this.head) return;
    const isLedge = image.getData('ledge') === true;
    if (side !== burrow.side || (image.getData('perch') === true && burrow.owl === null) || down < -40 || down > GAME_HEIGHT + 190) {
      image.setVisible(false);
      if (bent !== undefined) bent.hide();
      return;
    }
    if (bent !== undefined) {
      bent.draw(burrow.x, x, down, depth);
      return;
    }
    if (isLedge) {
      const at = seen(side, burrow.x, x, out);
      const isSeen = at.facing > -0.35;
      image.setVisible(isSeen).setPosition(Math.round(at.left), down).setDisplaySize(Math.max(4, Math.round(at.right - at.left)), 28).setDepth(at.facing > 0 ? depth : DEPTH.behind);
      return;
    }
    const at = seen(side, burrow.x, x, 0, out);
    const isSeen = at.facing > (out > 0 ? -0.35 : 0.06);
    const place = out > 0 ? this.outerEnd(at) : (at.left + at.right) / 2;
    image.setVisible(isSeen).setPosition(Math.round(place), Math.round(heightOf(down, at.scale))).setDepth(at.facing > 0 ? depth : DEPTH.behind);
    if (size !== undefined) image.setScale(size.x * at.scale * (out === 0 ? Math.max(0.05, at.squeeze) : 1), size.y * at.scale);
  }

  private outerEnd({ left, right }: Seen): number {
    return left + right > MIDDLE * 2 ? right : left;
  }

  /** The floors go all round: boards with seams, which show that they turn. */
  private drawFloors(): void {
    const { floors, burrow } = this;
    floors.clear();
    if (burrow.side !== Side.Inside) return;
    for (const { y, width } of LEDGES) {
      const down = Math.round(y - this.top);
      if (width !== ROUND || down < -30 || down > GAME_HEIGHT) continue;
      // Up at both sides, where the wall is nearer
      const spots: { x: number; scale: number }[] = [];
      for (let aside = -FLOOR.sees; aside <= FLOOR.sees; aside += FLOOR.step) spots.push(this.spotOf(burrow.x + aside, y));
      for (const [colour, from, to] of FLOOR.boards) {
        const edge = (at: number) => ({ x, scale }: { x: number; scale: number }) => new Phaser.Math.Vector2(x, Math.round(heightOf(down + at, scale)));
        floors.fillStyle(colour).fillPoints([...spots.map(edge(from)), ...spots.map(edge(to)).reverse()], true);
      }
      floors.fillStyle(0x2a140c);
      for (let x = 0; x < ROUND; x += 80) {
        const { x: at, facing, scale } = this.spotOf(x, y);
        if (facing > 0.1) floors.fillRect(Math.round(at), heightOf(down + 3, scale), 2, 12 * scale);
      }
    }
  }

  private drawGrin(): void {
    const { burrow, grin } = this;
    const { eyes, slaps, gone } = burrow.grin;
    const { glass } = grin;
    glass.clear();
    grin.smile.setVisible(grin.smile.visible && (!gone || grin.smile.alpha < 1) && !(gone && slaps === 0));
    grin.eyes.setVisible(grin.eyes.visible && !gone);
    if (burrow.side !== Side.Inside) return;
    if (eyes !== null) grin.eyes.setY(Math.round(this.spotOf(GRIN.x, eyes.y).y) - 12);
    const { facing, scale, squeeze, ...at } = this.spotOf(GRIN.x, GRIN.y);
    const wide = scale * squeeze;
    if (facing < 0.1 || eyes !== null || gone) return;
    // The glass shines, and has a crack for every slap
    glass.fillStyle(0xd8f0ff, 0.22);
    for (let i = 0; i < 12; i++) glass.fillRect(at.x + (-14 + i * 1.5) * wide, at.y + (14 - i * 3) * scale, 6 * wide, 3 * scale);
    glass.lineStyle(1, 0xffffff, 0.9);
    for (let i = 0; i < slaps * 4; i++) {
      const angle = i * 1.7 + 0.4;
      glass.lineBetween(at.x, at.y, at.x + Math.cos(angle) * 19 * wide, at.y + Math.sin(angle) * 19 * scale);
    }
  }

  private drawOwl(time: number): void {
    const { burrow, head } = this;
    const { owl } = burrow;
    head.setVisible(false);
    if (owl === null || this.phase === BurrowPhase.Won) return;
    const { inside, mood, gate } = owl;
    const { left, right, facing, scale: near } = seen(Side.Inside, burrow.x, GATES[gate], 0, 70 * inside);
    if (facing < 0.05) return;
    const x = this.outerEndOfHead(left, right, inside);
    const y = heightOf(ARENA - GATE.y - this.top, near);
    if (inside > 0) {
      const scale = near * GATE.head * (0.55 + 0.45 * inside);
      const shakes = mood === OwlMood.Bites ? Math.sin(time / 45) * 5 : 0;
      head.setVisible(true).setPosition(Math.round(x), Math.round(y + 18 * inside + shakes)).setScale(scale).setDepth(DEPTH.head);
    }
  }

  private outerEndOfHead(left: number, right: number, inside: number): number {
    // Inside the shaft what sticks out of the wall comes nearer to the middle
    const nearer = Math.abs(left - MIDDLE) < Math.abs(right - MIDDLE) ? left : right;
    return inside > 0 ? nearer : (left + right) / 2;
  }

  private drawSquirrels(time: number): void {
    const { burrow, eyes } = this;
    eyes.clear();
    const shown = burrow.side === Side.Inside ? burrow.squirrels.filter(({ mood }) => mood !== Mood.Away) : [];
    for (const [id, image] of this.squirrels) {
      if (shown.some((squirrel) => squirrel.id === id)) continue;
      image.destroy();
      this.squirrels.delete(id);
    }
    for (const squirrel of shown) {
      let image = this.squirrels.get(squirrel.id);
      if (image === undefined) {
        image = this.add.image(0, 0, Asset.TeaSquirrel, 'left/1').setOrigin(0.5, SOLES).setScale(SQUIRREL.scale).setDepth(DEPTH.squirrels);
        this.squirrels.set(squirrel.id, image);
      }
      this.drawSquirrel(image, squirrel, time);
    }
    if (burrow.side === Side.Inside) this.drawMoonlight();
    this.drawThrowers(time);
    this.drawGlare(time);
  }

  private drawSquirrel(image: Phaser.GameObjects.Image, { id, x, y, vx, mood, seconds, facing }: Squirrel, time: number): void {
    const { eyes } = this;
    const spot = this.spotOf(x, y);
    const { facing: turned, scale } = spot;
    const size = SQUIRREL.scale * scale;
    const at = { x: Math.round(spot.x), y: Math.round(spot.y) + 4 };
    const isSeen = turned > 0.08 && at.y > -30 && at.y < GAME_HEIGHT + 40;
    const way = (mood === Mood.Leaps ? vx > 0 : facing > 0) ? 'right' : 'left';
    const step = mood === Mood.Runs && vx !== 0 ? STEPS[Math.floor(time / SQUIRREL.step) % STEPS.length] : 1;
    const shakes = mood === Mood.Threatens || mood === Mood.Burnt ? Math.sin(time / 16) * 1.5 : 0;
    image.setVisible(isSeen).setPosition(at.x + shakes, at.y).setFrame(mood === Mood.Leaps ? `jump_${way}/0` : `${way}/${step}`).setScale(size);
    if (!isSeen) return;
    if (mood === Mood.Burnt) {
      // Black, and its fur stands on end
      image.setTint(0x1c1820).setTintMode(Phaser.TintModes.FILL).setScale(size * 1.12, size * (1.2 + Math.sin(time / 30) * 0.04)).setAlpha(Math.min(1, (1 - seconds) * 4));
      eyes.fillStyle(0xffffff).fillCircle(at.x - 5, at.y - 26, 4).fillCircle(at.x + 5, at.y - 26, 4).fillStyle(0x140a14).fillRect(at.x - 6, at.y - 27, 2, 3).fillRect(at.x + 4, at.y - 27, 2, 3);
      if (Math.random() < 0.3) this.spark(at.x, at.y - 34, 0x6a6470, 3);
      return;
    }
    this.drawEyes(image, mood !== Mood.Waits, time + id * 730);
  }

  /** Only in the dark: they go out where the light comes. */
  private drawEyes({ x, y, scale, frame, originY }: Phaser.GameObjects.Image, isAngry: boolean, time: number): void {
    const eye = frame.name.startsWith('jump') ? EYE_AT.leaps : frame.name.endsWith('1') ? EYE_AT.stands : EYE_AT.steps;
    const looks = frame.name.includes('left') ? -1 : 1;
    const top = y + (eye.y - originY * frame.height) * scale;
    const dark = darkAt(Math.hypot(x - MIDDLE, top - (this.elfosY - 26)) / this.light);
    const alpha = Phaser.Math.Clamp((dark - EYES.from) / (EYES.full - EYES.from), 0, 1);
    if (alpha === 0 || time % 2300 < 110) return;
    this.eyes.fillStyle(isAngry ? 0xff3b2f : 0xffd23f, alpha);
    for (const [from, width] of [[eye.x, 2], [eye.x + EYE_AT.ahead, 1]]) {
      const left = looks > 0 ? x + from * scale : x - (from + width) * scale;
      this.eyes.fillRect(left, top, width * scale, 2 * scale);
    }
  }

  /** The squirrels on the ledges above the fight, and their nuts. */
  private drawThrowers(time: number): void {
    const { burrow, throwers, nuts } = this;
    const { thrower, owl } = burrow;
    const isFight = owl !== null && burrow.side === Side.Inside;
    throwers.forEach((image, i) => {
      const { x, y } = PERCHES[i];
      const { facing, scale, ...spot } = this.spotOf(x, y);
      const at = { x: Math.round(spot.x), y: Math.round(spot.y) + 4 };
      const looks = at.x > MIDDLE ? -1 : 1;
      const way = looks > 0 ? 'right' : 'left';
      const swings = thrower.perch === i && thrower.wait < THROWER.swings && this.phase === BurrowPhase.Playing;
      image.setVisible(isFight && facing > 0.08).setPosition(at.x, at.y - (swings ? 6 : 0)).setFrame(swings ? `jump_${way}/0` : `${way}/1`).setScale(SQUIRREL.scale * scale);
      if (image.visible) this.drawEyes(image, swings, time + i * 610);
    });
    for (const [id, image] of nuts) {
      if (burrow.nuts.some((nut) => nut.id === id)) continue;
      for (let i = 0; i < 6; i++) this.spark(image.x, image.y, i % 2 === 0 ? 0xc9803c : 0x6b3d1c, 4);
      image.destroy();
      nuts.delete(id);
    }
    for (const { id, x, y } of burrow.nuts) {
      let image = nuts.get(id);
      if (image === undefined) {
        // It is seen in the dark, too: nobody can get out of the way of what he does not see
        image = this.add.image(0, 0, nutTexture(this)).setScale(NUT.scale).setDepth(DEPTH.glow);
        nuts.set(id, image);
      }
      const spot = this.spotOf(x, y);
      image.setPosition(Math.round(spot.x), Math.round(spot.y)).setScale(NUT.scale * spot.scale).setAngle((time * NUT.turns) / 1000);
    }
  }

  private drawMoonlight(): void {
    const { eyes } = this;
    eyes.fillStyle(MOONLIGHT.colour, MOONLIGHT.alpha);
    const holes = [...DOORS.map(({ x, y }) => ({ x, y: y + 6, width: 60, height: 91 })), ...GATES.map((x) => ({ x, y: ARENA + 4, width: GATE.width, height: GATE.height }))];
    for (const { x, y, width, height } of holes) {
      const { x: middle, y: down, facing, scale, squeeze } = this.spotOf(x, y - height / 2);
      if (facing > 0 && down > -height && down < GAME_HEIGHT + height) eyes.fillEllipse(middle, down, width * MOONLIGHT.width * scale * squeeze, height * MOONLIGHT.height * scale, 24);
    }
  }

  /** The eyes of the owl in the hole, before she comes in. */
  private drawGlare(time: number): void {
    const { burrow, eyes } = this;
    const { owl } = burrow;
    if (owl === null || owl.mood !== OwlMood.Glares || this.phase === BurrowPhase.Won) return;
    const { x, y, facing, scale, squeeze } = this.spotOf(GATES[owl.gate], ARENA - GATE.y - 8);
    if (facing === 0) return;
    const size = (9 + Math.sin(time / 50) * 1.5) * scale;
    for (const side of [-1, 1]) {
      const at = x + side * 20 * scale * squeeze;
      eyes.fillStyle(0xffd23f, 0.25).fillCircle(at, y, size + 7).fillStyle(0xffe23f).fillEllipse(at, y, size * 2, size * 2).fillStyle(0x140a14).fillCircle(at, y, 3);
      eyes.fillStyle(0x040208).fillTriangle(at - side * 14 * scale, y - 2 * scale, at + side * 14 * scale, y - 14 * scale, at - side * 14 * scale, y - 16 * scale);
    }
  }

  private drawElfos(time: number): void {
    const { burrow, elfos, shooter, hand } = this;
    const y = this.elfosY;
    const way = burrow.facing < 0 ? Walk.Left : Walk.Right;
    const blinks = burrow.safe > 0 && this.phase === BurrowPhase.Playing && Math.floor(time / 70) % 2 === 0;
    elfos.setPosition(MIDDLE, y + SINKS).setAlpha(blinks ? 0.35 : 1);
    if (this.phase === BurrowPhase.Dead) {
      elfos.stop();
      elfos.setFrame('lie/0');
    } else if (this.phase === BurrowPhase.Won) {
      elfos.stop();
      elfos.setFrame('cheer/0');
    } else if (!burrow.onGround) {
      elfos.stop();
      elfos.setFrame(burrow.facing < 0 ? 'jump_left/0' : 'jump_right/0');
    } else if (burrow.vx !== 0) {
      elfos.play(way, true);
      elfos.anims.timeScale = LEG_SPEED;
    } else {
      elfos.stop();
      elfos.setFrame(STILL[way]);
    }
    const { isShooting } = this;
    elfos.setVisible(!isShooting);
    shooter.setVisible(isShooting).setY(y + SINKS).setFlipX(burrow.facing < 0).setOrigin(burrow.facing < 0 ? 1 - HAND.origin : HAND.origin, SOLES).setAlpha(elfos.alpha);
    const at = this.handAt();
    const strength = isShooting ? 1 : 1 - burrow.reload / NOSE.seconds;
    hand.setVisible(this.phase === BurrowPhase.Playing).setPosition(at.x, at.y).setAlpha(0.35 + 0.65 * strength).setScale(0.6 + 0.4 * strength + (isShooting ? 0.1 : 0) + Math.sin(time / 90) * 0.07);
  }

  private drawLight(outside: boolean, time: number): void {
    const flickers = 1 + Math.sin(time / 70) * 0.008 + Math.sin(time / 23) * 0.005;
    this.dark.setVisible(!outside).setPosition(MIDDLE, this.elfosY - 26).setScale(this.light * flickers);
  }

  private drawWords(): void {
    const { burrow } = this;
    const { hint, lure, inside, outside, killer } = texts().oak;
    const isAtDoor = burrow.atDoor && this.phase === BurrowPhase.Playing;
    this.hint.setVisible(isAtDoor || this.lures || !this.hintSeen).setText(isAtDoor ? (burrow.side === Side.Inside ? outside : inside) : this.lures ? lure : hint);
    if (this.speech !== null) this.speech.say(killer, MIDDLE, this.elfosY - 54, NEON);
  }
}
