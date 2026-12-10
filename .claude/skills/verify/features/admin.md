# Admin: the Songs page

## What exists

`/admin/songs` ("Songs", admins only): search, a Status filter (All,
Processing, Ready, Failed), and a row per song with "Play", "Edit", "Delete",
and "Retry" on failed songs. Edit opens a dialog for title, artist and genre.
Delete asks to confirm.

## How a user reaches it

The app bar's "Songs" link, shown to admins only. A non-admin opening the URL
sees the not-found page.

## How to drive it

- Edit: change a title; the row updates and `SELECT title FROM songs` agrees.
- Delete: confirm, and the row goes. A song picked in a running battle
  returns 409 instead.
- Retry: make a failed song as in [songs-and-upload.md](songs-and-upload.md),
  `rm <run-dir>/media/fail-demucs`, then "Retry"; it becomes ready.
- Filter and search: Failed shows only the failed song; a search narrows the
  list.
- Role: sign in as `verify_guest` and open `/admin/songs`; the API answers
  `/admin/songs` with 403.

## What usually goes wrong

- A title edit applies at once, including to rounds in progress; check a
  running battle's reveal after editing its song.
- Retry is refused with 409 more than two days after the failure, when the
  MP3 is gone.
