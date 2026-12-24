# Over the clouds

A platformer from left to right, and higher and higher: from the caterpillar ([caterpillar.md](caterpillar.md)), over the clouds of her smoke, to a branch of a very tall oak.
No ground is seen, only fog. The higher Elfos gets, the less of the wood and the more of the sky is behind him. He does not lose health here.

## R1. The clouds bear Elfos from above

He runs, and jumps with W or Space, or is led with the mouse. Through a cloud he can jump from below. There MUST always be a way on.

- **S1.** `#xhty6` WHEN Elfos stands on a cloud that drifts, or on smoke that she has just blown out, THEN it takes him along.
- **S2.** `#he3d3` WHEN he stands on a thin cloud for long THEN it dissolves under him, and gathers again after a while.
- **S3.** `#r8nda` WHEN he falls into the fog THEN a pelican fetches him from it and carries him to the beginning.
- **S4.** `#kq6qn` WHEN the player holds the mouse button beside Elfos THEN he runs there; WHEN they click above him THEN he jumps.

## R2. Pelicans carry him back

They fly level from left to right.

- **S1.** `#k56sn` WHEN Elfos gets into the beak of a pelican THEN the pelican turns around and flies back to the beginning with him, faster and faster, and lets him go there.
- **S2.** `#kdjd8` WHEN the player presses Space quickly many times in the beak THEN Elfos gets free, and for a moment no pelican wants him.

## R3. The way ends on the oak

- **S1.** `#ee3nv` WHEN Elfos has gone along the branch to the trunk of the oak, which is as big as the room of the fight with the skeleton ([host.md](host.md)), THEN the picture shows all of it, the stage is won, and the save says so.
