import * as Phaser from 'phaser';
import { reportFailure, watchUncaught } from './failures';
import { BootScene } from './scenes/BootScene';

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

function startGame(seed?: Phaser.Types.Core.GameConfig['seed']): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#0b1026',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
    },
    scene: [BootScene],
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
