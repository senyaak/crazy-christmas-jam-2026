import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { Checkpoint, jumpTo } from '../save';
import { playMusic } from '../sound/music';
import { onLanguageChange, texts } from '../text/language';
import { MenuItem } from '../text/texts';
import { StoryKey } from '../story/stories';
import { ItemList } from '../ui/ItemList';
import { KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { CONTINUE_AT } from './continueAt';
import { SceneKey } from './keys';
import { open } from './open';
import type { StoryStart } from './StoryScene';

const LEVELS = [
  [MenuItem.Booth, Checkpoint.Booth], [MenuItem.Cellar, Checkpoint.Cellar], [MenuItem.Pit, Checkpoint.Landing], [MenuItem.Door, Checkpoint.Door],
  [MenuItem.River, Checkpoint.River], [MenuItem.Beach, Checkpoint.Beach], [MenuItem.Tea, Checkpoint.Tea], [MenuItem.Skeleton, Checkpoint.Host],
  [MenuItem.Caterpillar, Checkpoint.Caterpillar], [MenuItem.Clouds, Checkpoint.Clouds], [MenuItem.Owl, Checkpoint.Oak], [MenuItem.Hollow, Checkpoint.Hollow], [MenuItem.Burrow, Checkpoint.Burrow], [MenuItem.Arena, Checkpoint.Arena],
  [MenuItem.Roses, Checkpoint.Roses], [MenuItem.Cards, Checkpoint.Cards],
] as const;
const ENDS = [[MenuItem.Epilogue, StoryKey.Epilogue], [MenuItem.Secret, StoryKey.Secret]] as const;

/** There are so many that they stand close together. */
const LINE = 17;

/** A cheat: from here one gets to every level at once. See SoundButtonsScene for the way in. */
export class LevelsScene extends Phaser.Scene {
  private list!: ItemList;

  constructor() {
    super(SceneKey.Levels);
  }

  get selected(): MenuItem {
    return this.list.selected;
  }

  create(): void {
    playMusic(this, Asset.MenuMusic);
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0b1026).setOrigin(0);
    const title = this.add.text(GAME_WIDTH / 2, 8, '', textStyle(FontSize.Normal, Colour.Selected)).setOrigin(0.5, 0);
    const show = (): void => {
      title.setText(texts().menu.levels);
    };
    show();
    onLanguageChange(this, show);
    const back = (): void => {
      open(this, SceneKey.Menu);
    };
    const levels = LEVELS.map(([item, checkpoint]) => ({
      item,
      press: () => {
        jumpTo(checkpoint);
        open(this, CONTINUE_AT[checkpoint]);
      },
    }));
    const ends = ENDS.map(([item, story]) => ({
      item,
      press: () => {
        const start: StoryStart = { story };
        open(this, SceneKey.Epilogue, start);
      },
    }));
    this.list = new ItemList(this, GAME_WIDTH / 2, 28, [...levels, ...ends, { item: MenuItem.Back, press: back }], undefined, LINE);
    onKey(this, KeyName.Escape, back);
  }
}
