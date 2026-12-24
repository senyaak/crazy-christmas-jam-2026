# Through the oak

A platformer down the oak, inside and outside. The trunk is round: it turns while Elfos runs, and after a round he is where he was. Outside its bark bends away from the player at both sides; inside he
looks into the hollow of it, and the wall bends towards him: everything at the sides is nearer and higher, but turned sideways and so narrower, and the floors bend up a little at both sides like a bowl. Inside squirrels live, with beds, tables,
armchairs and portraits of squirrels and of a cat; it is dark.

## R1. The hand of Elfos shines and shoots

It glows red, and lights a circle around him. The laser MUST find its mark by itself, and be ready again after three seconds; until then the light is weaker.

- **S1.** `#vq78x` WHEN the player presses Space THEN Elfos stretches out his hand, and the laser burns the nearest squirrel that is close enough.
- **S2.** `#enz2d` WHEN he has shot THEN there is less light, and more and more again within three seconds; WHEN the player presses Space before that THEN nothing is shot.
- **S3.** `#rw6en` WHEN the player clicks a squirrel THEN it is as if they had pressed Space.
- **S4.** `#zew6q` WHEN Elfos has DR-47 with him THEN DR-47 says "Information: Killer mode activated..." at the beginning.

## R2. Squirrels hunt him

Their eyes glow in the dark, right on their faces, and MUST go out where the light of his hand comes: whoever sees the squirrel sees its own eyes. One that has seen him gets ready, and leaps.

- **S1.** `#y23wz` WHEN a squirrel gets Elfos THEN he loses a cell; WHEN it is burnt THEN it is black, and then it is gone.

## R3. The way is a maze between inside and outside

Inside there are three floors without a hole. From one to the next the way MUST lead through hollows and over the ledges outside. Twice there are two ways, and all of them lead down. No ledge is a trap: from each he
MUST be able to jump back up to a hollow. The ledges inside move with the wall when the trunk turns.

- **S1.** `#f8j8z` WHEN Elfos stands at a hollow and the player presses S or Down, or clicks him, THEN he goes through the wall, to the other side of the same place.
- **S2.** `#ve5qb` WHEN he takes the way to the right or the one to the left THEN he gets to the roots.
- **S3.** `#kg6r2` WHEN he falls deep outside THEN he loses a cell and is back at the last hollow.
- **S4.** `#t93m8` WHEN he falls so deep that it hurts inside THEN he loses a cell.
- **S5.** `#qw32n` WHEN he has fallen past the picture with the eyes (R5) THEN he can jump back up to it from the floor below.

## R4. Outside the owl gets him, but not in the leaves

The edges of the picture beat red before she strikes, faster and faster; in the leaves they are a blue mist.

- **S1.** `#tv4kz` WHEN Elfos is outside for six seconds THEN the owl takes two cells, and the last one too; on the branch ([clouds.md](clouds.md)) she leaves him that.
- **S2.** `#sne9b` WHEN he is behind the leaves THEN she does not see him, and the time begins anew when he comes out.
- **S3.** `#xakt7` WHEN her blow comes near THEN the edges are red; WHEN he is behind the leaves THEN they are blue and not red.

## R5. A picture has only eyes and a smile

It hangs behind glass above one of the two ways. The other pictures of the cat have black holes where eyes and mouth belong.

- **S1.** `#rs253` WHEN Elfos jumps before the glass and the player presses Space THEN he slaps it instead of shooting; the third slap breaks it.
- **S2.** `#tq76x` WHEN the glass is broken THEN the eyes fall to the ledge, and the smile sinks and is gone.
- **S3.** `#xw4rw` WHEN Elfos picks up the eyes THEN "Collectable found" stands at the top for a while, the save keeps them, and he has one cell more ([collectables.md](collectables.md)).

## R6. At the roots the owl waits

There are three big hollows. She comes only to the one before which he stays for a while: her eyes glow in it, he has to run, and then she thrusts her head in and bites whoever is near.
Meanwhile squirrels throw nuts at him from ledges above; neither he nor the laser can get at them. She MUST be hit five times, and the less she has left, the faster it all goes.

- **S1.** `#f2ya9` WHEN Elfos comes to the ground of the shaft THEN the fight begins, the lowest ledges break off, and the save says so: after a game over he begins here.
- **S2.** `#hqd72` WHEN her head is inside and he is near it THEN he loses a cell; WHEN he has gone away THEN he does not.
- **S3.** `#fvhx8` WHEN the player presses Space while her head is inside and close enough THEN the laser hits her.
- **S4.** `#fnd8x` WHEN she is hit for the fifth time THEN she is black as well and falls, and the stage is won.
- **S5.** `#h5t4z` WHEN he keeps away from the hollows THEN she does not come; WHEN he stays before one THEN her eyes glow there.
- **S6.** `#y89dj` WHEN a nut hits him THEN he loses a cell; WHEN he has gone on since it was thrown THEN it misses him.
