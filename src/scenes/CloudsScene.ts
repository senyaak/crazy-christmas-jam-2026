import * as Phaser from 'phaser';
import { Asset, Walk } from '../assets';
import { Climb, ClimbEvent, type Cloud, ELFOS, OWL, type Pelican, strokeOf, THIN } from '../clouds/Climb';
import { BANK, BRANCH, CloudKind, GROUND, SKY, SMALL, TRUNK } from '../clouds/sky';
import { Checkpoint, fullHp, reach, readSave } from '../save';
import { playBump, playEffect } from '../sound/effects';
import { fadeOutMusic, playMusic } from '../sound/music';
import { Stage } from '../stages';
import { onLanguageChange, texts } from '../text/language';
import { HealthBar } from '../ui/HealthBar';
import { holdKeys, KeyName, onKey } from '../ui/onKey';
import { showStage } from '../ui/StageTitle';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { peepTexture } from './teaTextures';
import { Smoker } from './CaterpillarScene';
import { FOG, partFog } from './fog';
import { restore } from '../session';
import { SceneKey } from './keys';
import { fadeTo, pause } from './open';
import { Edges } from './edges';
import { castShadow, strikeThrough } from './owl';
import { SOLES, STILL } from './Walker';

const DEPTH = { sea: 0, oak: 1, puffs: 2, clouds: 3, elfos: 5, pelicans: 6, caught: 7, grass: 8, bubble: 9, fog: 15 };
const SCALE = 1.5;
/** So far his soles sink into what he stands on. */
const SINKS = 5;
const LEG_SPEED = 2.2;
/** A cloud bears him a little below its upper edge, and its picture is a little wider than it bears. */
const CLOUD = { bears: 9, wider: 1.12 };
/** Where one stands on the branches in their pictures, and where in them the trunk begins. */
const BRANCHES = { long: { x: 610, y: 56 }, log: { x: 26, y: 47 }, twig: { x: 340, y: 60 } };
/** The heights of the short branches at both sides of the trunk. */
const TWIGS = { left: [-70, 455, 760, 1090, 1400], right: [60, 400, 640, 950, 1260, 1540] };
const SMOKER_X = 95;
const THIN_ALPHA = 0.65;
/** He is so far from the upper and from the left edge of the picture, and the picture goes after him so quickly. */
const VIEW = { below: 215, aside: 240, follows: 7 };
/** The sky is far away: it goes by so much more slowly. Every second picture of it is a mirrored one. */
const FAR = 0.22;
/** Alone in the sky, and even further away. */
const MOON = { x: 700, y: 131, far: 0.08 };
/** Fog lies over the ground like a sea: behind everything high, and before it low. */
const SEA = [
  { every: 80, y: SKY.height - 62, scale: 2, alpha: 1, depth: DEPTH.sea },
  { every: 70, y: SKY.height + 6, scale: 1.5, alpha: 0.92, depth: DEPTH.grass },
];
/** Clouds far away, above and below the way: nobody can stand on them. They go by more slowly, and are dim, so that nobody tries. */
const DISTANT = { every: 430, far: 0.55, above: -165, below: 95, alpha: 0.3, tint: 0xb9a6e6 };
/** The bank at the beginning is a row of clouds. */
const BANK_EVERY = 74;
/** Where the hollow stands on the branch, and how long he needs to be gone in it. */
const HOLLOW = { x: BRANCH.goal, y: BRANCH.y + 8, ms: 420 };
/** The middle of a pelican in his frame. */
const BIRD_ORIGIN = [60 / 123, 72 / 121] as const;
/** The frames of the wings from one beat to the next, and until when each is seen: down fast, up, and then he glides. */
const FLAPS: readonly (readonly [frame: number, until: number])[] = [[0, 0.07], [1, 0.14], [2, 0.21], [3, 0.36], [2, 0.44], [1, 0.9], [0, 1]];
/** Where the pouch hangs, from the middle of a pelican; how fast it fills and gets empty; and where in it the eyes are. */
const POUCH = { x: 40, y: -11, fills: 9, empties: 14, eyes: 0.56 };
const NEAR = 8;
const ABOVE = 34;
const HINT_MS = 9000;
const ARRIVES_MS = 900;
const BAR = { width: 60, height: 6 };

