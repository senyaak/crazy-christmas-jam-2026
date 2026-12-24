import * as Phaser from 'phaser';
import { Asset, Walk } from '../assets';
import { Climb, ClimbEvent, type Cloud, ELFOS, type Pelican, THIN } from '../clouds/Climb';
import { BRANCH, CloudKind, GROUND, SKY, TRUNK } from '../clouds/sky';
import { Checkpoint, fullHp, reach } from '../save';
import { playBump, playEffect } from '../sound/effects';
import { playMusic } from '../sound/music';
import { onLanguageChange, texts } from '../text/language';
import { HealthBar } from '../ui/HealthBar';
import { holdKeys, KeyName, onKey } from '../ui/onKey';
import { showStage } from '../ui/StageTitle';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { Smoker } from './CaterpillarScene';
import { FOG, partFog } from './fog';
import { SceneKey } from './keys';
import { fadeTo, pause } from './open';
import { SOLES, STILL } from './Walker';

const DEPTH = { oak: 1, puffs: 2, clouds: 3, elfos: 5, pelicans: 6, caught: 7, grass: 8, bubble: 9, fog: 15 };
const SCALE = 1.5;
/** So far his soles sink into what he stands on. */
const SINKS = 5;
const LEG_SPEED = 2.2;
/** A cloud bears him a little below its upper edge, and its picture is a little wider than it bears. */
const CLOUD = { bears: 9, wider: 1.12, width: 122 };
/** The branch in the picture of the oak. */
const OAK_BRANCH = 256;
const SMOKER_X = 95;
/** He is so far below the upper edge of the picture, and the picture goes after him so quickly. */
const VIEW = { below: 215, follows: 7 };
/** At the end the picture shows how big the trunk is. */
const TRUNK_SEEN = { scroll: TRUNK.to - GAME_WIDTH, ms: 2200 };
/** The middle of a pelican in his frame. */
const BIRD_ORIGIN = [62 / 121, 60 / 150] as const;
const FLAPS = [0, 1, 2, 1];
const FLAP_MS = { flies: 130, carries: 60 };
/** What is seen of Elfos in the beak: so many rows of his frame. */
const IN_BEAK = { rows: 23, x: 40, y: 0 };
const NEAR = 8;
const ABOVE = 34;
const HINT_MS = 9000;
const ARRIVES_MS = 4200;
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
  /** The upper edge of the picture. */
  scroll: number;
}

/** Over the smoke of the caterpillar, up from the clearing into the crown of an oak. */
export class CloudsScene extends Phaser.Scene {
  private phase = CloudsPhase.Climbing;
  private climb!: Climb;
  private sky!: Phaser.GameObjects.Image;
  private clouds = new Map<number, Phaser.GameObjects.Image>();
  private pelicans: Phaser.GameObjects.Sprite[] = [];
  private smoker!: Phaser.GameObjects.Sprite;
  private elfos!: Phaser.GameObjects.Sprite;
  private hint!: Phaser.GameObjects.Text;
  private struggle!: Phaser.GameObjects.Text;
  private bar!: Phaser.GameObjects.Graphics;
  private jumps = false;
  private held!: Record<'left' | 'right' | 'jump', () => boolean>;

  constructor() {
    super(SceneKey.Clouds);
  }

  snapshot(): CloudsSnapshot {
    const { time, x, y, isCaught, struggle } = this.climb;
    return { phase: this.phase, time, x, y, caught: isCaught, struggle, scroll: this.cameras.main.scrollY };
  }

