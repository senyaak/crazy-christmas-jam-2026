# Over the clouds

A platformer from left to right, and higher and higher: from the caterpillar ([caterpillar.md](caterpillar.md)), over the clouds of her smoke, to a branch of a very tall oak.
No ground is seen, only fog. The higher Elfos gets, the less of the wood and the more of the sky is behind him. The clouds do not hurt him, but an owl does.

## R1. The clouds bear Elfos from above

He runs, and jumps with W or Space, or is led with the mouse. Through a cloud he can jump from below. Twice the way parts: a low one goes over big clouds, a high one over
small ones, and whoever falls from the high one may land on the low one. Both MUST lead to the oak.

- **S1.** `#xhty6` WHEN Elfos stands on a cloud that drifts, or on smoke that she has just blown out, THEN it takes him along.
- **S2.** `#he3d3` WHEN he stands on a thin cloud THEN it gets smaller and bursts; WHEN he leaves it before THEN it stays as small as it is; four seconds after it has burst a new whole one is there.
- **S3.** `#r8nda` WHEN he falls into the fog THEN a pelican fetches him from it and carries him to the beginning, or to the branch of the oak once he has been there.
- **S4.** `#kq6qn` WHEN the player holds the mouse button beside Elfos THEN he runs there; WHEN they click above him THEN he jumps.
- **S5.** `#qkg55` WHEN he takes only the low way THEN he gets to the oak.
- **S6.** `#nm9kw` WHEN he takes only the high way THEN he gets to the oak.

## R2. Pelicans carry him back

They fly from right to left, towards Elfos, in small waves: up with a beat of the wings, and then slowly down.

- **S1.** `#k56sn` WHEN Elfos gets into the beak of a pelican THEN the pelican flies on to the left with him, faster and faster and at the same height, and lets go of him above the beginning; he falls down to it, or onto a puff of smoke on the way.
- **S2.** `#kdjd8` WHEN the player presses Space quickly many times in the beak THEN Elfos gets free, and for a moment no pelican wants him.
- **S3.** `#j4xks` WHEN a pelican has Elfos THEN the pouch along the whole beak is blown up, and of Elfos only the eyes are seen in it.

## R3. The owl drives him into the hollow

With the branch of the oak the sixth stage begins. The player walks along it to the hollow in the trunk; the last steps are not his:

1. A few steps before the hollow the owl hoots. Elfos stands still and looks up, her shadow crosses the picture.
2. Her dark shape shoots through the picture, across Elfos, and her claws take cells ([R4](#r4-outside-the-owl-gets-him)). This time they MUST leave him one.
3. Elfos runs to the hollow by himself, faster than he walks, and jumps into it.

The keys MUST do nothing from the hoot on.

- **S1.** `#ee3nv` WHEN Elfos has come along the branch near the hollow THEN the owl hoots and strikes him, he runs and jumps into the hollow, the save says so, and what happens there is told ([hollow.md](hollow.md)).
- **S2.** `#xzbd9` WHEN the owl strikes him there and he has two cells or less THEN one is left.
- **S3.** `#t7mcy` WHEN the owl has hooted there THEN he does not run before she has struck, whatever the player presses.

## R4. Outside the owl gets him

Whoever dawdles on the branch pays for it: the owl MUST take two cells after seven seconds, and two again every four seconds, but never the last one. The edges of
the picture beat red before she strikes, faster and faster. She is too fast to be seen: her shadow comes first, with a hoot, then dark
ghosts of her cross the picture, and three cuts of her claws glow and fade.

- **S1.** `#t9m3e` WHEN Elfos stays on the branch for seven seconds THEN he loses two cells, and four seconds later two more; one cell is always left.
- **S2.** `#ee8rm` WHEN her blow comes near THEN the edges of the picture beat red.
