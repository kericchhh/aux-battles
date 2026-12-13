-- name: LockGuessBattle :exec
SELECT b.id FROM rounds r JOIN battles b ON b.id = r.battle_id
WHERE r.id = sqlc.arg(round_id)::uuid
  AND (b.host_id = sqlc.arg(user_id)::uuid OR b.guest_id = sqlc.arg(user_id)::uuid)
FOR UPDATE OF b;

-- name: LockGuess :one
SELECT sqlc.embed(b), sqlc.embed(r), now()::timestamptz AS now,
    (SELECT count(*) FROM guesses g WHERE g.round_id = r.id AND g.user_id = sqlc.arg(user_id)::uuid)::integer AS guesses,
    (SELECT coalesce(bool_or(g.timed_out), false) FROM guesses g
        WHERE g.round_id = r.id AND g.user_id = sqlc.arg(user_id)::uuid AND g.number = sqlc.arg(number)::integer)::boolean AS number_timed_out,
    (SELECT CASE WHEN bool_or(p.round_number = r.round_number - 1)
            THEN 1 + coalesce(bool_or(p.round_number = r.round_number - 2), false)::integer ELSE 0 END
        FROM rounds p WHERE p.battle_id = r.battle_id AND p.status = 'FINISHED'
            AND p.round_number IN (r.round_number - 1, r.round_number - 2)
            AND CASE WHEN b.host_id = sqlc.arg(user_id)::uuid THEN p.host_points ELSE p.guest_points END > 0)::integer AS streak,
    (SELECT count(*) FROM rounds a WHERE a.battle_id = r.battle_id)::integer AS rounds,
    (CASE WHEN b.host_id = sqlc.arg(user_id)::uuid THEN r.guest_song_id ELSE r.host_song_id END IS NOT NULL)::boolean AS has_target,
    (answer.title IS NOT NULL)::boolean AS has_answer, coalesce(answer.title, '')::text AS answer
FROM rounds r JOIN battles b ON b.id = r.battle_id
LEFT JOIN LATERAL (SELECT s.title FROM songs s
    WHERE s.id = CASE WHEN b.host_id = sqlc.arg(user_id)::uuid THEN r.guest_song_id ELSE r.host_song_id END
        AND s.status = 'READY'
    FOR SHARE) answer ON true
WHERE r.id = sqlc.arg(round_id)::uuid
  AND (b.host_id = sqlc.arg(user_id)::uuid OR b.guest_id = sqlc.arg(user_id)::uuid)
FOR UPDATE OF b, r;

-- name: LockExpiredRound :one
SELECT sqlc.embed(r), now()::timestamptz AS now,
    (SELECT count(*) FROM guesses g WHERE g.round_id = r.id AND g.user_id = sqlc.arg(host_id)::uuid)::integer AS host_guesses,
    (SELECT count(*) FROM guesses g WHERE g.round_id = r.id AND g.user_id = sqlc.arg(guest_id)::uuid)::integer AS guest_guesses
FROM rounds r
WHERE r.id = sqlc.arg(round_id)::uuid
FOR UPDATE;

-- name: RecordGuess :one
WITH saved AS (
    INSERT INTO guesses(round_id, user_id, number, guess, correct, points_awarded, timed_out)
    VALUES (sqlc.arg(round_id)::uuid, sqlc.arg(user_id)::uuid, sqlc.arg(number)::integer, sqlc.arg(guess)::text,
        sqlc.arg(correct)::boolean, sqlc.arg(points)::integer, sqlc.arg(timed_out)::boolean)
    RETURNING round_id
), touched AS (
    UPDATE battles SET last_activity_at = now()
    WHERE id = sqlc.arg(battle_id)::uuid AND NOT sqlc.arg(timed_out)::boolean
)
UPDATE rounds SET
    host_stage = CASE WHEN sqlc.arg(is_host)::boolean THEN sqlc.arg(stage)::text ELSE host_stage END,
    guest_stage = CASE WHEN NOT sqlc.arg(is_host)::boolean THEN sqlc.arg(stage)::text ELSE guest_stage END,
    host_points = CASE WHEN sqlc.arg(is_host)::boolean THEN sqlc.arg(points)::integer ELSE host_points END,
    guest_points = CASE WHEN NOT sqlc.arg(is_host)::boolean THEN sqlc.arg(points)::integer ELSE guest_points END,
    host_finished = CASE WHEN sqlc.arg(is_host)::boolean THEN sqlc.arg(finished)::boolean ELSE host_finished END,
    guest_finished = CASE WHEN NOT sqlc.arg(is_host)::boolean THEN sqlc.arg(finished)::boolean ELSE guest_finished END,
    host_stage_started_at = CASE WHEN sqlc.arg(is_host)::boolean THEN sqlc.arg(stage_started_at)::timestamptz ELSE host_stage_started_at END,
    guest_stage_started_at = CASE WHEN NOT sqlc.arg(is_host)::boolean THEN sqlc.arg(stage_started_at)::timestamptz ELSE guest_stage_started_at END
