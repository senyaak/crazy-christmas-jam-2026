import * as Phaser from 'phaser';
import { reportFailure, watchUncaught } from './failures';
import { BoothScene } from './scenes/BoothScene';
import { BootScene } from './scenes/BootScene';
import { CellarScene } from './scenes/CellarScene';
import { FallScene } from './scenes/FallScene';
import { StagesScene } from './scenes/StagesScene';
import { CollectionScene } from './scenes/CollectionScene';
import { CreditsScene } from './scenes/CreditsScene';
import { DisclosureScene } from './scenes/DisclosureScene';
import { DoorScene } from './scenes/DoorScene';
import { GameOverScene } from './scenes/GameOverScene';
import { LandingScene } from './scenes/LandingScene';
import { LevelsScene } from './scenes/LevelsScene';
import { MenuScene } from './scenes/MenuScene';
import { PauseScene } from './scenes/PauseScene';
import { PitScene } from './scenes/PitScene';
import { RaceScene } from './scenes/RaceScene';
import { RiverScene } from './scenes/RiverScene';
import { BeachScene } from './scenes/BeachScene';
import { TableScene } from './scenes/TableScene';
import { WoodScene } from './scenes/WoodScene';
import { CaterpillarScene } from './scenes/CaterpillarScene';
import { CloudsScene } from './scenes/CloudsScene';
import { BurrowScene } from './scenes/BurrowScene';
import { CardsScene } from './scenes/CardsScene';
import { EpilogueScene } from './scenes/EpilogueScene';
import { RosesScene } from './scenes/RosesScene';
import { HollowScene } from './scenes/HollowScene';
import { HostScene } from './scenes/HostScene';
import { TeaScene } from './scenes/TeaScene';
import { SoundButtonsScene } from './scenes/SoundButtonsScene';
import { StoryScene } from './scenes/StoryScene';
import { ToBeContinuedScene } from './scenes/ToBeContinuedScene';
import { keepSessions } from './session';
import { Colour, GAME_HEIGHT, GAME_WIDTH } from './view';

function startGame(seed?: Phaser.Types.Core.GameConfig['seed']): Phaser.Game {
  onlyLeftButton();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: Colour.Night,
    pixelArt: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
    },
    scene: [
      BootScene, DisclosureScene, PitScene, MenuScene, StagesScene, CreditsScene,
      StoryScene, BoothScene, RaceScene, CellarScene, FallScene,
      LandingScene, DoorScene, RiverScene, BeachScene, WoodScene, TableScene, TeaScene, HostScene, CaterpillarScene, CloudsScene, HollowScene, BurrowScene, RosesScene, CardsScene, EpilogueScene, GameOverScene, ToBeContinuedScene, PauseScene, CollectionScene, LevelsScene, SoundButtonsScene,
    ],
    ...(seed === undefined ? {} : { seed }),
  });
  keepSessions(game);
  return game;
}

/** The other buttons of the mouse do nothing in the game, and there is no menu of the browser over it. */
function onlyLeftButton(): void {
  window.addEventListener('contextmenu', (event) => event.preventDefault());
  for (const press of ['mousedown', 'mouseup']) {
    window.addEventListener(press, (event) => {
      if (!(event instanceof MouseEvent) || event.button === 0) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, { capture: true });
  }
}

async function main(): Promise<void> {
  // Vite drops this branch, and the hook with it, from a production build
  if (import.meta.env.MODE === 'test') {
    const { installTestHook } = await import('./testing/testHook');
    installTestHook(startGame);
    return;
  }
  startGame();
}

watchUncaught();
main().catch((error: unknown) => reportFailure('starting the game', error));
