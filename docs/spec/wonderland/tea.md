# The tea party

Seen from the side: Elfos runs from left to right over long tables where a tea party has gone on for years. All on them is far too big for him; a cup is half
as high as he is.

## R1. He runs and jumps

A and D or the left and right arrow keys MUST move him, W or up MUST make him jump. A held mouse button leads him to where it is, a click high above his head makes
him jump. Teapots and cakes stand in the way, and he can stand on them. Burning candles stand in the way too, on the tables and on the branches.

- **S1.** `#ss85f` WHEN the player holds D THEN Elfos runs to the right.
- **S2.** `#m6vs7` WHEN the player presses W THEN Elfos jumps, and comes down again.
- **S3.** `#q4npq` WHEN Elfos runs against a teapot THEN he stops at it, and with a jump he gets onto it.
- **S4.** `#yk6pd` WHEN Elfos runs against a cup or a plate THEN he stops at it; he can jump onto it and over it, or take it, and then the way is free. A plate is lower, and squirrels run over it.

## R2. He throws cups and plates

Space MUST take the dish he stands at, and then throw it level the way he looks; with W held it flies up. A click on Elfos or on the dish takes it, a click on an animal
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
- **S4.** `#vp6hb` WHEN a squirrel comes to a candle, a teapot, a cake or a cup THEN it turns round, and does not hop onto it.

## R4. The table itself is dangerous

In four places it is broken apart. Hot tea is spilled on it, rotten cheese has run over the cloth, and eaten chickens lie on it, with sharp bones. The bones MUST lie in stretches so long that no jump
goes over them: the way goes over the branches (R6).

- **S1.** `#tmx8w` WHEN Elfos steps into the tea THEN he loses one cell.
- **S2.** `#fcq6a` WHEN Elfos runs over the cheese THEN he is slower there.
- **S3.** `#d6jh4` WHEN Elfos falls down where the table is broken THEN he comes down on sharp splinters, loses one cell, is thrown up, and for one second nothing can hurt him; he can get out by himself.
- **S4.** `#c5jf8` WHEN Elfos has lost his last cell THEN the game is over.
- **S5.** `#fm8zb` WHEN Elfos steps onto the bones THEN he loses one cell.
- **S6.** `#eyy94` WHEN Elfos comes down on a candle THEN he burns himself and loses one cell; WHEN he jumps over it THEN nothing happens to him.

## R5. At the end sits a skeleton with a hat

He sits at the end of the last table, seen from the side, and looks towards Elfos. There MUST be a way to him.

- **S1.** `#vyb4a` WHEN Elfos has come to him THEN the fight with him begins ([host.md](host.md)), and the save says so.
- **S2.** `#nz4x2` WHEN Elfos comes to him THEN the squirrels, the chipmunks and the bees that are still there run away.
- **S3.** `#bk6xx` WHEN Elfos carries a dish as he comes to him THEN it falls out of his hands and breaks on the table.
- **S4.** `#f7fxb` WHEN the fight begins THEN the picture stays the same: everybody has run out of it before, and nothing that is in it vanishes.

## R6. Branches are a second and a third floor

Trees stand behind the tables. Elfos MUST be able to jump from the table onto the lower branches, and from these onto the upper ones. Squirrels and chipmunks are on
them too, and dishes. S or down, or a click below his feet, takes him down through a branch.

- **S1.** `#ck635` WHEN Elfos jumps under a branch THEN he comes through it from below, and stands on it.
- **S2.** `#dw83g` WHEN the player presses S on a branch THEN Elfos drops to what is below it.
- **S3.** `#w4a66` WHEN Elfos stands on a dry branch for a moment THEN it breaks off under him, and later it has grown again.
- **S4.** `#xsfm7` WHEN Elfos runs over a stretch of bones without a pause THEN he is hurt; over the branches he comes to the other side unhurt.

## R7. Under a cup he is safe

With a cup in his hands S or down, held, or the mouse button held below his feet, MUST put the cup over him. He crouches, only his eyes are seen in the middle of the cup, and he stays where he is. A plate that he carries over his head MUST keep off what comes from above.

- **S1.** `#mhp7w` WHEN the player holds S with a cup THEN Elfos sits under it, and bees, nuts and squirrels do not hurt him, and a bee or a squirrel goes back where it has come from; WHEN they let go THEN he has the cup in his hands again.
- **S2.** `#nk9d5` WHEN the player presses S with a plate in his hands THEN he does not hide.
- **S3.** `#xy8xc` WHEN a nut strikes the cup THEN it bounces off and falls down past the table.
- **S4.** `#rg4wt` WHEN a nut comes down on the plate over his head THEN it bounces off too, and Elfos is not hurt.

## R8. Acorns give health back

Acorns MUST hang over the uppermost branches, so high that Elfos has to jump for them.

- **S1.** `#aj7z7` WHEN Elfos has lost a cell and touches an acorn THEN he has one cell more, and the acorn is gone.
- **S2.** `#t4zv4` WHEN Elfos has all his health and touches an acorn THEN it is gone, and he has no more than all his health.

## R9. A hidden way leads through the crowns

Over the uppermost branches there are more floors, and the picture MUST go up with Elfos, until the table is not to be seen any more. The way goes round two stretches of bones. Bunches of
leaves hang before everything and hide parts of it until Elfos has jumped into them; the ladder up is behind such leaves too, and they hang on the other trees as well, so that nobody who goes by sees it. Behind leaves is a golden acorn, a collectable ([collectables.md](collectables.md)).

- **S1.** `#f8dsw` WHEN Elfos climbs up from the first of the upper branches THEN he comes through the crowns to the last stretch of bones, and has not touched the table.
- **S2.** `#kbt4w` WHEN Elfos touches the golden acorn THEN a note says that a collectable is found, the save keeps it, and it is there again the next time.
- **S3.** `#z8539` WHEN Elfos touches the golden acorn THEN he gets one cell of health back; the first time that cell is a new one.
