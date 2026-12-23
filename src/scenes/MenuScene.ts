import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { Milestone, milestones } from '../milestones';
import { Checkpoint, readSave, startNewGame } from '../save';
import { playMusic } from '../sound/music';
import { StoryKey } from '../story/stories';
import { ItemList, type ListItem } from '../ui/ItemList';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';
import { leaveThroughPit } from './leaveThroughPit';
import type { StoryStart } from './StoryScene';

const TECHNICAL_INFO_URL = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';

export enum MenuLabel {
  NewGame = 'New game',
  Continue = 'Continue',
  Chapters = 'Chapters',
  Credits = 'Credits',
  Exit = 'Exit',
}

const CONTINUE_AT: Record<Exclude<Checkpoint, Checkpoint.End>, SceneKey> = {
  [Checkpoint.Booth]: SceneKey.Booth,
  [Checkpoint.Cellar]: SceneKey.Cellar,
  [Checkpoint.Landing]: SceneKey.Landing,
  [Checkpoint.Door]: SceneKey.Door,
};

const LIST_TOP = 116;
/** Under the longest list. */
const NOTICE_Y = 246;

export class MenuScene extends Phaser.Scene {
  private list!: ItemList<MenuLabel>;
  private technicalInfo!: Phaser.GameObjects.Text;
  private notice!: Phaser.GameObjects.Text;

  constructor() {
    super(SceneKey.Menu);
  }

  get selected(): MenuLabel {
    return this.list.selected;
  }

  create(): void {
    if (!this.scene.isActive(SceneKey.Pit)) this.scene.launch(SceneKey.Pit);
    this.scene.sendToBack(SceneKey.Pit);
    playMusic(this, Asset.MenuMusic);

    this.add
      .text(GAME_WIDTH / 2, 40, 'ELFOS', textStyle(FontSize.Title, Colour.Selected))
      .setOrigin(0.5, 0)
      .setShadow(3, 3, '#7a1f3d', 0);
    this.add
      .text(GAME_WIDTH / 2, 78, 'in Wonderland', textStyle(FontSize.Normal, Colour.Text))
      .setOrigin(0.5, 0)
      .setShadow(2, 2, '#000000', 0);

    this.list = new ItemList(this, GAME_WIDTH / 2, LIST_TOP, this.items());
    this.technicalInfo = this.add
      .text(8, GAME_HEIGHT - 16, 'Technical Info', textStyle(FontSize.Small, Colour.Text))
      .setShadow(1, 1, '#000000', 0)
      .setInteractive({ useHandCursor: true });
    this.technicalInfo.on(Phaser.Input.Events.POINTER_OVER, () => this.technicalInfo.setColor(Colour.Selected));
    this.technicalInfo.on(Phaser.Input.Events.POINTER_OUT, () => this.technicalInfo.setColor(Colour.Text));
    this.technicalInfo.on(Phaser.Input.Events.POINTER_UP, () => window.open(TECHNICAL_INFO_URL, '_blank', 'noopener'));

    this.notice = this.add
      .text(GAME_WIDTH / 2, NOTICE_Y, '', { ...textStyle(FontSize.Small, Colour.Selected), align: 'center', lineSpacing: 4 })
      .setOrigin(0.5, 0)
      .setShadow(1, 1, '#000000', 0);
    milestones.emit(Milestone.Ready, undefined);
  }

  private items(): ListItem<MenuLabel>[] {
    const items: ListItem<MenuLabel>[] = [
      {
        label: MenuLabel.NewGame,
        press: () => {
          startNewGame();
          const start: StoryStart = { story: StoryKey.Intro };
          this.fallInto(SceneKey.Story, start);
        },
      },
    ];
    const save = readSave();
    if (save !== null && save.checkpoint !== Checkpoint.End) {
      const scene = CONTINUE_AT[save.checkpoint];
      items.push({ label: MenuLabel.Continue, press: () => this.fallInto(scene) });
    }
    if (save !== null && save.chaptersDone > 0) items.push({ label: MenuLabel.Chapters, press: () => this.scene.start(SceneKey.Chapters) });
    items.push(
      { label: MenuLabel.Credits, press: () => this.scene.start(SceneKey.Credits) },
      { label: MenuLabel.Exit, press: () => this.exit() },
    );
    return items;
  }

  private fallInto(scene: SceneKey, data?: object): void {
    this.list.close();
    this.technicalInfo.disableInteractive();
    leaveThroughPit(this, scene, data);
  }

  private exit(): void {
    window.close();
    // A page that is still here was refused: browsers close only the tabs a script has opened
    this.notice.setText('Your browser will not let Elfos go.\nClose this tab yourself.');
  }
}
