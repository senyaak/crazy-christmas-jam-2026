import * as Phaser from 'phaser';
import { Asset, Walk } from '../assets';
import { Checkpoint, reach } from '../save';
import { playBump, playEffect } from '../sound/effects';
import { playMusic } from '../sound/music';
import { Duel, HeadPlace, HOST_HP, ShotKind } from '../tea/Duel';
import { HOST, HOSTS_TABLE, TABLE_TOP, TEA_PARTY } from '../tea/layout';
import { TeaEvent } from '../tea/TeaParty';
import { HealthBar } from '../ui/HealthBar';
import { showStage } from '../ui/StageTitle';
import { GAME_WIDTH } from '../view';
import { addHost, type Host } from './host';
import { SceneKey } from './keys';
import { fadeTo } from './open';
import { DEPTH, HOST_SCALE, type HostSnapshot, PartyScene, type Shown, TeaPhase } from './PartyScene';
import { STILL } from './Walker';

/** Elfos goes up to him, pokes him three times, and starts back from the head. */
const POKES_AT = 421;
const COMES_MS = 800;
const POKE = { times: 3, ms: 170, every: 520, reach: 14 };
const FALLS = { x: 372, ms: 520, lies: 1100, home: 600 };
const JUMPS_BACK = { x: 300, ms: 420 };
const TITLE_MS = 1700;
const WON_MS = 3200;
const BODY_X = HOST.x + 5;

/** The skeleton with the hat loses his head, and his temper. */
export class HostScene extends PartyScene<Duel> {
  private host!: Host;
  private bar!: HealthBar;
  private shots: Shown = new Map();

  constructor() {
    super(SceneKey.Host, HOSTS_TABLE, TEA_PARTY.width - GAME_WIDTH);
  }

  protected makeParty(): Duel {
    return new Duel(Phaser.Math.RND);
  }

  protected override hostSnapshot(): HostSnapshot {
    const { hostHp, head, shots } = this.party;
    return { hp: hostHp, head, shots: shots.map(({ kind, x, y, vx, vy, rolling }) => ({ kind, x, y, vx, vy, rolling })) };
  }

  protected override targets(): readonly { x: number; y: number }[] {
    return [...this.party.foes, { x: BODY_X, y: 230 }, { x: BODY_X, y: 280 }];
  }

  override create(): void {
    reach(Checkpoint.Host);
    this.shots.clear();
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
    else if (event === TeaEvent.HostHit) this.shake();
    else this.win();
  }

  protected override draw(time = 0): void {
    super.draw(time);
    const { party, host } = this;
    this.sync(this.shots, party.shots, DEPTH.flying, ({ kind }) => (kind === ShotKind.Head ? Asset.TeaHead : Asset.TeaCup), (image, { kind, x, y, vx }) => {
      const isHead = kind === ShotKind.Head;
      // It rolls: as far round as it goes
      image.setScale(isHead ? HOST_SCALE : 0.8).setPosition(x, y - (isHead ? 26 : 8)).setAngle(isHead ? image.angle + (vx / 60) * 2.2 : (time * -0.6) % 360);
    }, (image) => this.shatter(image));
    host.body.setAngle(party.windup * (party.head === HeadPlace.On ? 5 : 3));
    host.head.setVisible(party.head !== HeadPlace.Off).setAngle(party.windup * 14 + Math.sin(time / 260) * 2);
    const { x, y, done } = party.homeward;
    if (party.head === HeadPlace.Home) {
      host.head.setPosition(Phaser.Math.Linear(x, host.neck.x, done), Phaser.Math.Linear(y, host.neck.y, done) - Math.sin(done * Math.PI) * 70).setAngle((1 - done) * -540);
    } else host.head.setPosition(host.neck.x, host.neck.y);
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
    const parts = [
      this.add.rectangle(0, 0, 10, 4, 0x2f6b34).setOrigin(0, 0.5),
      this.add.rectangle(10, 0, 4, 4, 0xe8a27a).setOrigin(0, 0.5),
      this.add.rectangle(14, -1, 4, 2, 0xe8a27a).setOrigin(0, 0.5),
    ];
    const arm = this.add.container(POKES_AT - 4, TABLE_TOP - 17, parts).setDepth(DEPTH.elfos);
    this.tweens.add({ targets: arm, x: arm.x + POKE.reach, duration: POKE.ms, yoyo: true, repeat: POKE.times - 1, repeatDelay: POKE.every - POKE.ms * 2 });
    for (let i = 0; i < POKE.times; i++) {
      this.time.delayedCall(i * POKE.every + POKE.ms, () => {
        playEffect(this, Asset.Key);
        this.tweens.add({ targets: head, angle: (i + 1) * 9, duration: 90, yoyo: i + 1 < POKE.times, ease: 'Quad.easeOut' });
        this.tweens.add({ targets: body, angle: 1.5, duration: 90, yoyo: true });
      });
    }
    this.time.delayedCall(POKE.times * POKE.every + 250, () => {
      arm.destroy();
      this.loseHead();
    });
  }

  private loseHead(): void {
    const { head, neck } = this.host;
    head.setDepth(DEPTH.flying);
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

  private fight(): void {
    this.host.head.setDepth(DEPTH.host);
    playBump(this);
    playEffect(this, Asset.Rumble);
    this.cameras.main.shake(300, 0.012);
    playMusic(this, Asset.RaceMusic);
    showStage(this, 2, 5);
    this.time.delayedCall(TITLE_MS, () => {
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
    this.carried.setVisible(false);
    for (const image of this.shots.values()) image.destroy();
    this.shots.clear();
    const { head, body } = this.host;
    head.setVisible(true).setDepth(DEPTH.flying).setPosition(this.party.homeward.x, this.party.homeward.y);
    this.tweens.add({ targets: head, x: FALLS.x, angle: -470, duration: 900, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: head, y: TABLE_TOP, duration: 900, ease: 'Bounce.easeOut' });
    this.tweens.add({ targets: body, angle: 7, y: HOST.foot + 8, duration: 700, ease: 'Bounce.easeOut' });
    this.elfos.stop();
    this.elfos.setAlpha(1).setFrame('cheer/0');
    this.tweens.add({ targets: this.elfos, y: TABLE_TOP + 2, duration: 200 });
    this.showHint();
    this.time.delayedCall(WON_MS, () => fadeTo(this, SceneKey.ToBeContinued, { ms: 900, colour: [255, 240, 180] }));
  }
}
