-- name: CreateBattle :one
INSERT INTO battles (host_id, invite_code, round_count, guess_seconds)
VALUES (sqlc.arg(host_id)::uuid, sqlc.arg(invite_code)::text, sqlc.arg(round_count)::integer, sqlc.narg(guess_seconds)::integer)
ON CONFLICT (invite_code) DO NOTHING
RETURNING id;

-- name: GetBattleByInvite :one
SELECT id FROM battles WHERE invite_code = $1;

-- name: JoinBattle :one
UPDATE battles
SET guest_id = sqlc.arg(user_id)::uuid, status = 'SELECTING', last_activity_at = now()
WHERE id = sqlc.arg(id)::uuid AND status = 'PENDING'
  AND guest_id IS NULL AND host_id <> sqlc.arg(user_id)::uuid
RETURNING id, round_count;

-- name: CreateBattleRounds :execrows
INSERT INTO rounds (battle_id, round_number)
SELECT sqlc.arg(battle_id)::uuid, n
FROM generate_series(1, sqlc.arg(round_count)::integer) AS n;

-- name: ListBattleRounds :many
SELECT r.*, (SELECT count(*) FROM guesses g
    WHERE g.round_id = r.id AND g.user_id = sqlc.arg(user_id)::uuid)::integer AS my_guesses,
    coalesce(hs.title, r.deleted_host_title, '') AS host_title,
    coalesce(hs.artist, r.deleted_host_artist, '') AS host_artist,
    coalesce(gs.title, r.deleted_guest_title, '') AS guest_title,
    coalesce(gs.artist, r.deleted_guest_artist, '') AS guest_artist
FROM rounds r
LEFT JOIN songs hs ON hs.id = r.host_song_id
LEFT JOIN songs gs ON gs.id = r.guest_song_id
WHERE r.battle_id = sqlc.arg(battle_id)::uuid
ORDER BY r.round_number;

-- name: LockBattleForPlayer :one
SELECT * FROM battles
WHERE id = sqlc.arg(id)::uuid
  AND (host_id = sqlc.arg(user_id)::uuid OR guest_id = sqlc.arg(user_id)::uuid)
FOR UPDATE;

-- name: GetLineupSongs :many
SELECT id, title, status, full_song_path, drums_path, bass_path, melody_path, vocals_path
FROM songs WHERE id = ANY(sqlc.arg(song_ids)::uuid[])
ORDER BY id
FOR SHARE;

-- name: LineupRounds :one
SELECT count(*)::integer AS rounds,
    (coalesce(bool_and(status = 'WAITING'), true) AND coalesce(max(round_number), 0) = count(*))::boolean AS ordered,
    count(*) FILTER (WHERE CASE WHEN sqlc.arg(is_host)::boolean THEN host_song_id ELSE guest_song_id END IS NOT NULL)::integer AS own,
    count(*) FILTER (WHERE CASE WHEN sqlc.arg(is_host)::boolean THEN guest_song_id ELSE host_song_id END IS NOT NULL)::integer AS opponent
FROM rounds WHERE battle_id = sqlc.arg(battle_id)::uuid;

-- name: SaveLineup :one
WITH saved AS (
    UPDATE rounds r SET
        host_song_id = CASE WHEN sqlc.arg(is_host)::boolean THEN p.song_id ELSE r.host_song_id END,
        guest_song_id = CASE WHEN sqlc.arg(is_host)::boolean THEN r.guest_song_id ELSE p.song_id END,
        status = CASE WHEN sqlc.arg(start)::boolean AND r.round_number = 1 THEN 'GUESSING' ELSE r.status END,
        host_stage_started_at = CASE WHEN sqlc.arg(start)::boolean AND r.round_number = 1 THEN now() ELSE r.host_stage_started_at END,
        guest_stage_started_at = CASE WHEN sqlc.arg(start)::boolean AND r.round_number = 1 THEN now() ELSE r.guest_stage_started_at END
    FROM unnest(sqlc.arg(song_ids)::uuid[]) WITH ORDINALITY AS p(song_id, round_number)
    WHERE r.battle_id = sqlc.arg(battle_id)::uuid AND r.round_number = p.round_number AND r.status = 'WAITING'
      AND CASE WHEN sqlc.arg(is_host)::boolean THEN r.host_song_id ELSE r.guest_song_id END IS NULL
    RETURNING r.id
)
UPDATE battles SET last_activity_at = now(),
    status = CASE WHEN sqlc.arg(start)::boolean THEN 'ONGOING' ELSE status END
WHERE id = sqlc.arg(battle_id)::uuid
  AND (NOT sqlc.arg(start)::boolean OR (status = 'SELECTING' AND current_round = 1))
RETURNING (SELECT count(*) FROM saved)::integer AS saved;

-- name: LockNextInactiveBattle :one
SELECT * FROM battles
WHERE (status = 'PENDING'
        AND last_activity_at < now() - make_interval(secs => sqlc.arg(lobby_timeout_seconds)::float8))
   OR (status IN ('SELECTING', 'ONGOING')
        AND last_activity_at < now() - make_interval(secs => sqlc.arg(play_timeout_seconds)::float8))
ORDER BY last_activity_at
LIMIT 1
FOR UPDATE SKIP LOCKED;

-- name: EndBattle :execrows
UPDATE battles
SET status = sqlc.arg(status)::text, end_reason = sqlc.arg(end_reason)::text, winner_id = sqlc.narg(winner_id)::uuid
WHERE id = sqlc.arg(id)::uuid AND status IN ('PENDING', 'SELECTING', 'ONGOING');

