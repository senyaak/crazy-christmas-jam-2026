import * as Phaser from 'phaser';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { KeyName, onKey } from './onKey';

const BOX = { x: 8, y: 250, height: GAME_HEIGHT - 258 };
const PADDING = 10;
const CHOICES_Y = BOX.y + 48;
const CHOICE_LINE = 13;
const LETTERS_PER_SECOND = 45;
const DEPTH = 20;
const EDGE = 0x8d8fb8;

/** What is said, letter by letter, and under it what can be answered. */
export class TalkBox {
  private readonly back: Phaser.GameObjects.Rectangle;
  private readonly speech: Phaser.GameObjects.Text;
  private readonly next: Phaser.GameObjects.Text;
  private answers: Phaser.GameObjects.Text[] = [];
  private choices: readonly string[] = [];
  private words = '';
  private shown = 0;
  private index = 0;

  /** Calls back with the number of the choice, or with null when there was nothing to choose from. */
  constructor(private readonly scene: Phaser.Scene, private readonly letter: () => void, private readonly answered: (choice: number | null) => void) {
    this.back = scene.add
      .rectangle(BOX.x, BOX.y, GAME_WIDTH - BOX.x * 2, BOX.height, 0x0b1026, 0.92)
      .setOrigin(0)
      .setStrokeStyle(2, EDGE)
      .setDepth(DEPTH)
      .setInteractive()
      .on(Phaser.Input.Events.POINTER_UP, (_p: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
        event.stopPropagation();
        if (this.speaking || this.choices.length === 0) this.confirm();
      });
    this.speech = scene.add
      .text(BOX.x + PADDING, BOX.y + PADDING, '', { ...textStyle(FontSize.Small, Colour.Text), lineSpacing: 4, wordWrap: { width: GAME_WIDTH - (BOX.x + PADDING) * 2 } })
      .setDepth(DEPTH);
    this.next = scene.add.text(GAME_WIDTH - BOX.x - PADDING, GAME_HEIGHT - 20, '', textStyle(FontSize.Small, Colour.Selected)).setOrigin(1, 0).setDepth(DEPTH);
    onKey(scene, KeyName.Up, () => this.select(this.index - 1));
    onKey(scene, KeyName.Down, () => this.select(this.index + 1));
    onKey(scene, KeyName.Enter, () => this.confirm());
  }

  get speaking(): boolean {
    return this.shown < this.words.length;
  }

  /** The edge tells who speaks. */
  say(words: string, choices: readonly string[], next: string, edge = EDGE): void {
    this.back.setStrokeStyle(2, edge);
    this.words = words;
    this.shown = 0;
    this.choices = choices;
    this.next.setText(next).setVisible(false);
    for (const answer of this.answers) answer.destroy();
    this.answers = choices.map((choice, i) => {
      const answer = this.scene.add
        .text(BOX.x + PADDING, CHOICES_Y + i * CHOICE_LINE, choice, textStyle(FontSize.Small, Colour.Text))
        .setDepth(DEPTH)
        .setVisible(false)
        .setInteractive({ useHandCursor: true });
      answer.on(Phaser.Input.Events.POINTER_OVER, () => this.select(i));
      answer.on(Phaser.Input.Events.POINTER_UP, (_p: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
        event.stopPropagation();
        this.select(i);
        this.confirm();
      });
      return answer;
    });
    this.index = 0;
    this.show();
  }

  /** What was said stays, but nothing can be pressed any more. */
  end(): void {
    this.next.setText('');
  }

  update(delta: number): void {
    if (!this.speaking) return;
    const before = Math.floor(this.shown);
    this.shown = Math.min(this.words.length, this.shown + (LETTERS_PER_SECOND * delta) / 1000);
    if (Math.floor(this.shown / 5) !== Math.floor(before / 5)) this.letter();
    this.show();
  }

  /** The first press ends the speech, the next one answers. */
  confirm(): void {
    if (this.speaking) {
      this.shown = this.words.length;
      this.show();
    } else this.answered(this.choices.length === 0 ? null : this.index);
  }

  private show(): void {
    this.speech.setText(this.words.slice(0, Math.floor(this.shown)));
    for (const answer of this.answers) answer.setVisible(!this.speaking);
    this.next.setVisible(!this.speaking);
    this.select(this.index);
  }

  private select(index: number): void {
    if (this.choices.length === 0) return;
    this.index = Phaser.Math.Wrap(index, 0, this.choices.length);
    this.answers.forEach((answer, i) => {
      answer.setText(`${i === this.index ? '>' : ' '} ${this.choices[i]}`).setColor(i === this.index ? Colour.Selected : Colour.Text);
    });
  }
}
