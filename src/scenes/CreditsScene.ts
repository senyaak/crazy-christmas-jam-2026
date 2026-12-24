import { texts } from '../text/language';
import { MenuItem } from '../text/texts';
import { SceneKey } from './keys';
import { RollScene } from './RollScene';

/** Also the AI disclosure that rule 7 of the jam asks for: it is there from the beginning. */
export class CreditsScene extends RollScene {
  constructor() {
    super(SceneKey.Credits, () => texts().menu.items[MenuItem.Credits], { ms: 500, red: 0, green: 0, blue: 0 });
  }
}
