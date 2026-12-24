# Through the oak

A platformer down the oak, inside and outside. The trunk is round: it turns while Elfos runs, and after a round he is where he was. Inside squirrels live, with beds, tables,
armchairs and portraits of squirrels and of a cat; it is dark.

## R1. The hand of Elfos shines and shoots

It glows red, and lights a circle around him. The laser MUST find its mark by itself, and be ready again after three seconds; until then the light is weaker.

- **S1.** `#vq78x` WHEN the player presses Space THEN Elfos stretches out his hand, and the laser burns the nearest squirrel that is close enough.
- **S2.** `#enz2d` WHEN he has shot THEN there is less light, and more and more again within three seconds; WHEN the player presses Space before that THEN nothing is shot.
- **S3.** `#rw6en` WHEN the player clicks a squirrel THEN it is as if they had pressed Space.
- **S4.** `#zew6q` WHEN Elfos has DR-47 with him THEN DR-47 says "Information: Killer mode activated..." at the beginning.

## R2. Squirrels hunt him

Their eyes are seen in the dark. One that has seen him gets ready, and leaps.

- **S1.** `#y23wz` WHEN a squirrel gets Elfos THEN he loses a cell; WHEN it is burnt THEN it is black, and then it is gone.

## R3. The way is a maze between inside and outside

Inside there are three floors without a hole. From one to the next the way MUST lead through hollows and over the ledges outside. Twice there are two ways, and all of them lead down.

- **S1.** `#f8j8z` WHEN Elfos stands at a hollow and the player presses S or Down, or clicks him, THEN he goes through the wall, to the other side of the same place.
- **S2.** `#ve5qb` WHEN he takes the way to the right or the one to the left THEN he gets to the roots.
- **S3.** `#kg6r2` WHEN he falls deep outside THEN he loses a cell and is back at the last hollow.
- **S4.** `#t93m8` WHEN he falls so deep that it hurts inside THEN he loses a cell.

## R4. Outside the owl gets him, but not in the leaves

- **S1.** `#tv4kz` WHEN Elfos is outside for six seconds THEN the owl takes two cells, as on the branch ([clouds.md](clouds.md)).
- **S2.** `#sne9b` WHEN he is behind the leaves THEN she does not see him, and the time begins anew when he comes out.

## R5. A picture has only eyes and a smile

It hangs behind glass above one of the two ways. The other pictures of the cat have black holes where eyes and mouth belong.

- **S1.** `#rs253` WHEN Elfos jumps before the glass and the player presses Space THEN he slaps it instead of shooting; the third slap breaks it.
- **S2.** `#tq76x` WHEN the glass is broken THEN the eyes fall to the ledge, and the smile sinks and is gone.
- **S3.** `#xw4rw` WHEN Elfos picks up the eyes THEN "Collectable found" stands at the top for a while, the save keeps them, and he has one cell more ([collectables.md](collectables.md)).

## R6. At the roots the owl waits

There are three big hollows. Her eyes glow in one of them, and then she thrusts her head in and bites whoever is near; squirrels come as well. She MUST be hit five times.

- **S1.** `#f2ya9` WHEN Elfos comes to the ground of the shaft THEN the fight begins, and the save says so: after a game over he begins here.
- **S2.** `#hqd72` WHEN her head is inside and he is near it THEN he loses a cell; WHEN he has gone away THEN he does not.
- **S3.** `#fvhx8` WHEN the player presses Space while her head is inside and close enough THEN the laser hits her, whatever else is near.
- **S4.** `#fnd8x` WHEN she is hit for the fifth time THEN she is black as well and falls, and the stage is won.
