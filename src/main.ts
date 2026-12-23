import * as Phaser from 'phaser';
import { reportFailure, watchUncaught } from './failures';
import { BoothScene } from './scenes/BoothScene';
import { BootScene } from './scenes/BootScene';
import { CellarScene } from './scenes/CellarScene';
import { ChapterEndScene } from './scenes/ChapterEndScene';
import { ChaptersScene } from './scenes/ChaptersScene';
import { CreditsScene } from './scenes/CreditsScene';
import { DoorScene } from './scenes/DoorScene';
import { GameOverScene } from './scenes/GameOverScene';
import { LandingScene } from './scenes/LandingScene';
import { MenuScene } from './scenes/MenuScene';
import { PitScene } from './scenes/PitScene';
import { RaceScene } from './scenes/RaceScene';
import { SoundButtonsScene } from './scenes/SoundButtonsScene';
import { StoryScene } from './scenes/StoryScene';
import { ToBeContinuedScene } from './scenes/ToBeContinuedScene';
import { Colour, GAME_HEIGHT, GAME_WIDTH } from './view';

function startGame(seed?: Phaser.Types.Core.GameConfig['seed']): Phaser.Game {
  return new Phaser.Game({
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
      BootScene, PitScene, MenuScene, ChaptersScene, CreditsScene,
      StoryScene, BoothScene, RaceScene, CellarScene, ChapterEndScene,
      LandingScene, DoorScene, GameOverScene, ToBeContinuedScene, SoundButtonsScene,
    ],
    ...(seed === undefined ? {} : { seed }),
  });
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
