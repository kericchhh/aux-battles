# Results

## What exists

The battle in `FINISHED` or `CANCELLED`: "You won", "You lost" or a draw,
"All N rounds played", both totals, the Rounds list (who picked what and
each player's points), and "Play again".

## How a user reaches it

The last round ends, a player forfeits, or a timeout ends the battle. Later,
from a row in the home Finished list.

## How to drive it

- Success: after [drive-battle.js](../drive-battle.js) the host sees
  "You lost", 185 against 210.
- Reload: the same results come back.
- Forfeit and timeout: the heading and `end_reason` follow
  (`SELECT status, end_reason, winner_id FROM battles`).
- Phone: at 375px the totals and round cards fit with no horizontal scroll.

## What usually goes wrong

- Totals are sums of round points; a scoring bug shows up here first. Compare
  them with the rounds query in [rounds.md](rounds.md).
- A cancelled battle has no winner and must not count in stats.
