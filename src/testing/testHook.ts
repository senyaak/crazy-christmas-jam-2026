import type * as Phaser from 'phaser';
import { Milestone, milestones } from '../milestones';

export interface GameSnapshot {
  scenes: string[];
  /** Steps run by hand since the start. */
  frame: number;
}

export interface TestHook {
  /** The game is up and its clock is stopped; rejects with the reported failure if it did not start. */
  ready: Promise<void>;
  /** Runs game time forward by hand, in 1/60 s steps, and returns the state after. */
  advance(ms: number): GameSnapshot;
  state(): GameSnapshot;
  failed(): Promise<string>;
}

declare global {
  interface Window {
    gameTest: TestHook;
  }
}

const STEP_MS = 1000 / 60;

/** Puts the game on a virtual clock and a fixed seed. The clock is patched before the game starts. */
export function installTestHook(startGame: (seed: Phaser.Types.Core.GameConfig['seed']) => Phaser.Game): void {
  let elapsed = 0;
  let frames = 0;
  const dateStart = Date.now();
  const performanceStart = performance.now();
  // TweenManager reads Date.now() itself: without this tweens would stay on real time
  Date.now = () => dateStart + elapsed;
  performance.now = () => performanceStart + elapsed;

  const game = startGame(['test-seed']);
  const state = (): GameSnapshot => ({
    scenes: game.scene.getScenes(true).map((scene) => scene.scene.key),
    frame: frames,
  });

  const failure = milestones.when(Milestone.Failed);
  window.gameTest = {
    ready: Promise.race([
      milestones.when(Milestone.Ready),
      failure.then((text) => Promise.reject(new Error(text))),
    ]).then(() => game.loop.sleep()),
    advance(ms) {
      for (let t = 0; t < ms; t += STEP_MS) {
        elapsed += STEP_MS;
        frames += 1;
        game.step(performance.now(), STEP_MS);
      }
      return state();
    },
    state,
    failed: () => failure,
  };
}
