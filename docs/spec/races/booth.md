# The betting booth

Elfos stands before the cashier of the reindeer races. The player sees her, and a bubble with what Elfos can say.

## R1. The cashier asks which number, and the player answers

There MUST be four reindeer, numbers 1 to 4, each with a colour of its own.

- **S1.** `#s9wjx` WHEN the booth is open and the player presses A or D, or the left or right arrow, THEN the number before or after is chosen, round from the last to the first.
- **S2.** `#dsx5q` WHEN the player presses Space THEN the race opens with the bet on the chosen number.
- **S3.** `#g8vs8` WHEN the player clicks a number THEN the race opens with the bet on it.

## R2. The place is crowded

Quiet music plays, and people talk all around.

- **S1.** `#f42md` WHEN the booth is open THEN the music of the lobby and the talk of a crowd are heard.

## R3. Escape pauses

- **S1.** `#gbg2h` WHEN the player presses Escape THEN the pause opens, and from there the menu ([../screens/pause.md](../screens/pause.md)).
