import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { Talk } from '../dialogue/Talk';
import { DoorLock, Entry } from '../door/DoorLock';
import { Checkpoint, Collectable, fullHp, passDoor, reach } from '../save';
import { playBump, playEffect } from '../sound/effects';
import { answersOf, DOOR_VOICES, hush, say, Voice } from '../sound/voices';
import { playMusic } from '../sound/music';
import { countOf, doorDialogue, DoorPassage } from '../text/dialogue/door';
import { onLanguageChange, texts } from '../text/language';
import { DoorPanel, Mood } from '../ui/DoorPanel';
import { CollectableIcon } from '../ui/CollectableIcon';
import { HealthBar } from '../ui/HealthBar';
import { Note, NotePlace } from '../ui/Note';
import { KeyName, onDigit, onKey } from '../ui/onKey';
import { TalkBox } from '../ui/TalkBox';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { addDrowning } from './drowning';
import { restore } from '../session';
import { SceneKey } from './keys';
import { fadeTo, pause } from './open';
import { SWELL, swellTexture, waterTexture } from './riverTextures';

/** The leaf of the door in the picture. It hangs on its right side. */
const LEAF = { x: 445, y: 29, width: 116, height: 208 };
const MIDDLE = { x: LEAF.x + LEAF.width / 2, y: LEAF.y + LEAF.height / 2 - 14 };
const ELFOS = { x: 250, y: 246, scale: 4 };
/** Where his soles are in a frame. */
const SOLES = 30 / 32;

/** The pictures of Elfos before the door. */
enum Pose {
  Stand = 'right/1',
  LookBack = 'left/1',
  Slap = 'jump_right/0',
  Shock = 'cheer/0',
  Lie = 'lie/0',
}

/** Where he stands to slap the door. */
const AT_DOOR = { x: 396, y: 246 };
const POSE_MS = 420;
const SHOCK_MS = 900;
/** All of Elfos flickers in it while the current goes through him. */
const SPARK = 0xfff27a;
const HINT = { x: 8, y: 234 };
/** He lies so long before the picture goes dark. */
const DARK_MS = 1300;
const OPEN_MS = 1200;
/** It rumbles, and Elfos looks where it comes from; then the wave runs across the room. */
const RUMBLE_MS = 1300;
const FLOOD_MS = 2400;
const WAVE_SCALE = 3;
const WAVE = { from: -20, to: 1100 };
/** It grows and sinks again, so many times on its way, and is so much higher and lower than its picture; its foot stays where it is. */
const GROWS = { times: 1.5, by: 0.24, middle: 0.92 };
/** The water behind it rises and sinks less, and a little later. */
const SWELLS = { by: 12, later: 0.9 };
/** How high over the foot Elfos and the door are carried. */
const CARRIED = { elfos: 172, leaf: 202 };
/** Its foot is a little below the picture. */
const FOOT = GAME_HEIGHT + 6;
const FLOOD_DEPTH = 40;
/** The pocket of Elfos, from his feet; DR-47 gets as small as it. */
const POCKET = { x: 8, y: -34, scale: 0.08 };

export enum DoorPhase {
  Talking = 'talking',
  /** The code was right: what the door has to say, then it opens. */
  Unlocked = 'unlocked',
  Opening = 'opening',
  /** The last of the health is gone. */
  Dead = 'dead',
}

export interface DoorSnapshot {
  phase: DoorPhase;
  passage: string;
  choices: readonly string[];
  typed: string;
  hp: number;
  slaps: number;
  /** Whether DR-47 comes along. */
  joined: boolean;
}

/** The door DR-47: it can be talked to, slapped, or opened with a code. */
export class DoorScene extends Phaser.Scene {
  private phase = DoorPhase.Talking;
  private talk!: Talk;
  private lock!: DoorLock;
  private box!: TalkBox;
  private panel!: DoorPanel;
  private leaf!: Phaser.GameObjects.Image;
  private elfos!: Phaser.GameObjects.Sprite;
  private health!: HealthBar;
  private hint!: Phaser.GameObjects.Text;
  private remembered!: Note;
  private found!: Note;
  private icon!: CollectableIcon;
  private joined = false;
  private poseLeft = 0;