export enum CloudsPhase {
  Climbing = 'climbing',
  Arrived = 'arrived',
}

export interface CloudsSnapshot {
  phase: CloudsPhase;
  time: number;
  x: number;
  y: number;
  caught: boolean;
  struggle: number;
  hp: number;
  /** How strong the edges of the picture are red. */
  danger: number;
  /** What there is to see of him: himself, or a pouch, which is so full, and his eyes in it. */
  seen: { elfos: boolean; pouch: number; eyes: boolean };
  /** The upper left corner of the picture. */
  scroll: { x: number; y: number };
}

/** Goes a part of the way, and the last half pixel at once. */
function nearer(from: number, to: number, part: number): number {
  return Math.abs(to - from) < 0.5 ? to : Phaser.Math.Linear(from, to, part);
}

/** Over the smoke of the caterpillar, from her bank of smoke to the right and up into the crown of an oak. */
export class CloudsScene extends Phaser.Scene {
  private phase = CloudsPhase.Climbing;
  private climb!: Climb;
  private sky: Phaser.GameObjects.Image[] = [];
  private moon!: Phaser.GameObjects.Image;
  private clouds = new Map<number, Phaser.GameObjects.Image>();
  private pelicans: Phaser.GameObjects.Sprite[] = [];
  private fetcher!: Phaser.GameObjects.Sprite;
  private pouch!: Phaser.GameObjects.Image;
  /** The eyes of Elfos in it: nothing else of him is seen. */
  private peep!: Phaser.GameObjects.Image;
  /** How full it is, from 0 to 1. */
  private filled = 0;
  /** The one whose pouch it is, or was. */
  private carrier: Pelican | null = null;
  private smoker!: Phaser.GameObjects.Sprite;
  private elfos!: Phaser.GameObjects.Sprite;
  private health!: HealthBar;
  private hint!: Phaser.GameObjects.Text;
  private struggle!: Phaser.GameObjects.Text;
  private bar!: Phaser.GameObjects.Graphics;
  /** Where the picture is, more exactly than in pixels. */
  private view = { x: 0, y: 0 };
  private jumps = false;
  /** The stage of the oak has begun. */
  private onOak = false;
  private edges!: Edges;
  private held!: Record<'left' | 'right' | 'jump', () => boolean>;

  constructor() {
    super(SceneKey.Clouds);
  }

  snapshot(): CloudsSnapshot {
    const { time, x, y, isCaught, struggle, hp } = this.climb;
    return { phase: this.phase, time, x, y, caught: isCaught, struggle, hp, danger: this.edges.shown.red, seen: { elfos: this.elfos.visible, pouch: this.filled, eyes: this.peep.visible }, scroll: { x: this.cameras.main.scrollX, y: this.cameras.main.scrollY } };
  }

  /** For the session. */
  keepState(): object | null {
    return this.phase === CloudsPhase.Climbing ? { climb: this.climb } : null;
  }

