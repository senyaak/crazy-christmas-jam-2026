import * as Phaser from 'phaser';
import { Asset } from '../assets';
import type { Choice, Passage } from '../dialogue/Dialogue';
import { achieve, Achievement, Checkpoint, hasDr47, reach, setLostRespect } from '../save';
import { playEffect } from '../sound/effects';
import { answersOf, CATERPILLAR_VOICES, say, stillSays, Voice } from '../sound/voices';
import { playMusic } from '../sound/music';
import { caterpillarDialogue, CaterpillarPassage } from '../text/dialogue/caterpillar';
import { onLanguageChange, texts } from '../text/language';
import { Note, NotePlace } from '../ui/Note';
import { KeyName, onKey } from '../ui/onKey';
import { TalkBox } from '../ui/TalkBox';
import { NEON } from '../view';
import { drawFogOver, FOG, partFog } from './fog';
import { restore } from '../session';
import { SceneKey } from './keys';
import { isBeingLeft, open, pause } from './open';
import { SOLES } from './Walker';

const FLOOR = 252;
const SMOKER = { x: 158, scale: 2 };
/** Where the smoke comes from, as a part of her picture. */
export const MOUTH = { x: 0.54, y: 0.29 };
export enum Smoker {
  Looks,
  Blows,
}
const ELFOS = { x: 500, scale: 4 };
const PARTS_MS = 2600;
const LEAVES_MS = 2200;
/** She takes a pull so often, and blows so long. */
const BREATH = { every: 3400, blows: 900, puff: 130 };
/** Behind the talk, and before it. */
const DEPTH = { smoke: 5, fog: 30 };

export enum CaterpillarPhase {
  Coming = 'coming',
  Talking = 'talking',
  Leaving = 'leaving',
}

export interface CaterpillarSnapshot {
  phase: CaterpillarPhase;
  passage: string;
  choices: readonly string[];
}

/** In the middle of the fog sits a caterpillar with a hookah, and wants to know who Elfos is. */
export class CaterpillarScene extends Phaser.Scene {
  private phase = CaterpillarPhase.Coming;
  private passage: string = CaterpillarPassage.Start;
  private box!: TalkBox;
  private achieved!: Note;
  private smoker!: Phaser.GameObjects.Sprite;

  constructor() {
    super(SceneKey.Caterpillar);
  }

  snapshot(): CaterpillarSnapshot {
    return { phase: this.phase, passage: this.passage, choices: this.choices().map(({ words }) => words) };
  }

  /** For the session. */
  keepState(): object | null {
    return this.phase === CaterpillarPhase.Talking ? { passage: this.passage } : null;
  }

