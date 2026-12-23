import * as Phaser from 'phaser';
import { Asset, Walk } from '../assets';
import { Checkpoint, healthFor, reach } from '../save';
import { playBump, playEffect } from '../sound/effects';
import { playMusic } from '../sound/music';
import { Duel, GLARE, HeadPlace, HOST_HP, ShotKind } from '../tea/Duel';
import { HOST, HOSTS_TABLE, TABLE_TOP, TEA_PARTY } from '../tea/layout';
import { TeaEvent } from '../tea/TeaParty';
import { HealthBar } from '../ui/HealthBar';
import { GAME_WIDTH } from '../view';
import { addHost, type Host } from './host';
import { SceneKey } from './keys';
import { fadeTo } from './open';
import { HOST_SCALE, type HostSnapshot, PartyScene, type Shown, TeaPhase, FEET } from './PartyScene';
import { DEPTH } from './tables';
import { glareTexture } from './teaTextures';
import { SOLES, STILL } from './Walker';

/** Elfos goes up to him, pokes him three times, and starts back from the head. */
const POKES_AT = 429;
const COMES_MS = 800;
const POKE = { times: 3, ms: 170, every: 520, leans: 13 };
/** The pictures of the poke, and where he stands in them: they are wider than the others. */
enum Poke {
  Bent,
  Stretched,
}
const POKER_ORIGIN = [16 / 40, SOLES] as const;
const FALLS = { x: 372, ms: 520, lies: 1100, home: 600 };
/** Where the hat is on his head, and where it lies in the end. */
const HAT = { right: -3, over: 36, rises: 46, ms: 1100, lies: { x: 598, y: 338, angle: -13 } };
/** Behind a glare. */
const SPARKS = { every: 45, ms: 420, colours: [0xb05cff, 0xe3b8ff, 0x7a2fc0] };
const JUMPS_BACK = { x: 300, ms: 420 };
const RAGES_MS = 900;
const WON_MS = 3200;
const BODY_X = HOST.x + 5;

/** The skeleton with the hat loses his head, and his temper. */
export class HostScene extends PartyScene<Duel> {
  private host!: Host;
  private bar!: HealthBar;
  private shots: Shown = new Map();
  private glares: Shown = new Map();
  private untilSpark = 0;

  constructor() {
    super(SceneKey.Host, HOSTS_TABLE, TEA_PARTY.width - GAME_WIDTH);
  }

  protected makeParty(): Duel {
    return new Duel(Phaser.Math.RND, healthFor(null));
  }

  protected override hostSnapshot(): HostSnapshot {
    const { hostHp, head, shots, glares } = this.party;
    return { hat: this.host.head.texture.key === Asset.TeaHead, hp: hostHp, head, shots: shots.map(({ kind, x, y, vx, vy, rolling }) => ({ kind, x, y, vx, vy, rolling })), glares: glares.map(({ x, y, vx, vy }) => ({ x, y, vx, vy })) };
  }

  protected override targets(): readonly { x: number; y: number }[] {
    return [...this.party.foes, { x: BODY_X, y: 230 }, { x: BODY_X, y: 280 }];
  }

  override create(): void {
    reach(Checkpoint.Host);
    this.shots.clear();
    this.glares.clear();
    this.untilSpark = 0;
    this.host = addHost(this, HOST.x, HOST.foot);
    super.create();
    this.bar = new HealthBar(this, HOST_HP, GAME_WIDTH - 8).setVisible(false);
    playMusic(this, Asset.TeaMusic);
    this.phase = TeaPhase.Opening;
    this.showHint();
    this.elfos.x = this.shadow.x = 352;
    this.goAndPoke();
  }

  protected handle(event: TeaEvent): void {
    if (event === TeaEvent.HeadOff) playEffect(this, Asset.Whoosh);
    else if (event === TeaEvent.Glare) playEffect(this, Asset.Shock);
    else if (event === TeaEvent.Fizzle) playEffect(this, Asset.Sizzle);
    else if (event === TeaEvent.HostHit) this.shake();
    else this.win();
  }

