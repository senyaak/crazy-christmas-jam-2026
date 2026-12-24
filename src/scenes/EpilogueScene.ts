import { StoryKey } from '../story/stories';
import { SceneKey } from './keys';
import { hasFoundAll } from '../save';
import { StoryScene, type StoryStart } from './StoryScene';

/** It was all a dream, and Elfos goes to work; or, for whoever has found everything, it was none. */
export class EpilogueScene extends StoryScene {
  constructor() {
    super(SceneKey.Epilogue);
  }

  /** The list of levels says which of the two it wants. */
  override create({ story = hasFoundAll() ? StoryKey.Secret : StoryKey.Epilogue }: Partial<StoryStart>): void {
    super.create({ story });
  }
}
