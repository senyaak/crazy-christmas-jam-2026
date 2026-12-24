# Into the light

"New game" and "Continue" both drop Elfos into the light at the bottom of the pit.

## R1. Elfos falls into the light and the screen turns white

He MUST fall from where he is down into the light. The screen MUST then grow to full white, and the game MUST come
out of the white. The items MUST NOT react from the press on.

- **S1.** `#g2sxx` WHEN the player clicks "New game" THEN Elfos falls to the bottom, the screen turns white and the game opens.
- **S2.** `#m3c2h` WHEN Elfos is falling into the light and the player clicks "Credits" THEN the credits do not open.

## R2. A new game begins with the story, a continued one where the player was

- **S1.** `#r3zbx` WHEN the player clicks "New game" THEN the story ([../intro/intro.md](../intro/intro.md)) opens out of the white; WHEN they click "Continue" THEN the game goes on where it was left ([../save/session.md](../save/session.md)).
