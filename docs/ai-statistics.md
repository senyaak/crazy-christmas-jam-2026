# Statistics: what it took to make this game with AI

As of 2026-12-25 00:01, Berlin time. Taken from the logs of Claude Code, and from git.
The dollars are what the same work would cost at the list prices of the Claude API. **They are not what was paid**:
the work ran on a subscription.

## The big numbers

| what | value |
|---|---|
| Cost at API prices | $257.21 |
| Tokens | 559.1 million |
| Answers of the AI | 1,889 |
| Actions of the AI (commands, files read, and so on) | 3,289 |
| Hours at work (pauses over 10 minutes left out) | 23.5 |
| Longest pause | 6.6 hours |
| Commits | 122 |
| Lines added / removed | 32,954 / 5,455 |
| Average cost of a commit | $2.11 |
| Average cost of an hour at work | $10.95 |
| Helper agents started | 10 |

Lines count every text file in git, not only code.

## The game itself

| what | value |
|---|---|
| Code of the game | 16,783 lines of TypeScript in 117 files |
| Code of the tests | 4,779 lines in 34 files, 286 tests |
| Generated pictures (`gen/`) | 123 |
| Generated voice files (`gen/voice/`) | 378 |

## Where the money went

| what | tokens | cost | share |
|---|---|---|---|
| Reading again what it already knew | 544.0 million | $108.78 | 42% |
| Reading new things | 12.1 million | $89.60 | 35% |
| Writing | 3.0 million | $58.83 | 23% |

Model: Claude Opus 5.6 (a few web pages were read by Claude Haiku 5.5).

## What the AI did most

| action | times |
|---|---|
| Shell calls | 1,947 |
| Files read | 717 |
| Updates of its own to-do list | 256 |
| Files sent to the author to look at or listen to | 42 |

The commands it wrote most (one shell call can hold several):

| command | times |
|---|---|
| `grep` | 1,708 |
| `cat` | 1,671 |
| `head` | 1,012 |
| `sed` | 975 |
| `ls` | 680 |
| `tail` | 676 |
| `cut` | 409 |
| `ffmpeg` | 261 |
| `git status` | 200 |
| `sleep` | 200 |

## Records

- Dearest hour: Dec 24, 19:00, $16.94.
- Most commits in an hour: Dec 24, 22:00, 16 commits.

## Hour by hour

Hours without work are left out.

| hour | cost | cost so far | commits | lines added | lines removed |
|---|---|---|---|---|---|
| Dec 23, 09:00 | $1.61 | $1.61 | 1 | 4,189 | 0 |
| Dec 23, 10:00 | $0.12 | $1.73 | 0 | 0 | 0 |
| Dec 23, 11:00 | $5.97 | $7.71 | 5 | 1,791 | 148 |
| Dec 23, 12:00 | $4.13 | $11.83 | 0 | 0 | 0 |
| Dec 23, 13:00 | $3.18 | $15.01 | 1 | 1,865 | 102 |
| Dec 23, 14:00 | $3.55 | $18.56 | 3 | 260 | 70 |
| Dec 23, 15:00 | $4.55 | $23.11 | 3 | 1 | 1 |
| Dec 23, 16:00 | $5.95 | $29.06 | 2 | 1,228 | 168 |
| Dec 23, 17:00 | $5.75 | $34.81 | 3 | 1,776 | 210 |
| Dec 23, 18:00 | $2.70 | $37.52 | 4 | 165 | 105 |
| Dec 23, 19:00 | $8.60 | $46.12 | 2 | 1,660 | 248 |
| Dec 23, 20:00 | $7.99 | $54.11 | 3 | 860 | 379 |
| Dec 23, 21:00 | $6.70 | $60.81 | 4 | 3,289 | 557 |
| Dec 23, 22:00 | $9.36 | $70.16 | 5 | 1,747 | 437 |
| Dec 23, 23:00 | $9.19 | $79.35 | 8 | 628 | 154 |
| Dec 24, 00:00 | $7.90 | $87.25 | 5 | 978 | 252 |
| Dec 24, 01:00 | $9.63 | $96.89 | 5 | 1,773 | 126 |
| Dec 24, 02:00 | $10.86 | $107.75 | 6 | 1,112 | 625 |
| Dec 24, 03:00 | $11.48 | $119.23 | 3 | 2,495 | 148 |
| Dec 24, 04:00 | $7.82 | $127.05 | 0 | 0 | 0 |
| Dec 24, 05:00 | $2.49 | $129.54 | 0 | 0 | 0 |
| Dec 24, 06:00 | $2.89 | $132.43 | 0 | 0 | 0 |
| Dec 24, 07:00 | $0.88 | $133.31 | 1 | 995 | 71 |
| Dec 24, 13:00 | $2.80 | $136.10 | 0 | 0 | 0 |
| Dec 24, 14:00 | $12.64 | $148.75 | 0 | 0 | 0 |
| Dec 24, 15:00 | $5.77 | $154.52 | 1 | 1,363 | 462 |
| Dec 24, 16:00 | $9.78 | $164.30 | 3 | 530 | 193 |
| Dec 24, 17:00 | $12.06 | $176.36 | 6 | 670 | 118 |
| Dec 24, 18:00 | $15.31 | $191.67 | 1 | 619 | 197 |
| Dec 24, 19:00 | $16.94 | $208.61 | 9 | 1,385 | 299 |
| Dec 24, 20:00 | $12.76 | $221.37 | 7 | 205 | 53 |
| Dec 24, 21:00 | $9.88 | $231.24 | 3 | 144 | 28 |
| Dec 24, 22:00 | $15.59 | $246.83 | 16 | 711 | 241 |
| Dec 24, 23:00 | $10.12 | $256.95 | 12 | 515 | 63 |
| Dec 25, 00:00 | $0.26 | $257.21 | 0 | 0 | 0 |

## Not counted

- Making pictures, music and voices on the author's own graphics card: that has no price in tokens.
- The tools made before and beside the game (jam-tools, claude-telemetry) and the chats about them.
- The author's own hours.

