import * as Phaser from 'phaser';
import { Asset, Walk } from '../assets';
import { Checkpoint, Collectable, healthFor, keep, reach } from '../save';
import { playMusic } from '../sound/music';
import { HOST, HOST_X, TABLE_TOP, TEA_PARTY } from '../tea/layout';
import { playEffect } from '../sound/effects';
import { Stage } from '../stages';
import { texts } from '../text/language';
import { TeaEvent, TeaParty } from '../tea/TeaParty';
import { CollectableIcon } from '../ui/CollectableIcon';
import { Note, NotePlace } from '../ui/Note';
import { showStage } from '../ui/StageTitle';
import { GAME_WIDTH } from '../view';
import { addHost } from './host';
import { SceneKey } from './keys';
import { open } from './open';
import { FEET, PartyScene, TeaPhase } from './PartyScene';
import { STILL } from './Walker';

/** Where the picture stands at the end; the fight begins in the same one. */
const LAST_SCREEN = TEA_PARTY.width - GAME_WIDTH;
const STOPS_AT = LAST_SCREEN + 352;
const ARRIVES_MS = 900;

/** A tea party that has gone on for years: Elfos runs over the tables to the one in the hat. */
export class TeaScene extends PartyScene<TeaParty> {
  private found!: Note;
  private icon!: CollectableIcon;

  constructor() {
    super(SceneKey.Tea, TEA_PARTY, 0);
  }

  protected makeParty(): TeaParty {
    return new TeaParty(Phaser.Math.RND, healthFor(Collectable.Acorn));
  }

  /** After the cutscene the picture is there already. */
  override create({ goesOn = false }: { goesOn?: boolean } = {}): void {
    reach(Checkpoint.Tea);
    super.create();
    if (!goesOn) this.cameras.main.fadeIn(700);
    playMusic(this, Asset.TeaMusic);
    this.found = new Note(this, NotePlace.Top, () => texts().collectableFound);
    this.icon = new CollectableIcon(this, Collectable.Acorn);
    addHost(this, HOST_X, HOST.foot);
    showStage(this, Stage.Tea);
  }

  protected handle(event: TeaEvent): void {
    if (event !== TeaEvent.Golden) {
      this.arrive();
      return;
    }
    keep(Collectable.Acorn);
    if (!this.icon.isFound) this.found.show();
    this.icon.fill();
    this.stopGlitter();
    this.health.show(this.party.hp, this.party.fullHp);
    playEffect(this, Asset.Won);
  }

  /** The end: he stops before the host, and the picture comes to rest. */
  private arrive(): void {
    this.phase = TeaPhase.Arriving;
    this.scatter();
    this.dropDish();
    reach(Checkpoint.Host);
    this.elfos.setAlpha(1).play(Walk.Right, true);
    this.tweens.add({
      targets: [this.elfos, this.shadow], x: STOPS_AT, duration: ARRIVES_MS / 2,
      onComplete: () => {
        this.elfos.stop();
        this.elfos.setFrame(STILL[Walk.Right]);
      },
    });
    this.tweens.add({ targets: this.elfos, y: TABLE_TOP + FEET.stands, duration: 150 });
    const camera = this.cameras.main;
    camera.stopFollow();
    this.tweens.add({ targets: camera, scrollX: LAST_SCREEN, scrollY: 0, duration: ARRIVES_MS / 2 });
    this.showHint();
    this.time.delayedCall(ARRIVES_MS, () => open(this, SceneKey.Host));
  }
}
