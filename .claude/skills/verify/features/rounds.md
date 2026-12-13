# Rounds and guesses

## What exists

The battle in `ONGOING`: a Round heading, "Guess N of 4", the stage list
(Drums 100, Bass 75, Melody 50, Full mix 20), an audio player for the current
stem, and Your guess (Song title, "Guess"). The Opponent panel waits, then
shows the round reveal once both finish.

## How a user reaches it

Both players lock their lineups.

## How to drive it

[drive-battle.js](../drive-battle.js) plays two rounds: the host guesses
wrong once and then right in round 1, and everyone else is right first time.
Then check the rows:

```sql
SELECT r.round_number AS round, u.username, sum(g.points_awarded) AS points
FROM guesses g JOIN rounds r ON r.id = g.round_id JOIN users u ON u.id = g.user_id
GROUP BY 1, 2 ORDER BY 1, 2
```

Expected: round 1 host 75, guest 100; round 2 host 110, guest 110 (100 plus
the 10-point streak bonus).

- Wrong guess: "Not it. Bass unlocked." and the player switches to bass.
- Correct: "Correct! +N points." then "Waiting for <opponent> to finish…".
- Matching: lowercase, accents, a leading "The" and small typos still count;
  the rules are in `docs/internals/02_api.md`.
- Timer: host with 15s and let a stage run out; it counts as a wrong guess.
- Forfeit: Battle menu, then Forfeit; the opponent wins.
- Reload mid-round: the same stage and guess number come back.

## What usually goes wrong

- Two submissions for the same guess number must record one guess. Run
  `TestGuessWaitingOnLockSeesCommittedGuess` in `internal/battle` against
  disposable PostgreSQL to force the second submission to wait.
- Score bugs hide in the streak bonus and the stage index; assert on rows,
  never on the rolling numbers in the DOM.
- The next round starts only when both players finish; a one-player check
  stalls on "Waiting".
- The fake Demucs copies the clip into every stem, so stems all sound alike.
  Check which stem URL plays, not how it sounds.
