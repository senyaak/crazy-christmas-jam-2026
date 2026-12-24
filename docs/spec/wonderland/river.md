# The flight from the wave

Everything is under water. Seen from above: Elfos rides up the screen on the door DR-47, and a wave comes after him.

## R1. Elfos gets onto the door

- **S1.** `#petj8` WHEN the stage begins THEN Elfos splashes about in the water, then the door comes by, and he rides on it.

## R2. He steers

He goes ahead by himself. A and D or the left and right arrow keys MUST steer him to the sides, W and S or up and down ahead and back within the picture; a held
mouse button steers him to where it is. Further ahead he is further from the wave, and has less time to see what comes.

- **S1.** `#j7xr4` WHEN the player holds D THEN Elfos goes to the right, but not out of the picture.
- **S2.** `#k2txc` WHEN the player holds the mouse button to the left of Elfos THEN he goes to the left.
- **S3.** `#s3wyx` WHEN the player holds W, and then S THEN Elfos goes up in the picture and away from the wave, and then down and back to it, but not out of the picture.

## R3. Reefs, rocks and dodos hurt

Crooked reefs of many boulders lie in the water, each of another shape; between them are single rocks, some with a crab or a gull. A dodo dances by his fire now and then, and there
MUST NOT be two of them in one picture. The water is laid out anew for every ride, and there MUST always be a way through unhurt, with the ramps on it. Beside it there MUST be two narrower paths, which pass these ramps by. The door is hit as soon as it touches what is
seen of them. For a moment after a hit nothing can hurt him.

- **S1.** `#prfw2` WHEN Elfos hits a reef, a rock or a dodo THEN he loses one cell of his health ([health.md](health.md)) and is slowed down.
- **S2.** `#xr2jz` WHEN Elfos has lost his last cell THEN he drowns, and the game is over.
- **S3.** `#zy9b6` WHEN hundreds of rides are laid out THEN no two are the same, and each can be ridden to the end unhurt.
- **S4.** `#hjm44` WHEN hundreds of rides are laid out THEN nothing stands on the narrow paths, and none of the ramps of the wide way is on them.
- **S5.** `#mfe5s` WHEN hundreds of rides are laid out THEN there are reefs and dodos in each, no reef is straight, and two dodos are never nearer to each other than a picture is high.

## R4. The wave is faster than Elfos without the ramps

The wave MUST come nearer all the time; only the ramps on the water take Elfos away from it.

- **S1.** `#m8yx9` WHEN Elfos comes onto a ramp THEN the door flies up, is faster for a while and gets away from the wave.
- **S2.** `#gcx8y` WHEN the wave has come up to Elfos THEN he drowns, and the game is over.
- **S3.** `#b5p8f` WHEN the door flies over a reef, a rock or a dodo THEN nothing happens to Elfos.

## R5. At the end of the river the beach comes

- **S1.** `#dmsd3` WHEN Elfos has kept to the way through down to the end THEN the river is behind him, and the save says so.

## R6. DR-47 is not on the door any more

Whether he comes along is settled at the door ([door.md](door.md)).

- **S1.** `#pjta7` WHEN DR-47 has come along THEN he speaks from the pocket of Elfos about the chances of survival.
- **S2.** `#y78e9` WHEN DR-47 was still on the door THEN the wave takes him, and he calls for the Mistress.

## R7. The shoe of Alice can be found

It floats once in the river, beside one of the ramps, but far from it at the other side: Elfos cannot have both. There MUST be a way to
it as well. The save MUST remember that it was found ([collectables.md](collectables.md)).

- **S1.** `#j23e6` WHEN Elfos comes over the shoe THEN it goes into his pocket, "Collectable found" stands at the top for a while, and the save remembers it.
- **S2.** `#y2s5y` WHEN Elfos has found the shoe before THEN it is in the river again.
- **S3.** `#qth5j` WHEN Elfos comes over the shoe THEN he gets one cell of health back; the first time that cell is a new one.

