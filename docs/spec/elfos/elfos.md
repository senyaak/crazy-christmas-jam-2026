# Elfos

> **Incomplete.** What happens to him at the North Pole after the menu.

The game is **Elfos in Wonderland**: madness at the North Pole. It starts with one elf who does not like milk and
cookies. He likes fermented plum juice. His name is Elfos.

## R1. Elfos is a slightly scruffy elf

He MUST read as a Christmas elf at first sight, and as one who has let himself go a little: untidy, not disgusting.
How he looks is judged by eye, so this requirement has no scenario.

## R2. The game is pixel art

Every picture MUST be drawn on one grid of 640 by 360 pixels, enlarged without smoothing.

- **S1.** `#aq76e` WHEN the game runs in a window of 1280 by 720 THEN its canvas is 640 by 360 pixels and is shown without smoothing.

## R3. Elfos walks in four directions

He MUST have a walk to the left, right, up and down.

- **S1.** `#fhy96` WHEN the game has loaded THEN the walks left, right, up and down exist, each with at least two different frames.
