-- name: ListSongs :many
SELECT id, title, artist, created_at
FROM songs
WHERE status = 'READY'
  AND (sqlc.narg(pattern)::text IS NULL
    OR lower(title) LIKE (SELECT lower(sqlc.narg(pattern)::text))
    OR lower(artist) LIKE (SELECT lower(sqlc.narg(pattern)::text)))
  AND (created_at, id) < (coalesce(sqlc.narg(before_created_at)::timestamptz, 'infinity'),
    coalesce(sqlc.narg(before_id)::uuid, '00000000-0000-0000-0000-000000000000'))
ORDER BY created_at DESC, id DESC
LIMIT sqlc.arg(max_songs)::integer;

-- name: GetSongStatus :one
SELECT id::text AS id, title, artist, status, processing_error
FROM songs
WHERE id = $1::uuid;

-- name: GetReadySongAudio :one
SELECT full_song_path, drums_path, bass_path, melody_path, vocals_path
FROM songs
WHERE id = $1::uuid AND status = 'READY';

-- name: CreateSong :one
INSERT INTO songs (title, artist, genre, duration_seconds)
VALUES ($1, $2, $3, $4)
RETURNING id::text AS id, status;

-- name: LockSongStatus :one
SELECT status FROM songs WHERE id = $1::uuid FOR UPDATE;

-- name: SongInActiveBattle :one
SELECT EXISTS (
    SELECT 1 FROM rounds r
    JOIN battles b ON b.id = r.battle_id
    WHERE (r.host_song_id = $1::uuid OR r.guest_song_id = $1::uuid)
      AND b.status IN ('PENDING', 'SELECTING', 'ONGOING')
)::boolean;

-- name: KeepDeletedHostSong :exec
UPDATE rounds AS r
SET deleted_host_title = s.title, deleted_host_artist = s.artist, host_song_id = NULL
FROM songs AS s
WHERE s.id = $1::uuid AND r.host_song_id = s.id;

-- name: KeepDeletedGuestSong :exec
UPDATE rounds AS r
SET deleted_guest_title = s.title, deleted_guest_artist = s.artist, guest_song_id = NULL
FROM songs AS s
WHERE s.id = $1::uuid AND r.guest_song_id = s.id;

-- name: DeleteSong :exec
DELETE FROM songs WHERE id = $1::uuid;

-- name: GetAdminSong :one
SELECT s.id, s.title, s.artist, s.genre, s.status, s.processing_error,
    coalesce(j.attempt_count, 0)::integer AS attempts, s.created_at
FROM songs s
LEFT JOIN song_jobs j ON j.song_id = s.id
WHERE s.id = $1::uuid;

-- name: LockSongForRetry :one
SELECT s.status, j.input_path,
    coalesce(j.finished_at > now() - make_interval(secs => sqlc.arg(retention_seconds)::double precision), false)::boolean AS retryable
FROM songs s
LEFT JOIN song_jobs j ON j.song_id = s.id
WHERE s.id = sqlc.arg(id)::uuid
FOR UPDATE OF s;

-- name: RequeueSong :exec
WITH job AS (
    UPDATE song_jobs
    SET state = 'QUEUED', attempt_count = 0, available_at = now(), lease_expires_at = NULL,
        started_at = NULL, finished_at = NULL, updated_at = now()
    WHERE song_id = $1::uuid
)
UPDATE songs SET status = 'PROCESSING', processing_error = NULL WHERE id = $1::uuid;

-- name: UpdateSong :execrows
UPDATE songs
SET title = sqlc.arg(title), artist = sqlc.arg(artist), genre = sqlc.arg(genre)
WHERE id = sqlc.arg(id)::uuid;

-- name: ListAdminSongs :many
SELECT s.id, s.title, s.artist, s.genre, s.status, s.processing_error,
    coalesce(j.attempt_count, 0)::integer AS attempts, s.created_at
FROM songs s
LEFT JOIN song_jobs j ON j.song_id = s.id
WHERE (sqlc.narg(status)::text IS NULL OR s.status = sqlc.narg(status)::text)
  AND (sqlc.narg(pattern)::text IS NULL
    OR s.title ILIKE sqlc.narg(pattern)::text OR s.artist ILIKE sqlc.narg(pattern)::text)
  AND (s.created_at, s.id) < (coalesce(sqlc.narg(before_created_at)::timestamptz, 'infinity'),
    coalesce(sqlc.narg(before_id)::uuid, '00000000-0000-0000-0000-000000000000'))
ORDER BY s.created_at DESC, s.id DESC
LIMIT sqlc.arg(max_songs)::integer;
