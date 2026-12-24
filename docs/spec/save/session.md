# Where he is in the stage

The save ([save.md](save.md)) knows the stage. This knows where in it Elfos is, how much health he has, what flies and lies about, and what he holds, so that
a page loaded anew by mistake breaks nothing. It is kept in the player's browser too.

## R1. The game keeps itself

It MUST be written every five seconds while the player plays, when a stage begins, when the game is paused, and when the page goes. What runs by
itself, such as Elfos climbing onto the door, is not kept from its middle: there the state from before it stays, or the scene begins again.

- **S1.** `#hc56x` WHEN the player has played for five seconds THEN the state of the stage is in the browser, without any key pressed.

## R2. A page loaded anew is where the game was

The game MUST NOT go on before the player says so: the pause ([../pause/pause.md](../screens/pause.md)) lies over it.

- **S1.** `#hbm77` WHEN the page is loaded anew in the middle of a stage THEN the pause is open over it; WHEN the player goes on THEN Elfos is where he was, with the same health.
- **S2.** `#vy663` WHEN the page is loaded anew in a story THEN it goes on with the same picture.
- **S3.** `#y55ng` WHEN the page is loaded anew in the menu THEN the menu opens.

## R3. "Continue" goes on there too

- **S1.** `#e34k8` WHEN the player leaves a stage for the menu and clicks "Continue" THEN Elfos is where he was.
- **S2.** `#rqf7w` WHEN the game is over, or the player begins a new game or a stage from the list, or switches a collectable on or off THEN nothing is kept from before it.
