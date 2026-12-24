# The cards of the Queen

Elfos has grown so big that the Queen, who is no taller than a card, cries for her guard. He fights them with their own rules: a game with 36 cards, from the six to the ace,
who are soldiers with heads, arms, legs and spears.

The player sees with the eyes of Elfos, who sits on the lawn and looks down before him: there is only grass and no sky, at the bottom his belly, and at the sides his legs.
Between them stand his cards, and opposite the Queen with hers, whose faces he does not see. The cards blink. Between them lies the pile, and beside it stand the soldiers who are still to be drawn, in rank and file.

## R1. She goes first

- **S1.** `#j6pkp` WHEN the game begins THEN each has six cards, a nine lies on the pile, and nobody listens to Elfos before the Queen has gone.
- **S2.** `#c4d5p` WHEN the Queen goes for the first time THEN she lays a nine on the nine and says "I will destroy you!", and it is his turn.

## R2. A card goes on the same suit or the same rank, and a queen on every card

Whoever cannot lay a card, or does not want to, takes one from the ranks. If he can lay one then, he may; else it is the other's turn. When the ranks are empty, the cards of the
pile except the top one are shuffled and line up again.

- **S1.** `#v4jaw` WHEN Elfos lays a card of the same suit or the same rank THEN it lies on the pile, it says something, and it is the turn of the Queen.
- **S2.** `#a3a93` WHEN he tries to lay another card THEN it stays with him, and it is still his turn.
- **S3.** `#tm8wt` WHEN he takes a card and has one that goes THEN it is still his turn, and taking once more gives the turn away without a card.
- **S4.** `#m66mj` WHEN he takes a card and has none that goes THEN it is the turn of the Queen.
- **S5.** `#fxh6y` WHEN somebody takes the last card of the ranks THEN the pile lines up again at once, and its top card stays.
- **S6.** `#sy5em` WHEN neither the suit nor the rank of a queen fits THEN it goes all the same.
- **S7.** `#e96hc` WHEN only an eight of the Queen goes THEN she lays it, even if she gets the larger hand for it; she takes a card only when none of hers goes.

## R3. Five ranks do something

| rank | what it does |
|---|---|
| 6 | the other gets a card |
| 7 | the other gets two cards |
| 8 | both change hands |
| queen | goes on every card; whoever lays it names a suit: only this suit goes on it, or another queen |
| ace | the other misses a turn |

Whoever gets cards MUST NOT lose his turn by it. The other ranks do nothing.

- **S1.** `#rtqz7` WHEN Elfos lays a seven THEN the Queen gets two cards, and it is her turn.
- **S2.** `#yqk5c` WHEN he lays an eight THEN he has the cards she had, and she has his.
- **S3.** `#jp7vb` WHEN he lays an ace THEN it is his turn again.
- **S4.** `#n5ck4` WHEN he lays a queen and names diamonds THEN only diamonds and queens go on it.
- **S5.** `#zr39r` WHEN he lays a queen THEN the four suits stand there, and he chooses one like a card; with his last card he is not asked.
- **S6.** `#v49mv` WHEN the Queen lays a queen THEN she says which suit she wants, and it stands at the pile.

## R4. How he chooses

A and D, or the arrows, go from card to card and on to the ranks; the chosen card stands a little higher. Space lays it, or takes a card. The mouse chooses what it is over, and a
click is Space.

- **S1.** `#ke8yz` WHEN he goes to a card that fits and presses Space THEN it is laid.
- **S2.** `#dmxh9` WHEN he goes past his last card and presses Space THEN he gets a card from the ranks.
- **S3.** `#crbz6` WHEN he clicks a card THEN it is as if he had chosen it and pressed Space.

## R5. The Queen does not like to wait

- **S1.** `#y9khw` WHEN it is his turn and he does nothing for a while THEN she mocks him, and again after a while.

## R6. Whoever has no card any more has won

It is so with every last card, whatever its rank does. All the cards throw themselves on the loser and beat him.

- **S1.** `#fcc4w` WHEN Elfos lays his last card THEN the cards beat the Queen, he gets her crown ([collectables.md](collectables.md)), and one of the two ends follows ([roses.md](roses.md)).
- **S2.** `#cjps7` WHEN the Queen lays her last card THEN the cards beat him, the game is over, and he plays against her again from the beginning.
- **S3.** `#t35d2` WHEN the game with her begins a second time THEN all cards are whole soldiers again.

## R7. Alt shows what the cards do

As long as Alt is held, a table MUST stand over the game: the six is +1, the seven +2, the eight two arrows, the queen the four suits, the ace a missed turn, each with the letter
that stands on the cards in the language of the game. The words "Alt: rules" at the edge do the same for the mouse. Nobody goes and nobody mocks him while he reads.

- **S1.** `#wn7z6` WHEN the player holds Alt THEN the table is there, and it is gone when he lets go.
- **S2.** `#c6a23` WHEN the table is there in the turn of the Queen THEN she waits.
- **S3.** `#fr9hq` WHEN the mouse is over the words THEN the table is there.