  create(): void {
    reach(Checkpoint.Clouds);
    this.phase = CloudsPhase.Climbing;
    this.climb = new Climb();
    this.clouds.clear();
    this.jumps = false;
    const camera = this.cameras.main;
    camera.setBounds(0, 0, TRUNK.to, SKY.height).fadeIn(400, ...FOG.fade);
    camera.scrollY = SKY.height - GAME_HEIGHT;
    playMusic(this, Asset.SkyMusic);

    this.sky = this.add.image(0, 0, Asset.Sky).setOrigin(0).setScrollFactor(0);
    this.add.image(0, BRANCH.y - OAK_BRANCH, Asset.Oak).setOrigin(0).setDepth(DEPTH.oak);
    this.smoker = this.add.sprite(SMOKER_X, GROUND + 6, Asset.Caterpillar, Smoker.Looks).setOrigin(0.5, 1).setDepth(DEPTH.puffs);
    this.add.image(0, SKY.height, Asset.Clearing).setOrigin(0, 1).setDepth(DEPTH.oak);
    this.pelicans = this.climb.pelicans.map(() => this.add.sprite(0, 0, Asset.Pelican, 0).setOrigin(...BIRD_ORIGIN).setDepth(DEPTH.pelicans));
    this.elfos = this.add.sprite(this.climb.x, GROUND, Asset.Elfos, STILL[Walk.Right]).setOrigin(0.5, SOLES).setScale(SCALE).setDepth(DEPTH.elfos);
    this.struggle = this.add.text(0, 0, '', textStyle(FontSize.Normal, Colour.Selected)).setOrigin(0.5).setStroke(Colour.Night, 6).setDepth(DEPTH.bubble).setVisible(false);
    this.bar = this.add.graphics().setDepth(DEPTH.bubble);
    new HealthBar(this, fullHp());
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
    showStage(this, 2, 3);
  }

  override update(time: number, delta: number): void {
    if (this.phase === CloudsPhase.Climbing) {
      const pressed = { run: this.run(), jump: this.jumps, held: this.held.jump() || this.input.activePointer.isDown };
      this.jumps = false;
      for (const event of this.climb.step(delta / 1000, pressed)) this.show(event);
    }
    this.follow(delta / 1000);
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
    else if (event === ClimbEvent.Gone) playEffect(this, Asset.Whoosh);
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
      playBump(this);
      this.cameras.main.shake(140, 0.008);
    } else if (event === ClimbEvent.Oak) this.arrive();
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

  private arrive(): void {
    this.phase = CloudsPhase.Arrived;
    reach(Checkpoint.End);
    playEffect(this, Asset.Won);
    this.elfos.stop();
    this.elfos.setFrame('cheer/0');
    this.hint.setVisible(false);
    this.tweens.add({ targets: this.cameras.main, scrollX: TRUNK_SEEN.scroll, delay: 500, duration: TRUNK_SEEN.ms, ease: 'Sine.easeInOut' });
    this.time.delayedCall(ARRIVES_MS, () => fadeTo(this, SceneKey.ToBeContinued, { ms: 900, colour: [255, 240, 180] }));
  }

  private follow(seconds: number): void {
    const camera = this.cameras.main;
    const wanted = Phaser.Math.Clamp(this.climb.y - VIEW.below, 0, SKY.height - GAME_HEIGHT);
    camera.scrollY = Phaser.Math.Linear(camera.scrollY, wanted, Math.min(1, seconds * VIEW.follows));
  }