  protected override draw(time = 0): void {
    super.draw(time);
    const { party, host } = this;
    this.sync(this.shots, party.shots, DEPTH.flying, ({ kind }) => (kind === ShotKind.Head ? Asset.TeaSkull : Asset.TeaCup), (image, { kind, x, y, vx }) => {
      const isHead = kind === ShotKind.Head;
      // It rolls: as far round as it goes
      image.setScale(isHead ? HOST_SCALE : 0.8).setPosition(x, y - (isHead ? 26 : 8)).setAngle(isHead ? image.angle + (vx / 60) * 2.2 : (time * -0.6) % 360);
    }, (image) => this.shatter(image));
    this.drawGlares(time);
    host.body.setAngle(party.windup * (party.head === HeadPlace.On ? 5 : 3));
    host.head.setVisible(party.head !== HeadPlace.Off).setAngle(party.windup * 14 + Math.sin(time / 260) * 2);
    const { x, y, done } = party.homeward;
    if (party.head === HeadPlace.Home) {
      host.head.setPosition(Phaser.Math.Linear(x, host.neck.x, done), Phaser.Math.Linear(y, host.neck.y, done) - Math.sin(done * Math.PI) * 70).setAngle((1 - done) * -540);
    } else host.head.setPosition(host.neck.x, host.neck.y);
  }

  /** They leave a trail of sparks. */
  private drawGlares(time: number): void {
    this.sync(this.glares, this.party.glares, DEPTH.flying, () => glareTexture(this), (image, { x, y, vx, vy }) => image.setPosition(x, y - GLARE.size / 2).setRotation(Math.atan2(vy, vx)).setScale(1.1 + Math.sin(time / 50) * 0.15), (image) => this.fizzle(image));
    if (time < this.untilSpark) return;
    this.untilSpark = time + SPARKS.every;
    for (const { x, y } of this.party.glares) {
      const spark = this.add.rectangle(x + Phaser.Math.RND.between(-3, 3), y - GLARE.size / 2 + Phaser.Math.RND.between(-3, 3), 6, 6, Phaser.Math.RND.pick(SPARKS.colours)).setDepth(DEPTH.elfos);
      this.tweens.add({ targets: spark, alpha: 0, scale: 0.3, duration: SPARKS.ms, onComplete: () => spark.destroy() });
    }
  }

  private fizzle(image: Phaser.GameObjects.Image): void {
    for (let i = 0; i < 8; i++) {
      const way = (i / 8) * Math.PI * 2;
      const spark = this.add.rectangle(image.x, image.y, 6, 6, SPARKS.colours[i % SPARKS.colours.length]).setDepth(DEPTH.flying);
      this.tweens.add({ targets: spark, x: image.x + Math.cos(way) * 26, y: image.y + Math.sin(way) * 26, alpha: 0, duration: 320, ease: 'Quad.easeOut', onComplete: () => spark.destroy() });
    }
    image.destroy();
  }

  private goAndPoke(): void {
    this.elfos.play(Walk.Right, true);
    this.tweens.add({
      targets: [this.elfos, this.shadow], x: POKES_AT, duration: COMES_MS,
      onComplete: () => {
        this.elfos.stop();
        this.elfos.setFrame(STILL[Walk.Right]);
        this.poke();
      },
    });
  }

  private poke(): void {
    const { head, body } = this.host;
    const { x, y, scale } = this.elfos;
    this.elfos.setVisible(false);
    const poker = this.add.sprite(x, y, Asset.ElfosPoke, Poke.Bent).setOrigin(...POKER_ORIGIN).setScale(scale).setDepth(DEPTH.elfos);
    for (let i = 0; i < POKE.times; i++) {
      this.time.delayedCall(i * POKE.every + POKE.ms * 2, () => poker.setFrame(Poke.Bent).setX(x));
      this.time.delayedCall(i * POKE.every + POKE.ms, () => {
        poker.setFrame(Poke.Stretched).setX(x + POKE.leans);
        playEffect(this, Asset.Key);
        this.tweens.add({ targets: head, angle: (i + 1) * 9, duration: 90, yoyo: i + 1 < POKE.times, ease: 'Quad.easeOut' });
        this.tweens.add({ targets: body, angle: 1.5, duration: 90, yoyo: true });
      });
    }
    this.time.delayedCall(POKE.times * POKE.every + 250, () => {
      poker.destroy();
      this.elfos.setVisible(true);
      this.loseHead();
    });
  }

