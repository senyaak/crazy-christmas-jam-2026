import * as Phaser from 'phaser';
import { Checkpoint, jumpTo, readSave } from '../save';
import { furthestStage, Stage } from '../stages';
import { StoryKey } from '../story/stories';
import { onLanguageChange, texts } from '../text/language';
import { MenuItem } from '../text/texts';
import { ItemList } from '../ui/ItemList';
import { KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_WIDTH, textStyle } from '../view';
import { CONTINUE_AT } from './continueAt';
import { SceneKey } from './keys';
import { open, openThroughPit } from './open';
import type { StoryStart } from './StoryScene';

/** A stage begins with the way to its game. */
const STARTS: readonly { stage: Stage; item: MenuItem; from: Checkpoint; story: StoryStart | null }[] = [
  { stage: Stage.Races, item: MenuItem.StageRaces, from: Checkpoint.Booth, story: { story: StoryKey.Intro } },
  { stage: Stage.Cellar, item: MenuItem.StageCellar, from: Checkpoint.Cellar, story: null },
  { stage: Stage.River, item: MenuItem.StageRiver, from: Checkpoint.Landing, story: null },
  { stage: Stage.Tea, item: MenuItem.StageTea, from: Checkpoint.Beach, story: null },
  { stage: Stage.Clouds, item: MenuItem.StageClouds, from: Checkpoint.Caterpillar, story: null },
  { stage: Stage.Oak, item: MenuItem.StageOak, from: Checkpoint.Oak, story: null },
  { stage: Stage.Cards, item: MenuItem.StageCards, from: Checkpoint.Roses, story: null },
];

/** The stages the player has come to; the scene is there once there is more than one. */
/** All of it above Elfos, who falls behind the list. */
const TITLE_Y = 24;
const LIST = { top: 56, line: 22 };

export class StagesScene extends Phaser.Scene {
  private list!: ItemList;

  constructor() {
    super(SceneKey.Stages);
  }

  get selected(): MenuItem {
    return this.list.selected;
  }

  create(): void {
    const title = this.add
      .text(GAME_WIDTH / 2, TITLE_Y, texts().menu.items[MenuItem.Stages], textStyle(FontSize.Normal, Colour.Selected))
      .setOrigin(0.5, 0)
      .setShadow(2, 2, '#000000', 0);
    onLanguageChange(this, () => title.setText(texts().menu.items[MenuItem.Stages]));
    const back = (): void => {
      open(this, SceneKey.Menu);
    };
    const save = readSave();
    const furthest = save === null ? Stage.Races : furthestStage(save.furthest);
    const stages = STARTS.filter(({ stage }) => stage <= furthest).map(({ item, from, story }) => ({
      item,
      press: () => {
        jumpTo(from);
        this.list.close();
        if (story === null) openThroughPit(this, CONTINUE_AT[from]);
        else openThroughPit(this, SceneKey.Story, story);
      },
    }));
    this.list = new ItemList(this, GAME_WIDTH / 2, LIST.top, [...stages, { item: MenuItem.Back, press: back }], undefined, LIST.line);
    onKey(this, KeyName.Escape, back);
  }
}