WHERE id = (SELECT round_id FROM saved) AND status = 'GUESSING'
  AND NOT CASE WHEN sqlc.arg(is_host)::boolean THEN host_finished ELSE guest_finished END
RETURNING *;

-- name: FinishRound :one
WITH done AS (
    UPDATE rounds SET status = 'FINISHED'
    WHERE id = sqlc.arg(round_id)::uuid AND status = 'GUESSING' AND host_finished AND guest_finished
    RETURNING battle_id, round_number
), abandoned AS (
    SELECT sqlc.arg(timed_out)::boolean
        AND NOT EXISTS (SELECT 1 FROM guesses WHERE round_id = sqlc.arg(round_id)::uuid AND NOT timed_out) AS yes
), next AS (
    UPDATE rounds n SET status = 'GUESSING', host_stage_started_at = now(), guest_stage_started_at = now()
    FROM done, abandoned
    WHERE NOT abandoned.yes AND n.battle_id = done.battle_id AND n.round_number = done.round_number + 1
      AND n.status = 'WAITING' AND n.host_song_id IS NOT NULL AND n.guest_song_id IS NOT NULL
    RETURNING n.round_number
), totals AS (
    SELECT sum(host_points) AS host, sum(guest_points) AS guest, count(*) AS rounds,
        count(*) FILTER (WHERE status = 'FINISHED' OR id = sqlc.arg(round_id)::uuid) AS finished
    FROM rounds WHERE battle_id = (SELECT battle_id FROM done)
)
UPDATE battles b SET
    current_round = coalesce((SELECT round_number FROM next), b.current_round),
    status = CASE WHEN abandoned.yes THEN 'CANCELLED' WHEN EXISTS (SELECT 1 FROM next) THEN 'ONGOING' ELSE 'FINISHED' END,
    end_reason = CASE WHEN abandoned.yes THEN 'TIMEOUT' WHEN NOT EXISTS (SELECT 1 FROM next) THEN 'COMPLETED' END,
    winner_id = CASE WHEN abandoned.yes OR EXISTS (SELECT 1 FROM next) THEN NULL
        WHEN totals.host > totals.guest THEN b.host_id WHEN totals.guest > totals.host THEN b.guest_id END
FROM done, abandoned, totals
WHERE b.id = done.battle_id AND b.status = 'ONGOING' AND b.current_round = done.round_number
  AND (abandoned.yes OR EXISTS (SELECT 1 FROM next) OR b.current_round = b.round_count)
RETURNING b.status,
    (b.status <> 'FINISHED' OR (totals.rounds = b.round_count AND totals.finished = totals.rounds AND b.guest_id IS NOT NULL))::boolean AS scores_complete;

-- name: GetRoundAudioForPlayer :one
SELECT b.status AS battle_status, b.current_round, r.round_number, r.status AS round_status,
    s.status AS song_status,
    COALESCE(CASE (CASE WHEN b.host_id = sqlc.arg(user_id)::uuid THEN r.host_stage ELSE r.guest_stage END)
        WHEN 'DRUM' THEN s.drums_path
        WHEN 'BASS' THEN s.bass_path
        WHEN 'MELODY' THEN s.melody_path
        WHEN 'FULL' THEN s.full_song_path
    END, '')::text AS audio_path
FROM rounds r JOIN battles b ON b.id = r.battle_id
LEFT JOIN songs s ON s.id = CASE WHEN b.host_id = sqlc.arg(user_id)::uuid THEN r.guest_song_id ELSE r.host_song_id END
WHERE r.id = sqlc.arg(round_id)::uuid
  AND (b.host_id = sqlc.arg(user_id)::uuid OR b.guest_id = sqlc.arg(user_id)::uuid);
