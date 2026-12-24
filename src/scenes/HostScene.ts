import * as Phaser from 'phaser';
import { Asset, Walk } from '../assets';
import { Checkpoint, hasDr47, healthFor, reach, setLostRespect } from '../save';
import { playBump, playEffect } from '../sound/effects';
import { say, Voice } from '../sound/voices';
import { fadeOutMusic, playMusic } from '../sound/music';
import { Duel, GLARE, HeadPlace, HOST_HP, ShotKind } from '../tea/Duel';
import { Dish, HOST, HOSTS_TABLE, TABLE_TOP, TEA_PARTY } from '../tea/layout';
import { TeaEvent } from '../tea/TeaParty';
import { onLanguageChange, texts } from '../text/language';
import { Bubble } from '../ui/Bubble';
import { HealthBar } from '../ui/HealthBar';
import { GAME_WIDTH, NEON } from '../view';
import { crumble } from './dust';
import { drawFogOver } from './fog';
import { addHost, HEAD, type Host } from './host';
import { SceneKey } from './keys';
import { open } from './open';
import { HEAD_MIDDLE, HOST_SCALE, type HostSnapshot, PartyScene, redHot, type Shown, TeaPhase, FEET } from './PartyScene';
import { DEPTH, LINE } from './tables';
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
/** A head that lies still cools down in this time. */
const COOLS_MS = 1200;
const STEAM = { every: 60, ms: 620 };
const JUMPS_BACK = { x: 300, ms: 420 };
const RAGES_MS = 900;
/** After the last hit he falls to dust, and so long after it there is nothing left but that. */
const DUST = { from: 1100, done: 4300 };
/** The seat of the armchair over the floor. */
const SEAT = 62;
const IMPRESSED_MS = 4200;
const FOG_MS = 3200;
/** The mouth of DR-47 in the pocket, over the table. */
const POCKET = 44;
const BODY_X = HOST.x + 5;

/** The skeleton with the hat loses his head, and his temper. */
export class HostScene extends PartyScene<Duel> {
  private host!: Host;
  private bar!: HealthBar;
  private shots: Shown = new Map();
  private glares: Shown = new Map();
  private untilSpark = 0;
  private untilSteam = 0;

  constructor() {
    super(SceneKey.Host, HOSTS_TABLE, TEA_PARTY.width - GAME_WIDTH);
  }

  protected makeParty(): Duel {
    return new Duel(Phaser.Math.RND, healthFor(null));
  }

  protected override hostSnapshot(): HostSnapshot {
    const { hostHp, head, shots, glares, boiling } = this.party;
    return { boiling, heat: this.headHeat, hat: this.host.head.texture.key === Asset.TeaHead, hp: hostHp, head, shots: shots.map(({ kind, x, y, vx, vy, rolling }) => ({ kind, x, y, vx, vy, rolling })), glares: glares.map(({ x, y, vx, vy }) => ({ x, y, vx, vy })) };
  }

  protected override targets(): readonly { x: number; y: number }[] {
    return [...this.party.foes, { x: BODY_X, y: 230 }, { x: BODY_X, y: 280 }];
  }

  override create(): void {
    reach(Checkpoint.Host);
    this.shots.clear();
    this.glares.clear();
    this.untilSpark = this.untilSteam = 0;
    this.headTurn = this.headHeat = 0;
    this.host = addHost(this, HOST.x, HOST.foot);
    super.create();
    this.bar = new HealthBar(this, HOST_HP, GAME_WIDTH - 8).setVisible(false);
    playMusic(this, Asset.TeaMusic);
    if (this.goesOn) {
      this.fightOn();
      return;
    }
    this.phase = TeaPhase.Opening;
    this.showHint();
    this.elfos.x = this.shadow.x = 352;
    this.goAndPoke();
  }

  protected handle(event: TeaEvent): void {
    if (event === TeaEvent.HeadOff) playEffect(this, Asset.Whoosh);
    else if (event === TeaEvent.Boil) playEffect(this, Asset.Kettle);
    else if (event === TeaEvent.Glare) playEffect(this, Asset.Shock);
    else if (event === TeaEvent.Fizzle) playEffect(this, Asset.Sizzle);
    else if (event === TeaEvent.HostHit) this.shake();
    else this.win();
  }

  protected override draw(time = 0): void {
    this.heat(time);
    super.draw(time);
    const { party, host } = this;
    this.sync(this.shots, party.shots, DEPTH.flying, ({ kind }) => (kind === ShotKind.Head ? Asset.TeaSkull : Asset.TeaCup), (image, { kind, x, y, vx }) => {
      if (kind === ShotKind.Head) this.rollHead(image, x, y, vx);
      else image.setScale(0.8).setPosition(x, y - 8).setAngle((time * -0.6) % 360);
    }, (image) => this.shatter(image));
    this.drawGlares(time);
    host.body.setAngle(party.windup * (party.head === HeadPlace.On ? 5 : 3));
    host.head.setVisible(party.head !== HeadPlace.Off).setAngle(party.windup * 14 + Math.sin(time / 260) * 2).setOrigin(HEAD.x, HEAD.y).setTint(redHot(party.head === HeadPlace.On ? party.boiling : this.headHeat));
    const { x, y, done } = party.homeward;
    if (party.head === HeadPlace.Home) {
      // It starts from where it lies, as it lies, and comes to the neck upright
      const { Linear } = Phaser.Math;
      host.head.setOrigin(Linear(0.5, HEAD.x, done), Linear(0.5, HEAD.y, done));
      host.head.setPosition(Linear(x, host.neck.x, done), Linear(y - HEAD_MIDDLE, host.neck.y, done) - Math.sin(done * Math.PI) * 70).setAngle((1 - done) * (this.headTurn - 720));
    } else {
      // He trembles with rage
      host.head.setPosition(host.neck.x + Math.sin(time / 14) * 2 * party.boiling, host.neck.y);
      if (party.head === HeadPlace.On) this.headTurn = 0;
    }
  }

