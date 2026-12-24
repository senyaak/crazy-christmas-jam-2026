# The cellar

Elfos has to sort peas for his debts.

## R1. Good peas go to the left, bad ones to the right

Peas come one after another. A MUST put the pea into the bowl of the good ones, D into that of the bad ones. A pea that
was sorted right MUST count; a mistake MUST take one away again. The more are sorted, the shorter a pea MUST wait.

- **S1.** `#zjzm7` WHEN the cellar has opened THEN no pea has to be sorted until the player presses Space or clicks.
- **S2.** `#sby6y` WHEN the player puts a pea into the right bowl THEN one more is sorted.
- **S3.** `#ts2w5` WHEN the player puts a pea into the wrong bowl THEN one less is sorted.
- **S4.** `#q8kbg` WHEN the player does nothing with a pea for long THEN it counts as a mistake.
- **S5.** `#vd3c9` WHEN the player clicks the left or the right half of the screen THEN the pea goes into the bowl on that side.

## R2. One pea rolls away, and Elfos falls after it

When 24 peas are sorted, one MUST fall from the table and roll behind the barrel, and a light MUST come from there. The
player leads Elfos after it.

- **S1.** `#ykyd2` WHEN 24 peas are sorted THEN a pea rolls away and Santa says so.
- **S2.** `#e3jep` WHEN the pea is gone and the player holds D THEN Elfos walks to the barrel, falls down behind it, and the stage ends ([end.md](end.md)).
- **S3.** `#a5zjf` WHEN the pea is gone and the player does nothing THEN Elfos stays where he is.
- **S4.** `#tzt25` WHEN the player holds the mouse button to the right of Elfos THEN he walks to the right.

## R3. Escape pauses

- **S1.** `#nhz2r` WHEN the player presses Escape in the cellar THEN the pause opens, and from there the menu ([../screens/pause.md](../screens/pause.md)).
