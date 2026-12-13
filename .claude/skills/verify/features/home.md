# Home

## What exists

`/` ("Play"): the Start a battle panel with Host and Join tabs, Your stats,
the battle lists (active and Finished), and the how-to-play cards. Host takes
Rounds (1 to 7, default 5, with "Fewer rounds" and "More rounds") and Time
per stem (Off, 30s, 15s). Join takes an Invite code.

## How a user reaches it

Sign-in, the app bar's "Play" link, and "Play again" on the results.

## How to drive it

- Host: "Create battle" goes to `/battles/<id>` with a 6-character Invite
  code.
- Join: another context enters the code on the Join tab and lands on the same
  URL.
- Error: an unknown code is a 404 "battle not found" from
  `POST /battles/join`; the Join tab shows it as an alert.
- Empty: a fresh user has no battle lists and zero stats.
- After a battle: the Finished list holds a row "vs <opponent> ... Won/Lost"
  linking to the battle, and stats count it.
- Rows: `SELECT status, round_count, guess_seconds FROM battles`.

## What usually goes wrong

- Stats count finished battles. Check that `GET /battles` returns at most
  20 of the signed-in player’s battles, with active battles first even when
  a finished battle has more recent activity.
- "Up to N points" follows the round count; check it after changing Rounds.
- Stats are rolling numbers; read them from the accessibility snapshot or
  `GET /users/me/stats`.
