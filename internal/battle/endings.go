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

const (
	lobbyTimeout = 15 * time.Minute
	playTimeout  = 5 * time.Minute
)

func (s *Service) Forfeit(ctx context.Context, userID, battleID pgtype.UUID) (View, error) {
	var view View
	err := pgx.BeginFunc(ctx, s.pool, func(tx pgx.Tx) error {
		q := dbgen.New(tx)
		b, err := q.LockBattleForPlayer(ctx, dbgen.LockBattleForPlayerParams{ID: battleID, UserID: userID})
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrNotFound
		}
		if err != nil {
			return fmt.Errorf("lock battle for forfeit: %w", err)
		}
		end := dbgen.EndBattleParams{ID: b.ID, EndReason: "FORFEIT"}
		switch b.Status {
		case "PENDING":
			end.Status = "CANCELLED"
		case "SELECTING", "ONGOING":
			_, opponent := sides(b.HostID == userID, b.HostID, b.GuestID)
			end.Status, end.WinnerID = "FINISHED", opponent
		default:
			return ErrBattleEnded
		}
		if err := endBattle(ctx, q, end); err != nil {
			return err
		}
		view, err = loadView(ctx, q, userID, battleID)
		if err != nil {
			return fmt.Errorf("read forfeited battle: %w", err)
		}
		return nil
	})
	return view, err
}

func (s *Service) ExpireInactive(ctx context.Context) (int, error) {
	ended := 0
	for {
		done, err := s.expireNextInactive(ctx)
		if err != nil || done {
			return ended, err
		}
		ended++
	}
}

func (s *Service) expireNextInactive(ctx context.Context) (bool, error) {
	done := false
	err := pgx.BeginFunc(ctx, s.pool, func(tx pgx.Tx) error {
		q := dbgen.New(tx)
		b, err := q.LockNextInactiveBattle(ctx, dbgen.LockNextInactiveBattleParams{
			LobbyTimeoutSeconds: lobbyTimeout.Seconds(),
			PlayTimeoutSeconds:  playTimeout.Seconds(),
		})
		if errors.Is(err, pgx.ErrNoRows) {
			done = true
			return nil
		}
		if err != nil {
			return fmt.Errorf("lock inactive battle: %w", err)
		}
		rounds, err := q.ListBattleRounds(ctx, dbgen.ListBattleRoundsParams{BattleID: b.ID, UserID: b.HostID})
		if err != nil {
			return fmt.Errorf("read inactive battle rounds: %w", err)
		}
		return endBattle(ctx, q, timeoutEnding(b, rounds))
	})
	return done, err
}

func timeoutEnding(b dbgen.Battle, rounds []dbgen.ListBattleRoundsRow) dbgen.EndBattleParams {
	end := dbgen.EndBattleParams{ID: b.ID, Status: "CANCELLED", EndReason: "TIMEOUT"}
	hostReady, guestReady := playersReady(b, rounds)
	switch {
	case hostReady && !guestReady:
		end.Status, end.WinnerID = "FINISHED", b.HostID
	case guestReady && !hostReady:
		end.Status, end.WinnerID = "FINISHED", b.GuestID
	}
	return end
}

func playersReady(b dbgen.Battle, rounds []dbgen.ListBattleRoundsRow) (host, guest bool) {
	switch b.Status {
	case "SELECTING":
		return lineupsReady(rounds)
	case "ONGOING":
		return currentRoundFinished(rounds, b.CurrentRound)
	}
	return false, false
}

func lineupsReady(rounds []dbgen.ListBattleRoundsRow) (host, guest bool) {
	host, guest = true, true
	for _, r := range rounds {
		host = host && r.HostSongID.Valid
		guest = guest && r.GuestSongID.Valid
	}
	return host, guest
}

func currentRoundFinished(rounds []dbgen.ListBattleRoundsRow, current int32) (host, guest bool) {
	for _, r := range rounds {
		if r.RoundNumber == current {
			host, guest = r.HostFinished, r.GuestFinished
		}
	}
	return host, guest
}

func endBattle(ctx context.Context, q *dbgen.Queries, end dbgen.EndBattleParams) error {
	if err := one(q.EndBattle(ctx, end)); err != nil {
		return fmt.Errorf("end battle: %w", err)
	}
	return nil
}

func one(count int64, err error) error {
	if err == nil && count != 1 {
		err = fmt.Errorf("affected %d rows, want 1", count)
	}
	return err
}
