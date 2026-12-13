package battle

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgtype"
)

func afterLockedWrite(t *testing.T, s *Service, battleID pgtype.UUID, write string, call func() error) error {
	t.Helper()
	ctx, cancel := context.WithTimeout(t.Context(), 10*time.Second)
	defer cancel()
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = tx.Rollback(t.Context()) }()
	var holder int32
	if err := tx.QueryRow(ctx, `SELECT pg_backend_pid() FROM battles WHERE id=$1 FOR UPDATE`, battleID).Scan(&holder); err != nil {
		t.Fatal(err)
	}
	done := make(chan error, 1)
	go func() { done <- call() }()
	for blocked := false; !blocked; {
		select {
		case err := <-done:
			t.Fatalf("call returned %v before waiting on the battle lock", err)
		case <-ctx.Done():
			t.Fatal("call never waited on the battle lock")
		case <-time.After(5 * time.Millisecond):
		}
		if err := tx.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM pg_locks WHERE NOT granted AND $1 = ANY(pg_blocking_pids(pid)))`, holder).Scan(&blocked); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := tx.Exec(ctx, write, battleID); err != nil {
		t.Fatal(err)
	}
	if err := tx.Commit(ctx); err != nil {
		t.Fatal(err)
	}
	select {
	case err := <-done:
		return err
	case <-ctx.Done():
		t.Fatal("call still waiting after the lock was released")
	}
	return nil
}

func TestGuessWaitingOnLockSeesCommittedGuess(t *testing.T) {
	s, users, id, _ := activeBattle(t, 1)
	view, err := s.Get(t.Context(), users[0], id)
	if err != nil {
		t.Fatal(err)
	}
	var roundID pgtype.UUID
	if err := roundID.Scan(view.Round.ID); err != nil {
		t.Fatal(err)
	}
	err = afterLockedWrite(t, s, id, `WITH g AS (INSERT INTO guesses(round_id,user_id,number,guess,correct)
		SELECT r.id, b.host_id, 1, 'wrong', false FROM rounds r JOIN battles b ON b.id=r.battle_id WHERE b.id=$1)
		UPDATE rounds SET host_stage='BASS' WHERE battle_id=$1`, func() error {
		_, err := s.SubmitGuess(t.Context(), users[0], roundID, "wrong", 1)
		return err
	})
	if !errors.Is(err, ErrStaleGuess) {
		t.Fatalf("guess=%v, want stale", err)
	}
}

func TestLineupWaitingOnLockSeesOpponentLineup(t *testing.T) {
	s, ctx, users, id, root := lineupFixture(t, 1)
	host, guest := lineupSong(t, s, ctx, root, true), lineupSong(t, s, ctx, root, true)
	if _, err := s.pool.Exec(ctx, `UPDATE songs SET title='Other' WHERE id=$1`, guest); err != nil {
		t.Fatal(err)
	}
	var status LineupStatus
	err := afterLockedWrite(t, s, id, `UPDATE rounds SET host_song_id='`+host.String()+`' WHERE battle_id=$1`, func() error {
		result, err := s.SubmitLineup(ctx, users[1], id, []pgtype.UUID{guest})
		status = result.Status
		return err
	})
	if err != nil || status != LineupStarted {
		t.Fatalf("lineup=%q %v, want started", status, err)
	}
}
