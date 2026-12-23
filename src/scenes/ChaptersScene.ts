import * as Phaser from 'phaser';
import { startNewGame } from '../save';
import { StoryKey } from '../story/stories';
import { ItemList } from '../ui/ItemList';
import { KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';
import { leaveThroughPit } from './leaveThroughPit';
import type { StoryStart } from './StoryScene';

export enum ChapterLabel {
  One = '1. Payday',
  Back = 'Back',
}

/** The chapters that were finished, to be played again. */
export class ChaptersScene extends Phaser.Scene {
  private list!: ItemList<ChapterLabel>;

  constructor() {
    super(SceneKey.Chapters);
  }

  get selected(): ChapterLabel {
    return this.list.selected;
  }

  create(): void {
    this.add
      .text(GAME_WIDTH / 2, 60, 'Chapters', textStyle(FontSize.Normal, Colour.Selected))
      .setOrigin(0.5, 0)
      .setShadow(2, 2, '#000000', 0);
    const back = (): void => {
      this.scene.start(SceneKey.Menu);
    };
    const start: StoryStart = { story: StoryKey.Intro };
    this.list = new ItemList(this, GAME_WIDTH / 2, 116, [
      {
        label: ChapterLabel.One,
        press: () => {
          startNewGame();
          this.list.close();
          leaveThroughPit(this, SceneKey.Story, start);
        },
      },
      { label: ChapterLabel.Back, press: back },
    ]);
    onKey(this, KeyName.Escape, back);
  }
}
