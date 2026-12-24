# Crazy Christmas Jam 2026

The game for the Christmas Jam 2026: a browser game, theme "Crazy Christmas".

- The game is **Elfos in Wonderland**; what it does is in [docs/spec](docs/spec/README.md).
- **Submission closes 2026-12-25 05:59 Berlin time.** A small playable game beats an unfinished large one.
- The concept is the owner's: do not propose or invent one, ask what is missing.
- The game speaks English, Russian and German: every text is in `src/text/`, none in a scene.
- Project rules and checks: [docs/fleet/project.md](docs/fleet/project.md). Shared rules: [.claude/fleet/base.md](.claude/fleet/base.md).

## Assets

- They are found or generated with the toolbox in `C:\Projects\jam-tools`; its `jam-assets` skill says how.
- Every asset is in the private repository `crazy-christmas-jam-2026-assets`, the submodule `assets/`; the build takes them from
  there. None is ever committed to this repository. `npm run assets` fetches the version that belongs to the code.
- A new or changed asset: commit and push it in `assets/` first (on `master`), then commit `assets` here with the code.
- Humble bundle files go in `assets/public/bundle/`; the README there says where each is from. Generated files go in
  `assets/public/gen/` together with the `AI_ASSETS.md` the generators write.
- The jam requires an AI disclosure in the game itself, not only in the README.
