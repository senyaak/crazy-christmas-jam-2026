import * as Phaser from 'phaser';
import { Asset } from '../assets';
import { Milestone, milestones } from '../milestones';
import { readSave, writeSave } from '../save';
import { fadeOutMusic, playMusic } from '../sound/music';
import { ItemList, type ListItem } from '../ui/ItemList';
import { Colour, FontSize, GAME_HEIGHT, GAME_WIDTH, textStyle } from '../view';
import { SceneKey } from './keys';
import { DROP_MS, PitScene } from './PitScene';

const TECHNICAL_INFO_URL = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';

export enum MenuLabel {
  NewGame = 'New game',
  Continue = 'Continue',
  Credits = 'Credits',
  Exit = 'Exit',
}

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

    this.list = new ItemList(this, GAME_WIDTH / 2, 116, this.items());
    this.technicalInfo = this.add
      .text(8, GAME_HEIGHT - 16, 'Technical Info', textStyle(FontSize.Small, Colour.Text))
      .setShadow(1, 1, '#000000', 0)
      .setInteractive({ useHandCursor: true });
    this.technicalInfo.on(Phaser.Input.Events.POINTER_OVER, () => this.technicalInfo.setColor(Colour.Selected));
    this.technicalInfo.on(Phaser.Input.Events.POINTER_OUT, () => this.technicalInfo.setColor(Colour.Text));
    this.technicalInfo.on(Phaser.Input.Events.POINTER_UP, () => window.open(TECHNICAL_INFO_URL, '_blank', 'noopener'));

    this.notice = this.add
      .text(GAME_WIDTH / 2, 222, '', { ...textStyle(FontSize.Small, Colour.Selected), align: 'center', lineSpacing: 4 })
      .setOrigin(0.5, 0)
      .setShadow(1, 1, '#000000', 0);
    milestones.emit(Milestone.Ready, undefined);
  }

  private items(): ListItem<MenuLabel>[] {
    const items: ListItem<MenuLabel>[] = [
      {
        label: MenuLabel.NewGame,
        press: () => {
          writeSave({ startedAt: Date.now() });
          this.fallInto(SceneKey.Intro);
        },
      },
    ];
    if (readSave() !== null) items.push({ label: MenuLabel.Continue, press: () => this.fallInto(SceneKey.Booth) });
    items.push(
      { label: MenuLabel.Credits, press: () => this.scene.start(SceneKey.Credits) },
      { label: MenuLabel.Exit, press: () => this.exit() },
    );
    return items;
  }

  private fallInto(scene: SceneKey): void {
    this.list.close();
    this.technicalInfo.disableInteractive();
    fadeOutMusic(this, DROP_MS);
    this.tweens.add({ targets: this.children.getAll(), alpha: 0, duration: DROP_MS / 2 });
    const pit = this.scene.get<PitScene>(SceneKey.Pit);
    pit.dropIntoLight(() => {
      this.scene.stop(SceneKey.Pit);
      this.scene.start(scene);
    });
  }

  private exit(): void {
    window.close();
    // A page that is still here was refused: browsers close only the tabs a script has opened
    this.notice.setText('Your browser will not let Elfos go.\nClose this tab yourself.');
  }
}
