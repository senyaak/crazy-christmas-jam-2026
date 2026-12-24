import { Checkpoint, reach } from '../save';
import { StoryKey } from '../story/stories';
import { SceneKey } from './keys';
import { StoryScene } from './StoryScene';

/** The roses, the paint, the prison and the mushroom: how Elfos gets so big. */
export class RosesScene extends StoryScene {
  constructor() {
    super(SceneKey.Roses);
  }

  override create(): void {
    reach(Checkpoint.Roses);
    super.create({ story: StoryKey.Roses });
  }
}
