# Song upload and processing

## What exists

`/upload` (admins only): an MP3 file well, Title, Artist, Genre, Clip start
(seconds) and "Upload", plus the Processing list that follows each upload
until it is ready or failed. The worker cuts a 12-second clip and four stems.

## How a user reaches it

The app bar's "Upload" link, and "Upload song" on the Songs page.

## How to drive it

- Make a file: `ffmpeg -v error -f lavfi -i sine=frequency=500:duration=14 -q:a 6 <file>.mp3`.
- UI: `setInputFiles` on the file input, fill the fields, "Upload"; the row
  turns ready within seconds.
- API: `POST /songs` with multipart fields `song`, `title`, `artist`, `genre`,
  `clipStartSeconds`, then `GET /songs/<id>/status` until `READY`.
- Error: a clip start leaving under 12 seconds, or a file that is not an MP3,
  returns 400 with a message.
- Failure: `touch <run-dir>/media/fail-demucs` makes the fake Demucs fail.
  Retries wait; `UPDATE song_jobs SET available_at = now() WHERE state = 'QUEUED'`
  skips the wait. After 3 attempts the song is `FAILED`.
- Rows: `SELECT title, status FROM songs`, `SELECT state, attempt_count FROM song_jobs`.

## What usually goes wrong

- The stack runs a fake Demucs, so stem quality and real processing time
  can't be verified here; report them unverifiable.
- The API and worker share `<run-dir>/media`; a path bug shows up as a song
  stuck processing. Read `docker logs <run>-worker`.