  constructor() {
    super(SceneKey.Door);
  }

  snapshot(): DoorSnapshot {
    return {
      phase: this.phase,
      passage: this.talk.passage,
      choices: this.choices().map((choice) => choice.words),
      typed: this.lock.typed,
      hp: this.lock.hp,
      slaps: this.lock.slaps,
      joined: this.joined,
    };
  }

  /** For the session. */
  keepState(): object | null {
    const { talk, lock } = this;
    return this.phase === DoorPhase.Talking ? { talk, lock } : null;
  }

  create(): void {
    reach(Checkpoint.Door);
    this.phase = DoorPhase.Talking;
    this.joined = false;
    this.poseLeft = 0;
    this.talk = new Talk(DoorPassage.Start);
    this.lock = new DoorLock(Phaser.Math.RND, countOf(DoorPassage.Slap), fullHp());
    const goesOn = restore(this, { talk: this.talk, lock: this.lock });
    this.cameras.main.fadeIn(500);
    playMusic(this, Asset.WonderlandMusic);

    this.add.image(0, 0, Asset.DoorOpen).setOrigin(0);
    this.leaf = this.add.image(LEAF.x + LEAF.width, LEAF.y, Asset.DoorLeaf).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    this.leaf.on(Phaser.Input.Events.POINTER_UP, () => this.slap());
    this.panel = new DoorPanel(this, MIDDLE.x, MIDDLE.y, (digit) => this.type(digit));
    this.elfos = this.add.sprite(ELFOS.x, ELFOS.y, Asset.Elfos, Pose.Stand).setOrigin(0.5, SOLES).setScale(ELFOS.scale);

    this.health = new HealthBar(this, fullHp());
    if (goesOn) this.health.show(this.lock.hp);
    this.icon = new CollectableIcon(this, Collectable.Dr47);
    this.hint = this.add.text(HINT.x, HINT.y, '', textStyle(FontSize.Small, Colour.Text)).setStroke(Colour.Night, 4);
    this.box = new TalkBox(this, () => playEffect(this, Asset.Key), (choice) => this.answer(choice));
    this.remembered = new Note(this, NotePlace.Corner, () => texts().door.remembered);
    this.found = new Note(this, NotePlace.Top, () => texts().collectableFound);
    this.showHint();
    this.say();
    if (!goesOn) say(this, Voice.DoorStart);

    onLanguageChange(this, () => {
      this.showHint();
      this.say();
    });
    onDigit(this, (digit) => this.type(digit));
    onKey(this, KeyName.Space, () => this.slap());
    onKey(this, KeyName.Escape, () => pause(this));
  }

  override update(_time: number, delta: number): void {
    this.box.update(delta);
    this.panel.update(delta, this.box.speaking);
    if (this.poseLeft <= 0) return;
    this.poseLeft -= delta;
    if (this.poseLeft > 0 || this.phase === DoorPhase.Opening) return;
    if (this.phase === DoorPhase.Dead) this.collapse();
    else this.elfos.setPosition(ELFOS.x, ELFOS.y).setFrame(Pose.Stand).clearTint();
  }

  private choices(): ReturnType<Talk['choices']> {
    return this.phase === DoorPhase.Talking ? this.talk.choices(doorDialogue()) : [];
  }

  private showHint(): void {
    this.hint.setText(this.phase === DoorPhase.Talking ? texts().door.hint : '');
  }

  private say(): void {
    const choices = this.choices().map((choice) => choice.words);
    this.box.say(this.talk.at(doorDialogue()).words, choices, this.phase === DoorPhase.Unlocked ? texts().door.next : '');
  }

  /** `asked` is what Elfos says before the answer. */
  private goTo(passage: string, asked?: Voice): void {
    this.talk.goTo(passage, doorDialogue());
    playEffect(this, Asset.Robot);
    this.say();
    say(this, asked, ...answersOf(DOOR_VOICES, passage));
  }

