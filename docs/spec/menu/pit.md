# The pit

> **Incomplete.** Whether things float in the pit beside Elfos.

The picture behind the menu: the walls of a pit at the sides of the screen, Elfos falling between them, light below.

## R1. Elfos falls for as long as the menu is open

He MUST turn round and round, flail his arms and legs, look about now and then, and drift from wall to wall. The walls MUST run upwards past him, so that he is seen to
fall. He MUST NOT leave the screen or reach the light by himself.

- **S1.** `#dtp3y` WHEN the menu has been open for one second THEN Elfos has turned and the walls have moved up.
- **S2.** `#k6grv` WHEN the menu has been open for a minute THEN Elfos is still on screen, between the walls.
- **S3.** `#jz8pg` WHEN the menu is open THEN the arms and legs of Elfos move.
- **S4.** `#n2dpz` WHEN the menu has been open for ten seconds THEN the eyes of Elfos have looked in at least two directions, and have moved at most twenty times.

## R2. There is light at the bottom of the pit

The light MUST be at the bottom edge of the screen, brighter than the rest of the pit.

- **S1.** `#y65ms` WHEN the menu is open THEN the bottom of the pit is brighter than its top.

## R3. Elfos bumps into the walls

When he touches a wall, sparks MUST fly from the place, a little cloud MUST say "Ouch!", a springy thud MUST sound, and the wall MUST push him
off to the other side.

- **S1.** `#m2qpw` WHEN Elfos touches the left wall THEN he moves to the right, and from the right wall to the left.
- **S2.** `#nngk3` WHEN Elfos touches a wall THEN sparks fly and a cloud says "Ouch!".
- **S3.** `#d6dbr` WHEN one second has passed since Elfos touched a wall THEN the cloud is gone.
