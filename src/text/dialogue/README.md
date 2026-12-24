# Dialogues

Written in [Twine](https://twinery.org), a file per language. To change one: *Library → Import* the file, write, *Build → Publish to
File*, and save it over the old one.

- A card is what the other one says. A line `[[What Elfos says->Card]]` is a choice of Elfos and leads to that card.
- The door: after a card without choices the choices of the card before it are back.
- The caterpillar: a card without choices is the last one; when it is read, the climb begins. There can be several of them.
- At most four choices to a card, and about 200 letters of speech, or they do not fit into the picture.
- The cards of all languages have the same names; the names are not shown in the game.

Cards of the door that the game itself opens; the others can have any name:

| card | when |
|---|---|
| `Start` | Elfos has come to the door |
| `Slap 1`, `Slap 2`, ... | he slaps the door; the last one opens it: as many cards, as many slaps |
| `Shock 1`, `Shock 2`, ... | a wrong code; after the last one it stays the last |
| `Factory Reset` | the code 0000 or 1234: the panel falls off and comes along |

Those of the caterpillar are `Start`, and `attack`, the answer of DR-47: a choice that leads to it is only there when he came along.
Without him the choices of `attack` itself are there instead.
