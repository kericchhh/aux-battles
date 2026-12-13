# Battle lobby

## What exists

`/battles/<id>` while the battle is `PENDING`: "Invite an opponent" with the
Invite code, "Copy code", "Waiting for someone to join…" and "Cancel lobby".
The app bar holds the "Battle menu" (Back to battles, How to play, and
Forfeit once a battle runs).

## How a user reaches it

"Create battle" on home, or an active battle row in the home lists.

## How to drive it

- Success: a second context joins; both pages switch to "Your lineup"
  without a reload, through server-sent events.
- Cancel: "Cancel lobby" asks to confirm in a dialog; confirming ends the
  battle as `CANCELLED` with `end_reason` `FORFEIT`.
- Reload: reloading the lobby keeps the code and the waiting state.
- Rows: `SELECT status, end_reason, guest_id IS NOT NULL AS joined FROM battles`.

## What usually goes wrong

- The other player's page updates only through the events stream; a change
  that breaks `/battles/<id>/events` still passes a single-page check. Drive
  two contexts.
- Before anyone joins, check that `GET /battles/<id>` returns a null
  opponent, a null round and an empty completedRounds array.
- Lobbies end after 15 minutes without activity.