  private draw(time: number): void {
    // The sky is far away: it goes by more slowly, and its ends are those of the climb
    const { scrollY } = this.cameras.main;
    this.sky.setY(-Math.round((scrollY / (SKY.height - GAME_HEIGHT)) * (this.sky.height - GAME_HEIGHT)));
    this.drawClouds(time);
    this.climb.pelicans.forEach((pelican, i) => this.drawPelican(this.pelicans[i], pelican, time));
    if (this.phase === CloudsPhase.Climbing) this.drawElfos(time);
    else this.elfos.setPosition(this.climb.x, this.climb.y + SINKS);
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
        image = this.add.image(0, 0, Asset.Cloud).setOrigin(0.5, CLOUD.bears / 32).setFlipX(cloud.id % 2 === 0).setDepth(DEPTH.clouds);
        this.clouds.set(cloud.id, image);
      }
      this.drawCloud(image, cloud, time);
    }
  }

  private drawCloud(image: Phaser.GameObjects.Image, { kind, x, y, width, strain, gone }: Cloud, time: number): void {
    const scale = (width * CLOUD.wider) / CLOUD.width;
    if (kind !== CloudKind.Thin) {
      image.setPosition(x, y).setScale(scale);
      return;
    }
    if (gone > 0) {
      if (image.visible) this.dissolve(this.add.image(image.x, image.y, Asset.Cloud).setOrigin(0.5, CLOUD.bears / 32).setScale(image.scaleX, image.scaleY).setAlpha(image.alpha).setDepth(DEPTH.clouds));
      image.setVisible(false);
      return;
    }
    // It trembles and gets thinner the longer he stands on it
    const worn = strain / THIN.bears;
    image.setVisible(true).setPosition(x + Math.sin(time / 22) * 2.5 * worn, y).setScale(scale * (1 - worn * 0.2), scale * 0.7 * (1 - worn * 0.35)).setAlpha(0.62 - worn * 0.34);
  }

  private dissolve(image: Phaser.GameObjects.Image): void {
    this.tweens.add({ targets: image, scaleX: image.scaleX * 1.5, scaleY: image.scaleY * 1.3, alpha: 0, duration: 380, onComplete: () => image.destroy() });
  }

  private drawPelican(sprite: Phaser.GameObjects.Sprite, { x, y, way, holds }: Pelican, time: number): void {
    const beat = Math.floor(time / (holds ? FLAP_MS.carries : FLAP_MS.flies) + x / 400);
    sprite.setPosition(x, y).setFlipX(way < 0).setOrigin(way < 0 ? 1 - BIRD_ORIGIN[0] : BIRD_ORIGIN[0], BIRD_ORIGIN[1]).setFrame(FLAPS[beat % FLAPS.length]).setAngle(holds ? way * 14 : 0);
  }

  private drawElfos(time: number): void {
    const { climb, elfos, bar } = this;
    const pelican = climb.pelicans.find(({ holds }) => holds);
    this.struggle.setVisible(pelican !== undefined);
    bar.clear();
    if (pelican !== undefined) {
      this.drawCaught(pelican, time);
      return;
    }
    const way = climb.facing < 0 ? Walk.Left : Walk.Right;
    elfos.setCrop().setAngle(0).setDepth(DEPTH.elfos).setPosition(climb.x, climb.y + SINKS).setAlpha(climb.safe > 0 && Math.floor(time / 70) % 2 === 0 ? 0.4 : 1);
    if (!climb.onGround) {
      elfos.stop();
      elfos.setFrame(climb.facing < 0 ? 'jump_left/0' : 'jump_right/0');
    } else if (climb.vx !== 0) {
      elfos.play(way, true);
      elfos.anims.timeScale = LEG_SPEED;
    } else {
      elfos.stop();
      elfos.setFrame(STILL[way]);
    }
  }

  /** His upper half looks out of the beak, and he kicks. */
  private drawCaught({ x, y, way }: Pelican, time: number): void {
    const { elfos, bar, climb } = this;
    elfos.stop();
    elfos.setFrame('cheer/0').setCrop(0, 0, 32, IN_BEAK.rows).setAlpha(1).setDepth(DEPTH.caught);
    elfos.setPosition(x + way * IN_BEAK.x + Math.sin(time / 28) * (1 + climb.struggle * 4), y + IN_BEAK.y + (30 - IN_BEAK.rows) * SCALE + 10).setAngle(way * 14);
    const top = Math.max(y - 74, this.cameras.main.scrollY + 60);
    const middle = Phaser.Math.Clamp(x, 130, SKY.width - 130);
    this.struggle.setPosition(middle, top);
    bar.fillStyle(0x05060a, 0.9).fillRect(middle - BAR.width / 2 - 2, top + 14, BAR.width + 4, BAR.height + 4);
    bar.fillStyle(0xffd23f).fillRect(middle - BAR.width / 2, top + 16, Math.round(BAR.width * climb.struggle), BAR.height);
  }
}
