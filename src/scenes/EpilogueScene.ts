import { StoryKey } from '../story/stories';
import { SceneKey } from './keys';
import { StoryScene } from './StoryScene';

/** It was all a dream, and Elfos goes to work. */
export class EpilogueScene extends StoryScene {
  constructor() {
    super(SceneKey.Epilogue);
  }

  override create(): void {
    super.create({ story: StoryKey.Epilogue });
  }
}
