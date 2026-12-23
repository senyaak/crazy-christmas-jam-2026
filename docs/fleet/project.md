---
base: master
specs: docs/spec
---

# This project

What the shared rules in `.claude/rules/` leave to the project. They cite it as
`project.md § <section>`. This file is the project's own: the installer writes
it once from `.claude/fleet/base-template.md` and never touches it again.

## Build rules

- Phaser 4 draws and takes input; a scene per file in `src/scenes/`. Game rules that can be plain functions stay
  outside the scenes.
- The one failure reporter is `reportFailure` in `src/failures.ts`: console, a bar on the page, and the `failed`
  milestone.
- Something a test has to wait for is a milestone in `src/milestones.ts`. Tests run the game on a virtual clock through
  `window.gameTest` (`src/testing/testHook.ts`), which exists only in Vite's `test` mode.
- Randomness goes through `Phaser.Math.RND`, never `Math.random`, so that tests can seed it.
- Every sound is music or an effect, and is played only from `src/sound/`, where its button is asked: a scene never calls
  `this.sound` itself ([the spec](../spec/sound/sound.md)).
- One screen leads to the next only through `src/scenes/open.ts`, never by `this.scene.start`: it takes the controls of the
  old one away at once ([the spec](../spec/screens/screens.md)). Keys are heard only through `src/ui/onKey.ts`, which obeys it.
- Asset URLs are relative: itch.io serves the game from a subfolder.

## Verify

- `npm run build`: types and the production build
- `npm test`: end-to-end tests in Chromium (Playwright starts the server itself)
- `node .claude/fleet/spec.mjs check`: the specs in [docs/spec](../spec/README.md) and the tests that cite them
- `node .claude/fleet/fleet.mjs verify` and `node .claude/fleet/links.mjs`

There is no CI: run all of them before a commit.
