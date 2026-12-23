import * as Phaser from 'phaser';
import { startActTwo, startNewGame } from '../save';
import { StoryKey } from '../story/stories';
import { onLanguageChange, texts } from '../text/language';
import { MenuItem } from '../text/texts';
import { ItemList } from '../ui/ItemList';
import { KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';
import { open, openThroughPit } from './open';
import type { StoryStart } from './StoryScene';

/** The acts the player has come to; the scene is there once the first is finished. */
export class ActsScene extends Phaser.Scene {
  private list!: ItemList;

  constructor() {
    super(SceneKey.Acts);
  }

  get selected(): MenuItem {
    return this.list.selected;
  }

  create(): void {
    const title = this.add
      .text(GAME_WIDTH / 2, 60, texts().menu.items[MenuItem.Acts], textStyle(FontSize.Normal, Colour.Selected))
      .setOrigin(0.5, 0)
      .setShadow(2, 2, '#000000', 0);
    onLanguageChange(this, () => title.setText(texts().menu.items[MenuItem.Acts]));
    const back = (): void => {
      open(this, SceneKey.Menu);
    };
    const start: StoryStart = { story: StoryKey.Intro };
    this.list = new ItemList(this, GAME_WIDTH / 2, 116, [
      {
        item: MenuItem.ActOne,
        press: () => {
          startNewGame();
          this.list.close();
          openThroughPit(this, SceneKey.Story, start);
        },
      },
      {
        item: MenuItem.ActTwo,
        press: () => {
          startActTwo();
          this.list.close();
          openThroughPit(this, SceneKey.Landing);
        },
      },
      { item: MenuItem.Back, press: back },
    ]);
    onKey(this, KeyName.Escape, back);
  }
}
