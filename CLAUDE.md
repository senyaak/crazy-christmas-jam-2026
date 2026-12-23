# Crazy Christmas Jam 2026

The game for the Christmas Jam 2026: a browser game, theme "Crazy Christmas".

- The game is **Elfos in Wonderland**; what it does is in [docs/spec](docs/spec/README.md).
- **Submission closes 2026-12-25 05:59 Berlin time.** A small playable game beats an unfinished large one.
- The concept is the owner's: do not propose or invent one, ask what is missing.
- All text in the game is in English.
- Project rules and checks: [docs/fleet/project.md](docs/fleet/project.md). Shared rules: [.claude/fleet/base.md](.claude/fleet/base.md).

## Assets

- They are found or generated with the toolbox in `C:\Projects\jam-tools`; its `jam-assets` skill says how.
- Humble bundle files go in `public/bundle/`, which git ignores: they may be shipped in the game, never committed.
  The menu music `menu-circus.ogg` and `.mp3` is `music_fun_crazy_circus.wav` of the Pro Sound Collection, its first 51.23 s
  (silence follows). `bump-1` to `bump-3` are `punch_blocked_*` with `cartoon_boing_jump_*` mixed over it. `fall` is
  `retro_missle_bomb_drop_fall_01.wav` of the same. Without these files the game reports a failure to load.
- Generated files go in `public/gen/` together with the `AI_ASSETS.md` the generators write.
- The jam requires an AI disclosure in the game itself, not only in the README.