  private loseHead(): void {
    const { head, neck } = this.host;
    this.loseHat();
    head.setTexture(Asset.TeaSkull).setDepth(DEPTH.flying);
    this.tweens.add({ targets: head, x: FALLS.x, angle: -350, duration: FALLS.ms });
    this.tweens.add({ targets: head, y: TABLE_TOP, duration: FALLS.ms, ease: 'Bounce.easeOut', onComplete: () => playEffect(this, Asset.Clank) });
    this.elfos.setFrame('jump_right/0');
    playEffect(this, Asset.Hop);
    this.tweens.add({ targets: [this.elfos, this.shadow], x: JUMPS_BACK.x, duration: JUMPS_BACK.ms });
    this.tweens.add({ targets: this.elfos, y: this.elfos.y - 44, duration: JUMPS_BACK.ms / 2, ease: 'Quad.easeOut', yoyo: true, onComplete: () => this.elfos.setFrame(STILL[Walk.Right]) });
    this.time.delayedCall(FALLS.ms + FALLS.lies, () => {
      playEffect(this, Asset.Whoosh);
      this.tweens.add({ targets: head, x: neck.x, angle: 0, duration: FALLS.home });
      this.tweens.chain({ targets: head, tweens: [
        { y: neck.y - 60, duration: FALLS.home / 2, ease: 'Quad.easeOut' },
        { y: neck.y, duration: FALLS.home / 2, ease: 'Quad.easeIn', onComplete: () => this.fight() },
      ] });
    });
  }

  /** It falls off his head, down to the floor behind the armchair, and stays there. */
  private loseHat(): void {
    const { head } = this.host;
    const hat = this.add.image(head.x + HAT.right, head.y - HAT.over, Asset.TeaHat).setScale(HOST_SCALE).setAngle(head.angle).setDepth(DEPTH.flying);
    this.tweens.add({ targets: hat, x: HAT.lies.x, angle: 360 + HAT.lies.angle, duration: HAT.ms });
    this.tweens.chain({ targets: hat, tweens: [
      { y: hat.y - HAT.rises, duration: HAT.ms * 0.35, ease: 'Quad.easeOut' },
      { y: HAT.lies.y, duration: HAT.ms * 0.65, ease: 'Bounce.easeOut' },
    ] });
  }

  private fight(): void {
    this.host.head.setDepth(DEPTH.host);
    playBump(this);
    playEffect(this, Asset.Rumble);
    this.cameras.main.shake(300, 0.012);
    playMusic(this, Asset.RaceMusic);
    this.time.delayedCall(RAGES_MS, () => {
      this.party.x = this.elfos.x;
      this.bar.setVisible(true);
      this.phase = TeaPhase.Playing;
      this.showHint();
    });
  }

  private shake(): void {
    this.bar.show(this.party.hostHp);
    playEffect(this, Asset.Clank);
    this.cameras.main.shake(180, 0.012);
    this.host.body.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(90, () => this.host.body.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
  }

  /** The head falls off for good, and he slumps in his armchair. */
  private win(): void {
    this.shake();
    this.phase = TeaPhase.Won;
    reach(Checkpoint.End);
    playEffect(this, Asset.Won);
    this.dropDish();
    this.scatter();
    for (const shown of [this.shots, this.glares]) {
      for (const image of shown.values()) image.destroy();
      shown.clear();
    }
    this.party.glares = [];
    const { head, body } = this.host;
    head.setVisible(true).setDepth(DEPTH.flying).setPosition(this.party.homeward.x, this.party.homeward.y);
    this.tweens.add({ targets: head, x: FALLS.x, angle: -470, duration: 900, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: head, y: TABLE_TOP, duration: 900, ease: 'Bounce.easeOut' });
    this.tweens.add({ targets: body, angle: 7, y: HOST.foot + 8, duration: 700, ease: 'Bounce.easeOut' });
    this.elfos.stop();
    this.elfos.setAlpha(1).setFrame('cheer/0');
    this.tweens.add({ targets: this.elfos, y: TABLE_TOP + FEET.stands, duration: 200 });
    this.showHint();
    this.time.delayedCall(WON_MS, () => fadeTo(this, SceneKey.ToBeContinued, { ms: 900, colour: [255, 240, 180] }));
  }
}
