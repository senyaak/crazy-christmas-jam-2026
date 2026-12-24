# The bottom of the pit

## R1. Elfos comes down hard

He MUST fall from above, lie flat, sit up, and stand up before the player can move him.

- **S1.** `#b4gwh` WHEN he has come down the pit THEN Elfos falls, lies on the ground, sits, and then can be moved.

## R2. The floor has depth

The arrow keys or W, A, S, D MUST move him to the sides and, slower, into the depth, within the floor. The further off he is, the smaller he is. A held mouse button MUST
lead him to the pointer.

- **S1.** `#cte88` WHEN the player holds D THEN Elfos walks to the right.
- **S2.** `#xnp95` WHEN the player holds W THEN Elfos walks into the depth, but not into the wall.
- **S3.** `#m5g2t` WHEN the player holds the mouse button to the right of Elfos THEN he walks to the right.

## R3. The cave turns into a building, and there is the door

The cave is cold and dark. To the right rock and frozen slabs turn little by little into the plain wall and floor of a building.

- **S1.** `#ydf8k` WHEN Elfos comes near the door in the wall THEN he stands before the door ([door.md](door.md)).
- **S2.** `#vmx52` WHEN the player presses Escape THEN the pause opens, and from there the menu ([../screens/pause.md](../screens/pause.md)).
