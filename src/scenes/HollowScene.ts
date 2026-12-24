import { Checkpoint, reach } from '../save';
import { StoryKey } from '../story/stories';
import { SceneKey } from './keys';
import { StoryScene } from './StoryScene';

/** What happens to Elfos in the hollow of the oak, before he goes down. */
export class HollowScene extends StoryScene {
  constructor() {
    super(SceneKey.Hollow);
  }

  override create(): void {
    reach(Checkpoint.Hollow);
    super.create({ story: StoryKey.Hollow });
  }
}
