import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { Milestone, milestones } from '../milestones';
import { eraseAll, hasProgress, readSave, startNewGame } from '../save';
import { goOn, readSession } from '../session';
import { playMusic } from '../sound/music';
import { furthestStage, Stage } from '../stages';
import { StoryKey } from '../story/stories';
import { onLanguageChange, texts } from '../text/language';
import { MenuItem } from '../text/texts';
import { addGitHubMark } from '../ui/gitHubMark';
import { ItemList, type ListItem } from '../ui/ItemList';
import { KeyName, onKey } from '../ui/onKey';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { continueAt } from './continueAt';
import { SceneKey } from './keys';
import { fadeTo, open, openThroughPit } from './open';
import type { StoryStart } from './StoryScene';

const TECHNICAL_INFO_URL = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';

const REPOSITORY_URL = 'https://github.com/senyaak/crazy-christmas-jam-2026';

const FADES_MS = 500;
const LIST_TOP = 104;
const LINE = 20;
/** Under the question. */
const ANSWERS_TOP = 176;
/** Under the longest list. */
const NOTICE_Y = 250;

export class MenuScene extends Phaser.Scene {
  private list!: ItemList;
  private technicalInfo!: Phaser.GameObjects.Text;
  private gitHub!: Phaser.GameObjects.Image;
  private notice!: Phaser.GameObjects.Text;
  /** The browser has not closed the tab. */
  private refused = false;
  private question!: Phaser.GameObjects.Text;
  /** What it asks before something is lost. */
  private asks: 'startOver' | 'eraseAll' | null = null;

  constructor() {
    super(SceneKey.Menu);
  }

  get selected(): MenuItem {
    return this.list.selected;
  }

  create({ comesFromBlack = false }: { comesFromBlack?: boolean }): void {
    // Their scene lies over the menu and the pit: so all of it comes together
    if (comesFromBlack) this.scene.get(SceneKey.SoundButtons).cameras.main.fadeIn(FADES_MS);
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

    this.list = new ItemList(this, GAME_WIDTH / 2, LIST_TOP, this.items(), undefined, LINE);
    this.technicalInfo = this.add
      .text(8, GAME_HEIGHT - 16, '', textStyle(FontSize.Small, Colour.Text))
      .setStroke(Colour.Night, 4)
      .setInteractive({ useHandCursor: true });
    this.technicalInfo.on(Phaser.Input.Events.POINTER_OVER, () => this.technicalInfo.setColor(Colour.Selected));
    this.technicalInfo.on(Phaser.Input.Events.POINTER_OUT, () => this.technicalInfo.setColor(Colour.Text));
    this.technicalInfo.on(Phaser.Input.Events.POINTER_UP, () => window.open(TECHNICAL_INFO_URL, '_blank', 'noopener'));

    this.gitHub = addGitHubMark(this, GAME_WIDTH - 8, GAME_HEIGHT - 8, REPOSITORY_URL);

    this.notice = this.add
      .text(GAME_WIDTH / 2, NOTICE_Y, '', { ...textStyle(FontSize.Small, Colour.Selected), align: 'center', lineSpacing: 4 })
      .setOrigin(0.5, 0)
      .setStroke(Colour.Night, 4);
    this.question = this.add
      .text(GAME_WIDTH / 2, LIST_TOP, '', { ...textStyle(FontSize.Small, Colour.Text), align: 'center', lineSpacing: 8 })
      .setOrigin(0.5, 0)
      .setShadow(1, 1, '#000000', 0);
    this.refused = false;
    this.asks = null;
    this.showTexts();
    onLanguageChange(this, () => this.showTexts());
    milestones.emit(Milestone.Ready, undefined);
  }

  private items(): ListItem[] {
    const items: ListItem[] = [
      {
        item: MenuItem.NewGame,
        press: () => {
          if (hasProgress()) this.ask('startOver', { item: MenuItem.StartOver, press: () => this.startOver() });
          else this.startOver();
        },
      },
    ];
    const save = readSave();
    const session = readSession();
    const scene = continueAt(save);
    if (session !== null) items.push({ item: MenuItem.Continue, press: () => {
      goOn();
      this.fallInto(session.scene, session.data);
    } });
    else if (scene !== null) items.push({ item: MenuItem.Continue, press: () => this.fallInto(scene) });
    if (save !== null && furthestStage(save.furthest) > Stage.Races) items.push({ item: MenuItem.Stages, press: () => open(this, SceneKey.Stages) });
    items.push(
      { item: MenuItem.Collection, press: () => open(this, SceneKey.Collection, { game: null }) },
      { item: MenuItem.Credits, press: () => open(this, SceneKey.Credits) },
    );
    if (save !== null || session !== null) items.push({ item: MenuItem.EraseAll, press: () => this.ask('eraseAll', { item: MenuItem.EraseSurely, press: () => this.erase() }) });
    items.push({ item: MenuItem.Exit, press: () => this.exit() });
    return items;
  }

  /** The game begins like the first time. */
  private erase(): void {
    eraseAll();
    fadeTo(this, SceneKey.Disclosure, { ms: FADES_MS });
  }

  private startOver(): void {
    startNewGame();
    const start: StoryStart = { story: StoryKey.Intro };
    this.fallInto(SceneKey.Story, start);
  }

  /** What was found would be lost: "no" is selected first. */
  private ask(what: 'startOver' | 'eraseAll', yes: ListItem): void {
    this.list.close();
    this.asks = what;
    this.refused = false;
    const back = (): void => {
      open(this, SceneKey.Menu);
    };
    this.list = new ItemList(this, GAME_WIDTH / 2, ANSWERS_TOP, [{ item: MenuItem.KeepGame, press: back }, yes]);
    onKey(this, KeyName.Escape, back);
    this.showTexts();
  }

  private fallInto(scene: SceneKey, data?: object): void {
    this.list.close();
    this.question.setVisible(false);
    this.technicalInfo.disableInteractive();
    this.gitHub.disableInteractive();
    openThroughPit(this, scene, data);
  }

  private exit(): void {
    window.close();
    // A page that is still here was refused: browsers close only the tabs a script has opened
    this.refused = true;
    this.showTexts();
  }

  private showTexts(): void {
    const { technicalInfo, cannotExit, ...questions } = texts().menu;
    this.question.setText(this.asks === null ? '' : questions[this.asks]);
    this.technicalInfo.setText(technicalInfo);
    this.notice.setText(this.refused ? cannotExit : '');
  }
}