-- name: GetBattleView :many
SELECT sqlc.embed(b),
    (SELECT u.username FROM users u WHERE u.id = b.host_id) AS host_username,
    coalesce((SELECT u.username FROM users u WHERE u.id = b.guest_id), '')::text AS guest_username,
    now()::timestamptz AS server_time,
    r.id AS round_id, r.round_number, r.status AS round_status,
    r.host_stage, r.guest_stage, r.host_points, r.guest_points, r.host_finished, r.guest_finished,
    r.host_stage_started_at, r.guest_stage_started_at,
    (SELECT count(*) FROM guesses gu
        WHERE gu.round_id = r.id AND gu.user_id = sqlc.arg(user_id)::uuid)::integer AS my_guesses,
    coalesce((SELECT s.title FROM songs s WHERE s.id = r.host_song_id), r.deleted_host_title, '') AS host_title,
    coalesce((SELECT s.artist FROM songs s WHERE s.id = r.host_song_id), r.deleted_host_artist, '') AS host_artist,
    coalesce((SELECT s.title FROM songs s WHERE s.id = r.guest_song_id), r.deleted_guest_title, '') AS guest_title,
    coalesce((SELECT s.artist FROM songs s WHERE s.id = r.guest_song_id), r.deleted_guest_artist, '') AS guest_artist
FROM battles b
LEFT JOIN rounds r ON r.battle_id = b.id
WHERE b.id = sqlc.arg(id)::uuid
  AND (b.host_id = sqlc.arg(user_id)::uuid OR b.guest_id = sqlc.arg(user_id)::uuid)
ORDER BY r.round_number;

-- name: ListBattlesForUser :many
WITH visible AS (
    SELECT * FROM battles
    WHERE host_id = sqlc.arg(user_id)::uuid OR guest_id = sqlc.arg(user_id)::uuid
    ORDER BY status IN ('PENDING', 'SELECTING', 'ONGOING') DESC, last_activity_at DESC, id
    LIMIT sqlc.arg(max_battles)::integer
)
SELECT b.id, b.status, b.round_count, b.current_round, b.invite_code, b.host_id,
    b.winner_id, b.end_reason, b.last_activity_at,
    o.username AS opponent_username,
    coalesce(sum(CASE WHEN b.host_id = sqlc.arg(user_id)::uuid THEN r.host_points ELSE r.guest_points END)
        FILTER (WHERE r.status = 'FINISHED' OR b.status <> 'ONGOING'), 0)::integer AS my_score,
    coalesce(sum(CASE WHEN b.host_id = sqlc.arg(user_id)::uuid THEN r.guest_points ELSE r.host_points END)
        FILTER (WHERE r.status = 'FINISHED' OR b.status <> 'ONGOING'), 0)::integer AS opponent_score
FROM visible b
LEFT JOIN users o ON o.id = CASE WHEN b.host_id = sqlc.arg(user_id)::uuid THEN b.guest_id ELSE b.host_id END
LEFT JOIN rounds r ON r.battle_id = b.id
GROUP BY b.id, b.status, b.round_count, b.current_round, b.invite_code, b.host_id,
    b.winner_id, b.end_reason, b.last_activity_at, o.username
ORDER BY b.status IN ('PENDING', 'SELECTING', 'ONGOING') DESC, b.last_activity_at DESC, b.id;

-- name: LockNextExpiredStage :one
SELECT sqlc.embed(b), r.id AS round_id
FROM battles b
JOIN rounds r ON r.battle_id = b.id AND r.round_number = b.current_round
WHERE b.status = 'ONGOING' AND b.guess_seconds IS NOT NULL AND r.status = 'GUESSING'
  AND NOT b.id = ANY(coalesce(sqlc.arg(skip_ids)::uuid[], '{}'))
  AND ((NOT r.host_finished AND r.host_stage_started_at
            + make_interval(secs => b.guess_seconds + sqlc.arg(grace_seconds)::float8) <= now())
    OR (NOT r.guest_finished AND r.guest_stage_started_at
            + make_interval(secs => b.guess_seconds + sqlc.arg(grace_seconds)::float8) <= now()))
ORDER BY least(CASE WHEN NOT r.host_finished THEN r.host_stage_started_at END,
    CASE WHEN NOT r.guest_finished THEN r.guest_stage_started_at END)
    + make_interval(secs => b.guess_seconds)
LIMIT 1
FOR UPDATE OF b SKIP LOCKED;

-- name: GetPlayerStats :one
WITH finished AS (
    SELECT b.winner_id,
        coalesce(sum(CASE WHEN b.host_id = sqlc.arg(user_id)::uuid THEN r.host_points ELSE r.guest_points END), 0) AS score
    FROM battles b
    LEFT JOIN rounds r ON r.battle_id = b.id
    WHERE b.status = 'FINISHED'
      AND (b.host_id = sqlc.arg(user_id)::uuid OR b.guest_id = sqlc.arg(user_id)::uuid)
    GROUP BY b.id
)
SELECT count(*)::integer AS played,
    count(*) FILTER (WHERE winner_id = sqlc.arg(user_id)::uuid)::integer AS wins,
    count(*) FILTER (WHERE winner_id <> sqlc.arg(user_id)::uuid)::integer AS losses,
    count(*) FILTER (WHERE winner_id IS NULL)::integer AS draws,
    coalesce(max(score), 0)::integer AS best_score,
    coalesce(round(avg(score)), 0)::integer AS average_score
FROM finished;
