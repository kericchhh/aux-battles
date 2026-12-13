# Lineups

## What exists

The battle in `SELECTING`: the Catalog (Search songs, "Preview <title>",
"Add <title>") and Your lineup (numbered slots, "Move <title> up",
"Move <title> down", "Remove <title>", and "Lock lineup", labelled
"Pick N more" while slots are empty). After
locking: "Lineup locked" and "Waiting for <opponent> to lock their lineup…".

## How a user reaches it

Both players land here when the guest joins.

## How to drive it

- Success: add one song per round, lock, and see the waiting state; when both
  lock, round 1 starts.
- Order: move a song and check the slot numbers; the opponent hears songs in
  this order.
- Empty: search for a missing title and see no songs; the lock button stays
  disabled until every slot is filled.
- Reload: after locking, a reload shows the locked state again.
- Rows: `SELECT round_number, host_song_id, guest_song_id FROM rounds ORDER BY 1`.

## What usually goes wrong

- If both players lock at once, the second submission must start round 1.
  Run `TestLineupWaitingOnLockSeesOpponentLineup` in `internal/battle` to
  reproduce the overlap against disposable PostgreSQL.
- Only `READY` songs appear; a song still processing is missing from the
  Catalog, not greyed out.
- The 5-minute inactivity timeout applies here: the player the battle waits
  on loses.
