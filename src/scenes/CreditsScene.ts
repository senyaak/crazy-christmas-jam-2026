import * as Phaser from 'phaser';
import { ItemList } from '../ui/ItemList';
import { KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';

export enum CreditsLabel {
  Back = 'Back',
}

/** Also the AI disclosure that rule 7 of the jam asks for. */
const CREDITS = [
  'This game was made by an AI.',
  '',
  'Code, design notes and tests',
  'Claude Opus 5.6 by Anthropic, in Claude Code',
  '',
  'Pixel art, voice of Santa, music of the game',
  'FLUX.2 klein by Black Forest Labs, with',
  'pixel-art LoRAs by svntax and Limbicnation;',
  'Kokoro, Piper, Chatterbox by Resemble AI; ACE-Step',
  '',
  'Meatbag in between, who only typed the prompts',
  'Senyaak',
  '',
  'Made by people',
  'Menu music: "Fun Crazy Circus" by Gamemaster Audio',
  'Sounds: Pro Sound Collection by Gamemaster Audio',
  'and two packs from GameDev Market',
  'Font: Press Start 2P by CodeMan38. Engine: Phaser',
  '',
  'Christmas Jam 2026 by Cat Studios',
];

export class CreditsScene extends Phaser.Scene {
  private list!: ItemList<CreditsLabel>;

  constructor() {
    super(SceneKey.Credits);
  }

  get selected(): CreditsLabel {
    return this.list.selected;
  }

  create(): void {
    // The pit goes on behind: the panel only darkens it
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 440, GAME_HEIGHT - 24, 0x0b1026, 0.88).setStrokeStyle(2, 0x8d8fb8);
    this.add
      .text(GAME_WIDTH / 2, 28, 'Credits', textStyle(FontSize.Normal, Colour.Selected))
      .setOrigin(0.5, 0);
    this.add
      .text(GAME_WIDTH / 2, 60, CREDITS, { ...textStyle(FontSize.Small, Colour.Text), align: 'center', lineSpacing: 4 })
      .setOrigin(0.5, 0);

    const back = (): void => {
      this.scene.start(SceneKey.Menu);
    };
    this.list = new ItemList(this, GAME_WIDTH / 2, 316, [{ label: CreditsLabel.Back, press: back }]);
    onKey(this, KeyName.Escape, back);
  }
}