  create(): void {
    reach(Checkpoint.Caterpillar);
    this.phase = CaterpillarPhase.Coming;
    const kept: { passage: string } = { passage: CaterpillarPassage.Start };
    const goesOn = restore(this, kept);
    this.passage = kept.passage;
    this.cameras.main.fadeIn(500, ...FOG.fade);
    playMusic(this, Asset.CaterpillarMusic);
    this.add.image(0, 0, Asset.Fog).setOrigin(0);
    this.driftFog();
    this.add.ellipse(SMOKER.x, FLOOR - 2, 210, 20, 0x0b1026, 0.35);
    this.smoker = this.add.sprite(SMOKER.x, FLOOR, Asset.Caterpillar, Smoker.Looks).setOrigin(0.5, 1).setScale(SMOKER.scale);
    this.tweens.add({ targets: this.smoker, scaleY: SMOKER.scale * 1.02, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.add.ellipse(ELFOS.x, FLOOR - 4, 72, 12, 0x0b1026, 0.35);
    this.add.sprite(ELFOS.x, FLOOR - 4, Asset.Elfos, 'left/1').setOrigin(0.5, SOLES).setScale(ELFOS.scale);
    this.time.addEvent({ delay: BREATH.every, startAt: BREATH.every - 700, loop: true, callback: () => this.blow() });
    if (goesOn) this.talk();
    else {
      partFog(this, PARTS_MS, DEPTH.fog);
      this.time.delayedCall(PARTS_MS * 0.8, () => {
        this.talk();
        say(this, Voice.CatStart);
      });
    }
    onKey(this, KeyName.Escape, () => pause(this));
  }

  override update(_time: number, delta: number): void {
    if (this.phase !== CaterpillarPhase.Coming) this.box.update(delta);
  }

  private at(name = this.passage): Passage {
    const passage = caterpillarDialogue().get(name);
    if (passage === undefined) throw new Error(`the caterpillar has no ${name}`);
    return passage;
  }

  /** Without DR-47 nobody can be sent to attack: the talk goes on with what comes after it. */
  private choices(): readonly Choice[] {
    const { choices } = this.at();
    return hasDr47() ? choices : choices.filter(({ to }) => to !== CaterpillarPassage.Attack);
  }

  private talk(): void {
    this.phase = CaterpillarPhase.Talking;
    this.box = new TalkBox(this, () => playEffect(this, Asset.Key), (choice) => this.answer(choice));
    this.achieved = new Note(this, NotePlace.Top, () => texts().achieved(texts().menu.collection.achievements[Achievement.LockRespect].name));
    this.say();
    onLanguageChange(this, () => this.say());
    onKey(this, KeyName.Space, () => this.box.confirm());
  }

  private say(): void {
    const choices = this.choices().map(({ words }) => words);
    this.box.say(this.at().words, choices, choices.length === 0 ? texts().door.next : '', this.passage === CaterpillarPassage.Attack ? NEON : undefined);
  }

  /** A card without choices is the last one. */
  private answer(choice: number | null): void {
    if (this.phase !== CaterpillarPhase.Talking || isBeingLeft(this)) return;
    if (choice === null) {
      this.leave();
      return;
    }
    const { to } = this.choices()[choice];
    // He insists on his name to her, but only DR-47 has an answer to an attack
    const asked = this.passage === 'Elfos' ? Voice.ElfElfos : CATERPILLAR_VOICES.choices.get(to);
    this.passage = to;
    this.say();
    say(this, asked, ...answersOf(CATERPILLAR_VOICES, to));
    if (this.passage !== CaterpillarPassage.Attack) return;
    setLostRespect(true);
    if (!achieve(Achievement.LockRespect)) return;
    playEffect(this, Asset.Won);
    this.achieved.show();
  }

  /** She has blown the whole picture full; if she is still being spoken of, it takes her as long as that. */
  private leave(): void {
    this.phase = CaterpillarPhase.Leaving;
    this.box.end();
    this.blow();
    playEffect(this, Asset.Whoosh);
    drawFogOver(this, Math.max(LEAVES_MS, stillSays(this)), DEPTH.fog, () => open(this, SceneKey.Clouds));
  }

  private blow(): void {
    this.smoker.setFrame(Smoker.Blows);
    this.time.addEvent({ delay: BREATH.puff, repeat: Math.round(BREATH.blows / BREATH.puff), callback: () => this.puff() });
    this.time.delayedCall(BREATH.blows + 200, () => this.smoker.setFrame(Smoker.Looks));
  }

  private puff(): void {
    const { RND } = Phaser.Math;
    const x = this.smoker.x + (MOUTH.x - 0.5) * this.smoker.displayWidth;
    const y = FLOOR - (1 - MOUTH.y) * this.smoker.displayHeight;
    const smoke = this.add.image(x, y, Asset.Smoke).setScale(0.06).setAlpha(0.95).setDepth(DEPTH.smoke).setFlipX(RND.frac() < 0.5);
    this.tweens.add({ targets: smoke, x: x + RND.between(90, 260), scale: RND.realInRange(0.4, 0.8), duration: 2600, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: smoke, y: y - RND.between(10, 90), alpha: 0, duration: 2600, ease: 'Sine.easeIn', onComplete: () => smoke.destroy() });
  }

  /** It never quite stands still. */
  private driftFog(): void {
    for (let i = 0; i < 7; i++) {
      const puff = this.add.image(i * 110, 232 + (i % 3) * 14, Asset.Smoke).setScale(1.5, 0.7).setAlpha(0.28).setFlipX(i % 2 === 0);
      this.tweens.add({ targets: puff, x: puff.x + (i % 2 === 0 ? 70 : -70), duration: 5200 + i * 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }
}