  /** Off his neck the head stays red until it lies still; then it cools down. A hot head steams. */
  private heat(time: number): void {
    const { party } = this;
    const thrown = party.shots.find(({ kind }) => kind === ShotKind.Head);
    if (thrown !== undefined) this.headHeat = 1;
    else {
      if (this.headHeat === 1) playEffect(this, Asset.Sizzle);
      this.headHeat = Math.max(0, this.headHeat - this.game.loop.delta / COOLS_MS);
    }
    const heat = Math.max(this.headHeat, party.boiling);
    if (heat === 0 || time < this.untilSteam) return;
    // The hotter, the more
    this.untilSteam = time + STEAM.every / (0.4 + heat);
    const lying = party.lying.find(({ dish }) => dish === Dish.Head);
    if (thrown !== undefined) this.steam(thrown.x, thrown.y - HEAD_MIDDLE, 1);
    else if (lying !== undefined) this.steam(lying.x, lying.y - HEAD_MIDDLE * 1.6, 1);
    else if (party.boiling > 0) {
      // Out of both ears
      this.steam(this.host.neck.x - 20, this.host.neck.y - 40, -1);
      this.steam(this.host.neck.x + 26, this.host.neck.y - 34, 1);
    }
  }

  private steam(x: number, y: number, side: number): void {
    const { RND } = Phaser.Math;
    const puff = this.add.rectangle(x, y, 8, 8, RND.pick([0xffffff, 0xdfe6f4, 0xb9c4dc]), 0.9).setDepth(DEPTH.flying);
    this.tweens.add({ targets: puff, x: x + side * RND.between(8, 34), y: y - RND.between(30, 64), scale: 2.2, alpha: 0, duration: STEAM.ms, ease: 'Quad.easeOut', onComplete: () => puff.destroy() });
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

  /** His head is a skull already, and his hat lies there. */
  private fightOn(): void {
    this.host.head.setTexture(Asset.TeaSkull);
    this.add.image(HAT.lies.x, HAT.lies.y, Asset.TeaHat).setScale(HOST_SCALE).setAngle(HAT.lies.angle).setDepth(DEPTH.flying);
    this.bar.setVisible(true).show(this.party.hostHp);
    playMusic(this, Asset.RaceMusic);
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

  /** The head falls off for good, and nothing but dust is left of him in his armchair. */
  private win(): void {
    this.shake();
    this.phase = TeaPhase.Won;
    reach(Checkpoint.Caterpillar);
    playEffect(this, Asset.Won);
    this.dropDish();
    this.scatter();
    for (const shown of [this.shots, this.glares]) {
      for (const image of shown.values()) image.destroy();
      shown.clear();
    }
    this.party.glares = [];
    const { head, body } = this.host;
    head.setVisible(true).setDepth(DEPTH.flying).setPosition(this.party.homeward.x, this.party.homeward.y).setOrigin(0.5);
    this.tweens.add({ targets: head, x: FALLS.x, angle: -470, duration: 900, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: head, y: TABLE_TOP - HEAD_MIDDLE, duration: 900, ease: 'Bounce.easeOut' });
    this.time.delayedCall(DUST.from, () => {
      playEffect(this, Asset.Whoosh);
      crumble(this, body, Asset.TeaChair, [HOST.foot - SEAT, HOST.foot]);
      crumble(this, head, null, [TABLE_TOP + LINE]);
    });
    this.elfos.stop();
    this.elfos.setAlpha(1).setFrame('cheer/0');
    this.tweens.add({ targets: this.elfos, y: TABLE_TOP + FEET.stands, duration: 200 });
    this.showHint();
    if (!hasDr47()) this.time.delayedCall(DUST.done, () => this.veil());
    else this.time.delayedCall(DUST.done, () => this.impress());
  }

  /** DR-47 speaks from the pocket. */
  private impress(): void {
    playEffect(this, Asset.Robot);
    setLostRespect(false);
    const speech = new Bubble(this, undefined, DEPTH.screen);
    const write = (): void => speech.say(texts().impressed, this.elfos.x, TABLE_TOP - POCKET, NEON);
    write();
    onLanguageChange(this, write);
    this.time.delayedCall(Math.max(IMPRESSED_MS, say(this, Voice.DrImpressed) + 700), () => this.veil());
  }

  private veil(): void {
    playEffect(this, Asset.Wave);
    fadeOutMusic(this, FOG_MS);
    drawFogOver(this, FOG_MS, DEPTH.screen + 1, () => open(this, SceneKey.Caterpillar));
  }
}
