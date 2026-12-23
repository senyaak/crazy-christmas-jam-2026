# The tea party

Seen from the side: Elfos runs from left to right over long tables where a tea party has gone on for years. All on them is far too big for him; a cup is half
as high as he is.

## R1. He runs and jumps

A and D or the left and right arrow keys MUST move him, W or up MUST make him jump. A held mouse button leads him to where it is, a click high above his head makes
him jump. Teapots and cakes stand in the way, and he can stand on them.

- **S1.** `#ss85f` WHEN the player holds D THEN Elfos runs to the right.
- **S2.** `#m6vs7` WHEN the player presses W THEN Elfos jumps, and comes down again.
- **S3.** `#q4npq` WHEN Elfos runs against a teapot THEN he stops at it, and with a jump he gets onto it.

## R2. He throws cups and plates

Space MUST take the dish he stands at, and then throw it the way he looks; with W held it flies up. A click on Elfos or on the dish takes it, a click on an animal
throws at it. A dish breaks on whatever it hits.

- **S1.** `#dxdy8` WHEN the player presses Space at a cup THEN Elfos holds it over his head; WHEN they press Space again THEN it flies off.
- **S2.** `#c9qme` WHEN a dish hits a squirrel, a chipmunk or a bee THEN the dish and the animal are gone.
- **S3.** `#gz73e` WHEN the player holds W and presses Space with a dish in his hands THEN it flies straight up.

## R3. Squirrels, chipmunks and bees hurt

Squirrels run about and hop, chipmunks throw nuts to where Elfos stands. From time to time a bee MUST fly in level from above, and then come down aslant, tail
first, to where Elfos stands at that moment. For a moment after he is hurt nothing can hurt him.

- **S1.** `#tc7yv` WHEN Elfos runs into a squirrel THEN he loses one cell of his health ([health.md](health.md)) and is thrown back.
- **S2.** `#y3tgv` WHEN Elfos stands still THEN a bee flies in level, and then comes down to where he stands.
- **S3.** `#xzg7m` WHEN Elfos stands before a chipmunk THEN it throws a nut that hits him.

## R4. The table itself is dangerous

Hot tea is spilled on it, and rotten cheese has run over the cloth.

- **S1.** `#tmx8w` WHEN Elfos steps into the tea THEN he loses one cell.
- **S2.** `#fcq6a` WHEN Elfos runs over the cheese THEN he is slower there.
- **S3.** `#d6jh4` WHEN Elfos falls down between two tables THEN he loses one cell and is back on the table before the gap.
- **S4.** `#c5jf8` WHEN Elfos has lost his last cell THEN the game is over.

## R5. At the end sits a skeleton with a hat

He sits at the end of the last table, seen from the side, and looks towards Elfos. There MUST be a way to him.

- **S1.** `#vyb4a` WHEN Elfos has come to him THEN the fight with him begins ([host.md](host.md)), and the save says so.