  private answer(choice: number | null): void {
    if (this.phase === DoorPhase.Unlocked) this.open();
    else if (this.phase === DoorPhase.Talking && choice !== null) {
      const { to } = this.choices()[choice];
      this.goTo(to, DOOR_VOICES.choices.get(to));
    }
  }

  private slap(): void {
    if (this.phase === DoorPhase.Unlocked) this.box.confirm();
    if (this.phase !== DoorPhase.Talking || this.poseLeft > 0) return;
    this.pose(Pose.Slap, POSE_MS);
    this.elfos.setPosition(AT_DOOR.x, AT_DOOR.y);
    playEffect(this, Asset.Slap);
    this.remembered.show();
    this.cameras.main.shake(100, 0.008);
    this.tweens.add({ targets: [this.leaf, this.panel.body], x: '+=4', duration: 50, yoyo: true });
    const entry = this.lock.slap(Phaser.Math.RND);
    if (entry === Entry.Right) this.unlock(`${DoorPassage.Slap} ${this.lock.slaps}`);
    else {
      this.panel.show(this.lock.typed, Mood.Annoyed);
      this.goTo(`${DoorPassage.Slap} ${this.lock.slaps}`);
    }
  }

  private type(digit: number): void {
    if (this.phase !== DoorPhase.Talking || this.poseLeft > 0) return;
    playEffect(this, Asset.Key);
    const entry = this.lock.type(digit);
    this.panel.show(this.lock.typed, entry === Entry.Wrong ? Mood.Furious : Mood.Calm);
    if (entry === Entry.Owner) {
      this.joined = true;
      this.unlock(DoorPassage.FactoryReset);
    } else if (entry === Entry.Right) this.unlock(`${DoorPassage.Slap} ${countOf(DoorPassage.Slap)}`);
    else if (entry === Entry.Wrong) this.shock();
  }

  private shock(): void {
    this.pose(Pose.Shock, SHOCK_MS);
    playEffect(this, Asset.Shock);
    this.cameras.main.shake(300, 0.012).flash(200, 255, 255, 160);
    let lit = false;
    const flicker = (): void => {
      lit = !lit;
      if (lit) this.elfos.setTint(SPARK).setTintMode(Phaser.TintModes.FILL);
      else this.elfos.clearTint();
    };
    flicker();
    this.tweens.add({ targets: this.elfos, x: ELFOS.x + 4, duration: 40, yoyo: true, repeat: 8, onRepeat: flicker });
    this.health.show(this.lock.hp);
    if (this.lock.hp === 0) {
      this.phase = DoorPhase.Dead;
      this.showHint();
    }
    this.goTo(`${DoorPassage.Shock} ${Math.min(this.lock.shocks, countOf(DoorPassage.Shock))}`);
  }

  private collapse(): void {
    this.elfos.setPosition(ELFOS.x, ELFOS.y).setFrame(Pose.Lie).clearTint();
    playBump(this);
    this.cameras.main.shake(160, 0.008);
    fadeTo(this, SceneKey.GameOver, { ms: DARK_MS });
  }

  private pose(frame: Pose, ms: number): void {
    this.poseLeft = ms;
    this.elfos.setFrame(frame);
  }

  private unlock(passage: string): void {
    this.phase = DoorPhase.Unlocked;
    this.panel.lock();
    this.panel.show(this.lock.typed, passage === DoorPassage.FactoryReset ? Mood.Pleased : Mood.Annoyed);
    playEffect(this, Asset.Good);
    this.showHint();
    this.goTo(passage);
  }

  private open(): void {
    this.phase = DoorPhase.Opening;
    this.elfos.setPosition(ELFOS.x, ELFOS.y).setFrame(Pose.Stand);
    passDoor(this.joined);
    this.box.end();
    hush(this);
    if (this.joined) this.dropPanel();
    else this.swing();
  }

