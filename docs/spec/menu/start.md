# Into the light

> **Incomplete.** The game itself: a sign stands in its place.

"New game" and "Continue" both drop Elfos into the light at the bottom of the pit.

## R1. Elfos falls into the light and the screen turns white

He MUST fall from where he is down into the light. The screen MUST then grow to full white, and the game MUST come
out of the white. The items MUST NOT react from the press on.

- **S1.** `#g2sxx` WHEN the player clicks "New game" THEN Elfos falls to the bottom, the screen turns white and the game opens.
- **S2.** `#m3c2h` WHEN Elfos is falling into the light and the player clicks "Credits" THEN the credits do not open.

## R2. The game says "You are playing"

- **S1.** `#zc97p` WHEN the game opens THEN "You are playing" is on screen.
- **S2.** `#r563x` WHEN the player presses Escape in the game THEN the menu opens.
