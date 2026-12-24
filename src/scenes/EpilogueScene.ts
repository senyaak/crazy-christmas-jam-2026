import { StoryKey } from '../story/stories';
import { SceneKey } from './keys';
import { achieve, Achievement, hasFoundAll } from '../save';
import type { EndStart } from './ToBeContinuedScene';
import { StoryScene, type StoryStart } from './StoryScene';

/** It was all a dream, and Elfos goes to work; or, for whoever has found everything, it was none. */
export class EpilogueScene extends StoryScene {
  private earns: readonly Achievement[] = [];

  constructor() {
    super(SceneKey.Epilogue);
  }

  override create({ story }: Partial<StoryStart>): void {
    // The list of levels says which of the two it wants, and earns nothing with it
    this.earns = story !== undefined ? [] : hasFoundAll() ? [Achievement.Finished, Achievement.SecretEnd] : [Achievement.Finished];
    super.create({ story: story !== undefined ? story : hasFoundAll() ? StoryKey.Secret : StoryKey.Epilogue });
  }

  protected override end(): EndStart {
    return { achieved: this.earns.filter(achieve) };
  }
}