  /** The panel comes off the door, and Elfos puts it into his pocket. */
  private dropPanel(): void {
    const { body } = this.panel;
    playEffect(this, Asset.Clank);
    this.tweens.add({ targets: body, y: ELFOS.y - 30, angle: 78, duration: 600, ease: 'Bounce.easeOut' });
    this.tweens.add({
      targets: body,
      x: ELFOS.x + POCKET.x,
      y: ELFOS.y + POCKET.y,
      angle: 360,
      scale: POCKET.scale,
      delay: 900,
      duration: 600,
      ease: 'Quad.easeIn',
      onComplete: () => {
        body.setVisible(false);
        // Whoever has him already does not find him again
        if (!this.icon.isFound) {
          this.found.show();
          this.icon.fill();
          this.health.show(this.lock.hp + 1, fullHp());
          playEffect(this, Asset.Won);
        }
        this.swing();
      },
    });
  }

  /** The leaf turns on its hinges, with the panel if it is still there. */
  private swing(): void {
    playEffect(this, Asset.Hatch);
    const targets = this.joined ? [this.leaf] : [this.leaf, this.panel.body];
    this.tweens.add({ targets, scaleX: 0.08, duration: OPEN_MS, ease: 'Sine.easeInOut', onComplete: () => this.rumble() });
    if (!this.joined) this.tweens.add({ targets: this.panel.body, x: LEAF.x + LEAF.width - 5, duration: OPEN_MS, ease: 'Sine.easeInOut' });
  }

  private rumble(): void {
    playEffect(this, Asset.Rumble);
    this.hint.setText('');
    this.cameras.main.shake(RUMBLE_MS, 0.006);
    this.elfos.setFrame(Pose.LookBack);
    this.time.delayedCall(RUMBLE_MS, () => this.flood());
  }

  /** The wave comes from the left and carries off Elfos, and the door with him. */
  private flood(): void {
    playEffect(this, Asset.Wave);
    const wave = this.add.image(0, GAME_HEIGHT, Asset.FloodWave).setOrigin(1, 1).setScale(WAVE_SCALE).setDepth(FLOOD_DEPTH);
    const top = GAME_HEIGHT - wave.displayHeight * 0.42;
    const water = this.add.tileSprite(0, top, GAME_WIDTH * 2, GAME_HEIGHT, waterTexture(this)).setOrigin(1, 0).setDepth(FLOOD_DEPTH);
    const swell = this.add.tileSprite(0, top, GAME_WIDTH * 2, SWELL.height, swellTexture(this)).setOrigin(1, 0).setDepth(FLOOD_DEPTH);
    wave.setDepth(FLOOD_DEPTH);
    this.children.bringToTop(wave);
    const swimmer = addDrowning(this, 0, 0, ELFOS.scale).setDepth(FLOOD_DEPTH + 1).setVisible(false);
    const flow = { x: WAVE.from };
    this.tweens.add({
      targets: flow,
      x: WAVE.to,
      duration: FLOOD_MS,
      onUpdate: () => {
        const crest = flow.x - wave.displayWidth * 0.4;
        // From low to high, past Elfos at its highest
        const beat = ((flow.x - WAVE.from) / (WAVE.to - WAVE.from)) * GROWS.times * Math.PI * 2 - Math.PI / 2;
        const height = GROWS.middle + Math.sin(beat) * GROWS.by;
        wave.setPosition(flow.x, FOOT).setScale(WAVE_SCALE, WAVE_SCALE * height);
        const surface = top - Math.sin(beat - SWELLS.later) * SWELLS.by;
        swell.setPosition(flow.x - wave.displayWidth * 0.6, surface - SWELL.high);
        water.setPosition(swell.x, surface - SWELL.high + SWELL.height);
        if (crest < ELFOS.x) return;
        this.elfos.setVisible(false);
        swimmer.setVisible(true).setPosition(crest, FOOT - CARRIED.elfos * height).setAngle(Math.cos(beat) * -8);
        if (crest < LEAF.x) return;
        this.leaf.setDepth(FLOOD_DEPTH).setOrigin(0.5).setScale(1).setPosition(crest + 90, FOOT - CARRIED.leaf * height).setAngle(flow.x / 4);
        if (!this.joined) this.panel.body.setVisible(false);
      },
    });
    this.time.delayedCall(FLOOD_MS * 0.6, () => fadeTo(this, SceneKey.River, { ms: 600, colour: [29, 95, 160] }));
  }
}