  create(): void {
    const save = readSave();
    const onBranch = save !== null && save.checkpoint === Checkpoint.Oak;
    this.onOak = onBranch;
    if (!onBranch) reach(Checkpoint.Clouds);
    this.phase = CloudsPhase.Climbing;
    this.climb = new Climb(fullHp());
    if (onBranch) this.climb.beginOnBranch();
    const goesOn = restore(this, { climb: this.climb });
    this.clouds.clear();
    this.jumps = false;
    const camera = this.cameras.main;
    camera.setBounds(0, 0, SKY.width, SKY.height).fadeIn(400, ...FOG.fade);
    this.view = onBranch || goesOn ? { x: this.climb.x - VIEW.aside, y: this.climb.y - VIEW.below } : { x: 0, y: SKY.height - GAME_HEIGHT };
    camera.setScroll(this.view.x, this.view.y);
    playMusic(this, Asset.SkyMusic);

    this.sky = [0, 1].map(() => this.add.image(0, 0, Asset.Sky).setOrigin(0).setScrollFactor(0));
    this.moon = this.add.image(0, 0, Asset.Moon).setScrollFactor(0);
    this.scatterClouds();
    this.growOak();
    this.smoker = this.add.sprite(SMOKER_X, GROUND + 6, Asset.Caterpillar, Smoker.Looks).setOrigin(0.5, 1).setDepth(DEPTH.puffs);
    for (let x = 30; x < BANK - 20; x += BANK_EVERY) this.add.image(x, GROUND, Asset.Cloud).setOrigin(0.5, CLOUD.bears / 32).setDepth(DEPTH.oak);
    this.layFog();
    this.fetcher = this.add.sprite(0, 0, Asset.Pelican, 0).setDepth(DEPTH.pelicans);
    this.filled = 0;
    this.carrier = null;
    this.pouch = this.add.image(0, 0, Asset.Pouch).setOrigin(0.5, 0).setDepth(DEPTH.caught);
    this.peep = this.add.image(0, 0, peepTexture(this)).setDepth(DEPTH.caught);
    this.pelicans = this.climb.pelicans.map(() => this.add.sprite(0, 0, Asset.Pelican, 0).setOrigin(...BIRD_ORIGIN).setDepth(DEPTH.pelicans));
    this.elfos = this.add.sprite(this.climb.x, GROUND, Asset.Elfos, STILL[Walk.Right]).setOrigin(0.5, SOLES).setScale(SCALE).setDepth(DEPTH.elfos);
    this.struggle = this.add.text(0, 0, '', textStyle(FontSize.Normal, Colour.Selected)).setOrigin(0.5).setStroke(Colour.Night, 6).setDepth(DEPTH.bubble).setVisible(false);
    this.bar = this.add.graphics().setDepth(DEPTH.bubble);
    this.edges = new Edges(this, DEPTH.bubble);
    this.health = new HealthBar(this, fullHp());
    if (goesOn) this.health.show(this.climb.hp);
    this.hint = this.add.text(GAME_WIDTH / 2, 344, '', textStyle(FontSize.Small, Colour.Text)).setOrigin(0.5).setStroke(Colour.Night, 4).setScrollFactor(0).setDepth(DEPTH.bubble);
    const write = (): void => {
      this.hint.setText(texts().clouds.hint);
      this.struggle.setText(texts().clouds.struggle);
    };
    write();
    onLanguageChange(this, write);
    this.time.delayedCall(HINT_MS, () => this.hint.setVisible(false));
    partFog(this, 1300, DEPTH.fog);
    this.draw(0);

    const jumps = [KeyName.Space, KeyName.Up, KeyName.W];
    this.held = { left: holdKeys(this, [KeyName.Left, KeyName.A]), right: holdKeys(this, [KeyName.Right, KeyName.D]), jump: holdKeys(this, jumps) };
    onKey(this, jumps, () => {
      this.jumps = true;
    });
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer) => {
      if (this.climb.isCaught || pointer.y + camera.scrollY < this.climb.y - ABOVE) this.jumps = true;
    });
    onKey(this, KeyName.Escape, () => pause(this));
    if (!goesOn) showStage(this, onBranch ? Stage.Oak : Stage.Clouds);
  }

  override update(time: number, delta: number): void {
    if (this.phase === CloudsPhase.Climbing) {
      const pressed = { run: this.run(), jump: this.jumps, held: this.held.jump() || this.input.activePointer.isDown };
      this.jumps = false;
      for (const event of this.climb.step(delta / 1000, pressed)) this.show(event);
    }
    this.follow(delta / 1000);
    this.fill(delta / 1000);
    this.edges.draw(delta / 1000, this.phase === CloudsPhase.Climbing ? this.climb.danger : 0, false);
    this.draw(time);
  }

  /** The keys, or else the way to the held pointer. */
  private run(): number {
    const run = Number(this.held.right()) - Number(this.held.left());
    const pointer = this.input.activePointer;
    if (run !== 0 || !pointer.isDown) return run;
    const away = pointer.x + this.cameras.main.scrollX - this.climb.x;
    return Math.abs(away) < NEAR ? 0 : Math.sign(away);
  }

  private show(event: ClimbEvent): void {
    if (event === ClimbEvent.Jump) playEffect(this, Asset.Hop);
    else if (event === ClimbEvent.Gone) playEffect(this, Asset.Pop);
    else if (event === ClimbEvent.Puff) this.blow();
    else if (event === ClimbEvent.Caught) {
      playEffect(this, Asset.Squeak);
      this.cameras.main.shake(160, 0.01);
    } else if (event === ClimbEvent.Struggle) {
      playEffect(this, Asset.Slap);
      this.tweens.add({ targets: this.struggle, scale: { from: 1.25, to: 1 }, duration: 90 });
    } else if (event === ClimbEvent.Freed) {
      playEffect(this, Asset.Good);
      this.loseFeathers();
    } else if (event === ClimbEvent.Dropped) {
      if (this.climb.onGround) playBump(this);
      else playEffect(this, Asset.Squeak);
      this.cameras.main.shake(140, 0.008);
    } else if (event === ClimbEvent.Lost) {
      playEffect(this, Asset.Whoosh);
      playEffect(this, Asset.Squeak);
    } else if (event === ClimbEvent.Branch) this.beginOak();
    else if (event === ClimbEvent.OwlComes) {
      playEffect(this, Asset.Hoot);
      if (this.climb.chased !== null) this.hint.setVisible(false);
      castShadow(this, OWL.warns * 1000, DEPTH.bubble);
    }
    else if (event === ClimbEvent.OwlStrikes) this.strike();
    else if (event === ClimbEvent.Oak) this.arrive();
  }

  private beginOak(): void {
    if (this.onOak) return;
    this.onOak = true;
    reach(Checkpoint.Oak);
    showStage(this, Stage.Oak);
  }

  /** In turns above the way and below it, as it rises from the caterpillar to the oak. */
  private scatterClouds(): void {
    const { far, every, above, below, alpha, tint } = DISTANT;
    const { RND } = Phaser.Math;
    for (let i = 0; i * every < TRUNK.x; i++) {
      // Where the picture is when he is there
      const x = i * every;
      const middle = GROUND + ((BRANCH.y - GROUND) * x) / TRUNK.x;
      const scroll = { x: Math.max(0, x - VIEW.aside), y: Phaser.Math.Clamp(middle - VIEW.below, 0, SKY.height - GAME_HEIGHT) };
      const y = middle - scroll.y + (i % 2 === 0 ? above : below) + RND.between(-25, 25);
      const cloud = this.add.image(RND.between(120, 560) + scroll.x * far, y + scroll.y * far, i % 3 === 0 ? Asset.SmallCloud : Asset.Cloud);
      cloud.setScrollFactor(far).setScale(RND.realInRange(0.7, 1.3)).setAlpha(alpha).setTint(tint).setFlipX(i % 2 === 0).setDepth(DEPTH.sea);
      this.tweens.add({ targets: cloud, x: cloud.x + 50, duration: 9000 + i * 300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  /** A trunk without an end, and branches to both sides. */
  private growOak(): void {
    const { long, log, twig } = BRANCHES;
    const right = TRUNK.x + TRUNK.width;
    for (const y of TWIGS.left) this.add.image(TRUNK.x + 20 - twig.x, y - twig.y, Asset.Twig).setOrigin(0).setDepth(DEPTH.oak);
    for (const y of TWIGS.right) this.add.image(right - 20 + twig.x, y - twig.y, Asset.Twig).setOrigin(1, 0).setFlipX(true).setDepth(DEPTH.oak);
    this.add.tileSprite(TRUNK.x, 0, TRUNK.width, SKY.height, Asset.Trunk).setOrigin(0).setDepth(DEPTH.oak);
    this.add.image(HOLLOW.x, HOLLOW.y, Asset.Hollow).setOrigin(0.5, 1).setDepth(DEPTH.oak);
    this.add.image(TRUNK.x - long.x, BRANCH.y - long.y, Asset.Branch).setOrigin(0).setDepth(DEPTH.oak);
    this.add.image(TRUNK.x - log.x, BRANCH.y - log.y, Asset.Log).setOrigin(0).setFlipX(true).setDepth(DEPTH.oak);
  }

  private layFog(): void {
    for (const { every, y, scale, alpha, depth } of SEA) {
      for (let i = 0; i * every < SKY.width; i++) {
        const puff = this.add.image(i * every, y + ((i * 7) % 3) * 9, Asset.Smoke).setScale(scale, scale * 0.65).setAlpha(alpha).setFlipX(i % 2 === 0).setDepth(depth);
        this.tweens.add({ targets: puff, x: puff.x + (i % 2 === 0 ? 40 : -40), duration: 4200 + (i % 5) * 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
    }
  }

  private blow(): void {
    this.smoker.setFrame(Smoker.Blows);
    this.time.delayedCall(700, () => this.smoker.setFrame(Smoker.Looks));
  }

  private loseFeathers(): void {
    const { RND } = Phaser.Math;
    for (let i = 0; i < 12; i++) {
      const feather = this.add.rectangle(this.climb.x, this.climb.y - ELFOS.height / 2, 7, 3, RND.pick([0xffffff, 0xd9dde6])).setDepth(DEPTH.caught).setAngle(RND.between(0, 180));
      this.tweens.add({ targets: feather, x: feather.x + RND.between(-70, 70), y: feather.y + RND.between(-30, 80), angle: feather.angle + 200, alpha: 0, duration: RND.between(700, 1300), ease: 'Quad.easeOut', onComplete: () => feather.destroy() });
    }
  }

  private strike(): void {
    playEffect(this, Asset.Claws);
    this.health.show(this.climb.hp);
    strikeThrough(this, this.climb.x, this.climb.y - ELFOS.height / 2, DEPTH.bubble);
    this.elfos.setTint(0xff7070);
    this.time.delayedCall(300, () => this.elfos.clearTint());
  }

  private arrive(): void {
    this.phase = CloudsPhase.Arrived;
    reach(Checkpoint.Hollow);
    playEffect(this, Asset.Hop);
    this.elfos.stop();
    this.elfos.setFrame('up/1');
    this.hint.setVisible(false);
    this.tweens.add({ targets: this.elfos, scale: SCALE * 0.8, alpha: 0, duration: HOLLOW.ms });
    fadeOutMusic(this, ARRIVES_MS);
    this.time.delayedCall(ARRIVES_MS / 2, () => fadeTo(this, SceneKey.Hollow, { ms: ARRIVES_MS / 2 }));
  }

  private follow(seconds: number): void {
    if (this.phase !== CloudsPhase.Climbing) return;
    const { climb, view } = this;
    const part = Math.min(1, seconds * VIEW.follows);
    view.x = nearer(view.x, Phaser.Math.Clamp(climb.x - VIEW.aside, 0, SKY.width - GAME_WIDTH), part);
    view.y = nearer(view.y, Phaser.Math.Clamp(climb.y - VIEW.below, 0, SKY.height - GAME_HEIGHT), part);
    // Were each rounded for itself, Elfos would tremble in a picture that goes along with him
    this.cameras.main.setScroll(Math.round(climb.x) - Math.round(climb.x - view.x), Math.round(climb.y) - Math.round(climb.y - view.y));
  }

  private draw(time: number): void {
    this.drawSky();
    this.drawClouds(time);
    this.climb.pelicans.forEach((pelican, i) => this.drawPelican(this.pelicans[i], pelican));
    this.fetcher.setVisible(this.climb.fetcher !== null);
    if (this.climb.fetcher !== null) this.drawPelican(this.fetcher, this.climb.fetcher);
    if (this.phase === CloudsPhase.Climbing) {
      this.drawElfos(time);
      this.drawPouch(time);
    }
    else this.elfos.setPosition(Math.round(this.climb.x), Math.round(this.climb.y) + SINKS);
  }

  /** From below to above it goes from its lower end to its upper one. */
  private drawSky(): void {
    const { scrollX, scrollY } = this.cameras.main;
    const y = -Math.round((scrollY / (SKY.height - GAME_HEIGHT)) * (this.sky[0].height - GAME_HEIGHT));
    const aside = Math.round(scrollX * FAR);
    const first = Math.floor(aside / GAME_WIDTH);
    this.sky.forEach((picture, i) => picture.setPosition((first + i) * GAME_WIDTH - aside, y).setFlipX((first + i) % 2 === 1));
    this.moon.setPosition(Math.round(MOON.x - scrollX * MOON.far), y + MOON.y);
  }

  private drawClouds(time: number): void {
    const { clouds } = this.climb;
    for (const [id, image] of this.clouds) {
      if (clouds.some((cloud) => cloud.id === id)) continue;
      this.clouds.delete(id);
      this.dissolve(image);
    }
    for (const cloud of clouds) {
      let image = this.clouds.get(cloud.id);
      if (image === undefined) {
        image = this.add.image(0, 0, cloud.kind !== CloudKind.Puff && cloud.width < SMALL ? Asset.SmallCloud : Asset.Cloud).setOrigin(0.5, CLOUD.bears / 32).setFlipX(cloud.id % 2 === 0).setAlpha(cloud.kind === CloudKind.Thin ? THIN_ALPHA : 1).setDepth(DEPTH.clouds);
        this.clouds.set(cloud.id, image);
      }
      this.drawCloud(image, cloud, time);
    }
  }

  private drawCloud(image: Phaser.GameObjects.Image, { id, kind, x: exactX, y: exactY, width, strain, gone }: Cloud, time: number): void {
    const { climb } = this;
    // What he stands on keeps its place under him
    const x = climb.on === id ? Math.round(climb.x) + Math.round(exactX - climb.x) : Math.round(exactX);
    const y = Math.round(exactY);
    const scale = (width * CLOUD.wider) / image.width;
    if (kind !== CloudKind.Thin) {
      image.setPosition(x, y).setScale(scale);
      return;
    }
    if (gone > 0) {
      if (image.visible) this.burst(image);
      image.setVisible(false);
      return;
    }
    if (!image.visible) this.tweens.add({ targets: image, alpha: { from: 0, to: THIN_ALPHA }, duration: 300 });
    // It trembles and gets smaller the longer he stands on it
    const worn = strain / THIN.bears;
    image.setVisible(true).setPosition(x + Math.sin(time / 22) * 2.5 * worn, y).setScale(scale, scale * 0.75);
  }

  /** Little puffs fly to all sides. */
  private burst({ x, y }: Phaser.GameObjects.Image): void {
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2;
      const puff = this.add.image(x + Math.cos(angle) * 10, y + 6 + Math.sin(angle) * 4, Asset.SmallCloud).setScale(0.36).setDepth(DEPTH.clouds);
      this.tweens.add({ targets: puff, x: x + Math.cos(angle) * 44, y: y + 6 + Math.sin(angle) * 26, scale: 0.08, alpha: 0, duration: 340, ease: 'Quad.easeOut', onComplete: () => puff.destroy() });
    }
  }

  private dissolve(image: Phaser.GameObjects.Image): void {
    this.tweens.add({ targets: image, scaleX: image.scaleX * 1.5, scaleY: image.scaleY * 1.3, alpha: 0, duration: 380, onComplete: () => image.destroy() });
  }

  private drawPelican(sprite: Phaser.GameObjects.Sprite, { id, x, y }: Pelican): void {
    const stroke = strokeOf(this.climb.time, id);
    const flap = FLAPS.find(([, until]) => stroke < until);
    sprite.setPosition(Math.round(x), Math.round(y)).setFlipX(true).setOrigin(1 - BIRD_ORIGIN[0], BIRD_ORIGIN[1]).setFrame(flap === undefined ? 0 : flap[0]);
  }

  private drawElfos(time: number): void {
    const { climb, elfos, bar } = this;
    const pelican = climb.pelicans.find(({ holds }) => holds);
    this.struggle.setVisible(pelican !== undefined);
    bar.clear();
    const holder = pelican === undefined ? climb.fetcher : pelican;
    elfos.setVisible(holder === null);
    if (holder !== null) {
      if (pelican !== undefined) this.drawStruggle(pelican);
      return;
    }
    const way = climb.facing < 0 ? Walk.Left : Walk.Right;
    elfos.setCrop().setAngle(0).setDepth(DEPTH.elfos).setPosition(Math.round(climb.x), Math.round(climb.y) + SINKS).setAlpha(climb.safe > 0 && Math.floor(time / 70) % 2 === 0 ? 0.4 : 1);
    if (!climb.onGround) {
      elfos.stop();
      elfos.setFrame(climb.facing < 0 ? 'jump_left/0' : 'jump_right/0');
    } else if (climb.vx !== 0) {
      elfos.play(way, true);
      elfos.anims.timeScale = climb.chased === null ? LEG_SPEED : LEG_SPEED * 1.6;
    } else {
      elfos.stop();
      // Back from the owl, or on the ground after her blow
      elfos.setFrame(climb.chased !== null && climb.chased >= OWL.warns ? 'lie/0' : STILL[way]);
    }
  }

  /** The pouch fills as soon as Elfos is in it, and then gets empty again. */
  private fill(seconds: number): void {
    const { climb } = this;
    const holder = climb.pelicans.find(({ holds }) => holds);
    const now = holder === undefined ? climb.fetcher : holder;
    if (now !== null) this.carrier = now;
    const speed = now === null ? POUCH.empties : POUCH.fills;
    this.filled = Phaser.Math.Linear(this.filled, now === null ? 0 : 1, Math.min(1, seconds * speed));
  }

  /** He is in the dark, and kicks. */
  private drawPouch(time: number): void {
    const { pouch, peep, carrier, climb, filled } = this;
    const isSeen = carrier !== null && filled > 0.15;
    pouch.setVisible(isSeen);
    peep.setVisible(isSeen && !this.elfos.visible);
    if (carrier === null) return;
    const kick = Math.sin(time / 28) * (0.02 + climb.struggle * 0.1);
    pouch.setPosition(Math.round(carrier.x) - POUCH.x, Math.round(carrier.y) + POUCH.y).setScale(1 + kick / 3, filled * (1 - kick)).setFlipX(true);
    const looks = Math.round(Math.sin(time / 500)) * 2;
    peep.setTexture(peepTexture(this, time % 2100 > 130)).setPosition(pouch.x + looks, Math.round(pouch.y + pouch.displayHeight * POUCH.eyes));
  }

  private drawStruggle({ x, y }: Pelican): void {
    const { bar, climb } = this;
    const top = Math.max(y - 74, this.cameras.main.scrollY + 60);
    const middle = Math.max(x, 130);
    this.struggle.setPosition(middle, top);
    bar.fillStyle(0x05060a, 0.9).fillRect(middle - BAR.width / 2 - 2, top + 14, BAR.width + 4, BAR.height + 4);
    bar.fillStyle(0xffd23f).fillRect(middle - BAR.width / 2, top + 16, Math.round(BAR.width * climb.struggle), BAR.height);
  }
}
