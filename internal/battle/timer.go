package battle

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/kericchhh/aux-battles/internal/dbgen"
)

const guessGrace = time.Second

func stageDeadline(b dbgen.Battle, s side) (time.Time, bool) {
	if !b.GuessSeconds.Valid || s.finished || !s.startedAt.Valid {
		return time.Time{}, false
	}
	return s.startedAt.Time.Add(time.Duration(b.GuessSeconds.Int32) * time.Second), true
}

func expireStages(ctx context.Context, q *dbgen.Queries, b dbgen.Battle, r *dbgen.Round, now time.Time, guesses int32, isHost bool) (expired int32, roundFinished bool, err error) {
	for ; ; expired++ {
		deadline, ok := stageDeadline(b, playerSide(*r, isHost))
		if !ok || now.Before(deadline.Add(guessGrace)) {
			return expired, false, nil
		}
		number := guesses + expired + 1
		if number > maxGuesses {
			return expired, false, errors.New("round has inconsistent player progress")
		}
		result, updated, err := recordGuess(ctx, q, b, *r, isHost, guessInput{number: number, timedOut: true}, deadline)
		if err != nil {
			return expired, false, err
		}
		if result.RoundFinished {
			return expired + 1, true, nil
		}
		*r = updated
	}
}

func (s *Service) ExpireStages(ctx context.Context) (int, error) {
	expired := 0
	var skip []pgtype.UUID
	var failures []error
	for {
		battleID, n, err := s.expireNextStage(ctx, skip)
		expired += n
		if !battleID.Valid {
			return expired, errors.Join(append(failures, err)...)
		}
		skip = append(skip, battleID)
		if err != nil {
			failures = append(failures, fmt.Errorf("battle %s: %w", battleID, err))
		}
	}
}

func (s *Service) expireNextStage(ctx context.Context, skip []pgtype.UUID) (pgtype.UUID, int, error) {
	var id pgtype.UUID
	expired := 0
	err := pgx.BeginFunc(ctx, s.pool, func(tx pgx.Tx) error {
		q := dbgen.New(tx)
		row, err := q.LockNextExpiredStage(ctx, dbgen.LockNextExpiredStageParams{SkipIds: skip, GraceSeconds: guessGrace.Seconds()})
		if errors.Is(err, pgx.ErrNoRows) {
			return nil
		}
		if err != nil {
			return fmt.Errorf("lock expired stage: %w", err)
		}
		id = row.Battle.ID
		expired, err = expireLockedRound(ctx, q, row)
		return err
	})
	if err != nil {
		return id, 0, err
	}
	return id, expired, nil
}

func expireLockedRound(ctx context.Context, q *dbgen.Queries, stage dbgen.LockNextExpiredStageRow) (int, error) {
	row, err := q.LockExpiredRound(ctx, dbgen.LockExpiredRoundParams{
		RoundID: stage.RoundID, HostID: stage.Battle.HostID, GuestID: stage.Battle.GuestID,
	})
	if err != nil {
		return 0, fmt.Errorf("lock expired round: %w", err)
	}
	host, finished, err := expireStages(ctx, q, stage.Battle, &row.Round, row.Now.Time, row.HostGuesses, true)
	if err != nil || finished {
		return int(host), err
	}
	guest, _, err := expireStages(ctx, q, stage.Battle, &row.Round, row.Now.Time, row.GuestGuesses, false)
	return int(host + guest), err
}
