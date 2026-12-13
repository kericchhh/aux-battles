package battle

import (
	"errors"
	"io"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/jackc/pgx/v5/pgtype"
)

func activeBattle(t *testing.T, n int32) (*Service, []pgtype.UUID, pgtype.UUID, string) {
	t.Helper()
	s, ctx, users, id, root := lineupFixture(t, n)
	for i, user := range users[:2] {
		songs := make([]pgtype.UUID, n)
		for j := range songs {
			songs[j] = lineupSong(t, s, ctx, root, true)
			title := "Host selection"
			if i == 1 {
				title = "Guest selection"
			}
			execSQL(t, s, ctx, `UPDATE songs SET title=$2 WHERE id=$1`, songs[j], title)
		}
		if _, err := s.SubmitLineup(ctx, user, id, songs); err != nil {
			t.Fatal(err)
		}
	}
	return s, users, id, root
}

func TestFullBattleStreakCapResetAndWinner(t *testing.T) {
	s, users, id, _ := activeBattle(t, 4)
	ctx := t.Context()
	hostExpected := []int32{100, 110, 120, 120}
	guestExpected := []int32{20, 0, 20, 30}
	for round := range 4 {
		view := viewFor(t, s, ctx, users[0], id)
		if view.CurrentRound != int32(round+1) || view.Round == nil {
			t.Fatalf("view=%+v", view)
		}
		var roundID pgtype.UUID
		if err := roundID.Scan(view.Round.ID); err != nil {
			t.Fatal(err)
		}
		host, err := s.SubmitGuess(ctx, users[0], roundID, "Guest selection", 1)
		if err != nil {
			t.Fatal(err)
		}
		if host.PointsAwarded != hostExpected[round] || host.BasePoints != 100 || host.RoundFinished || !host.PlayerFinished {
			t.Fatalf("host round %d=%+v", round+1, host)
		}
		if _, err := s.SubmitGuess(ctx, users[0], roundID, "Guest selection", 1); !errors.Is(err, ErrRoundUnavailable) {
			t.Fatalf("finished player=%v", err)
		}
		for number := int32(1); number <= 4; number++ {
			guess := "wrong answer"
			if number == 4 && round != 1 {
				guess = "Host selection"
			}
			guest, err := s.SubmitGuess(ctx, users[1], roundID, guess, number)
			if err != nil {
				t.Fatal(err)
			}
			if number < 4 && (guest.PointsAwarded != 0 || guest.PlayerFinished || guest.RoundFinished) {
				t.Fatalf("incorrect guess=%+v", guest)
			}
			if number == 4 && (guest.PointsAwarded != guestExpected[round] || !guest.RoundFinished || !guest.PlayerFinished) {
				t.Fatalf("guest round %d=%+v", round+1, guest)
			}
		}
	}
	host := viewFor(t, s, ctx, users[0], id)
	guest, err := s.Get(ctx, users[1], id)
	if err != nil {
		t.Fatal(err)
	}
	if host.Status != "FINISHED" || host.MyScore != 450 || host.OpponentScore != 70 || host.Outcome == nil || *host.Outcome != "WIN" || guest.Outcome == nil || *guest.Outcome != "LOSS" || host.Round != nil {
		t.Fatalf("final host=%+v guest=%+v", host, guest)
	}
	var recorded int32
	if err := s.pool.QueryRow(ctx, `SELECT sum(points_awarded)::integer FROM guesses g JOIN rounds r ON r.id=g.round_id WHERE r.battle_id=$1 AND g.user_id=$2`, id, users[0]).Scan(&recorded); err != nil {
		t.Fatal(err)
	}
	if recorded != host.MyScore {
		t.Fatalf("recorded=%d displayed=%d", recorded, host.MyScore)
	}
}

func TestConcurrentGuessesConsumeOneGuessAndFinishDraw(t *testing.T) {
	s, users, id, _ := activeBattle(t, 1)
	ctx := t.Context()
	roundID := roundIDFor(t, s, ctx, users[0], id)
	if _, err := s.SubmitGuess(ctx, users[2], roundID, "Guest selection", 1); !errors.Is(err, ErrNotFound) {
		t.Fatalf("outsider=%v", err)
	}
	start, results := make(chan struct{}), make(chan error, 2)
	for range 2 {
		go func() { <-start; _, err := s.SubmitGuess(ctx, users[0], roundID, "wrong", 1); results <- err }()
	}
	close(start)
	success, conflicts := 0, 0
	for range 2 {
		err := <-results
		switch {
		case err == nil:
			success++
		case errors.Is(err, ErrStaleGuess):
			conflicts++
		default:
			t.Fatal(err)
		}
	}
	if success != 1 || conflicts != 1 {
		t.Fatalf("success=%d conflicts=%d", success, conflicts)
	}
	if _, err := s.SubmitGuess(ctx, users[1], roundID, "wrong", 1); err != nil {
		t.Fatal(err)
	}
	type answer struct {
		result GuessResult
		err    error
	}
	finish := make(chan answer, 2)
	for i, user := range users[:2] {
		title := "Guest selection"
		if i == 1 {
			title = "Host selection"
		}
		go func() { r, err := s.SubmitGuess(ctx, user, roundID, title, 2); finish <- answer{r, err} }()
	}
	finished := 0
	for range 2 {
		a := <-finish
		if a.err != nil {
			t.Fatal(a.err)
		}
		if a.result.RoundFinished {
			finished++
		}
		if a.result.BasePoints != 75 {
			t.Fatalf("answer=%+v", a.result)
		}
	}
	final := viewFor(t, s, ctx, users[0], id)
	if finished != 1 || final.Outcome == nil || *final.Outcome != "DRAW" || final.MyScore != 75 || final.OpponentScore != 75 {
		t.Fatalf("finished=%d final=%+v", finished, final)
	}
}

func TestRoundAudioUsesOpponentStageAndRejectsUnavailableRounds(t *testing.T) {
	s, users, id, root := activeBattle(t, 2)
	ctx := t.Context()
	current := roundIDFor(t, s, ctx, users[0], id)
	var future pgtype.UUID
	if err := s.pool.QueryRow(ctx, `SELECT id FROM rounds WHERE battle_id=$1 AND round_number=2`, id).Scan(&future); err != nil {
		t.Fatal(err)
	}
	if _, _, err := s.OpenRoundAudio(ctx, users[2], current); !errors.Is(err, ErrNotFound) {
		t.Fatalf("outsider audio=%v", err)
	}
	if _, _, err := s.OpenRoundAudio(ctx, users[0], future); !errors.Is(err, ErrRoundUnavailable) {
		t.Fatalf("future audio=%v", err)
	}
	var songID pgtype.UUID
	if err := s.pool.QueryRow(ctx, `SELECT guest_song_id FROM rounds WHERE id=$1`, current).Scan(&songID); err != nil {
		t.Fatal(err)
	}
	for number, name := range []string{"drums.mp3", "bass.mp3", "other.mp3", "full.mp3"} {
		path := filepath.Join(root, "songs", songID.String(), "attempt-1", name)
		if err := os.WriteFile(path, []byte(name), 0600); err != nil {
			t.Fatal(err)
		}
		file, _, err := s.OpenRoundAudio(ctx, users[0], current)
		if err != nil {
			t.Fatal(err)
		}
		data, readErr := io.ReadAll(file)
		_ = file.Close()
		if readErr != nil || string(data) != name {
			t.Fatalf("stage %d audio=%q error=%v", number+1, data, readErr)
		}
		if _, err := s.SubmitGuess(ctx, users[0], current, "wrong answer", int32(number+1)); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := s.SubmitGuess(ctx, users[1], current, "Host selection", 1); err != nil {
		t.Fatal(err)
	}
	if _, _, err := s.OpenRoundAudio(ctx, users[0], current); !errors.Is(err, ErrRoundUnavailable) {
		t.Fatalf("old round audio=%v", err)
	}
}

func TestGuessRollbackWhenNextRoundCannotActivate(t *testing.T) {
	s, users, id, _ := activeBattle(t, 2)
	ctx := t.Context()
	roundID := roundIDFor(t, s, ctx, users[0], id)
	if _, err := s.SubmitGuess(ctx, users[0], roundID, "Guest selection", 1); err != nil {
		t.Fatal(err)
	}
	execSQL(t, s, ctx, `UPDATE rounds SET status='GUESSING' WHERE battle_id=$1 AND round_number=2`, id)
	if _, err := s.SubmitGuess(ctx, users[1], roundID, "Host selection", 1); err == nil {
		t.Fatal("guess advanced an inconsistent battle")
	}
	var guesses int32
	var finished bool
	if err := s.pool.QueryRow(ctx, `SELECT guest_finished,(SELECT count(*)::integer FROM guesses WHERE round_id=$1 AND user_id=$2) FROM rounds WHERE id=$1`, roundID, users[1]).Scan(&finished, &guesses); err != nil {
		t.Fatal(err)
	}
	if finished || guesses != 0 {
		t.Fatalf("failed transaction persisted: finished=%t guesses=%d", finished, guesses)
	}
	execSQL(t, s, ctx, `UPDATE rounds SET status='WAITING' WHERE battle_id=$1 AND round_number=2`, id)
	if _, err := s.SubmitGuess(ctx, users[1], roundID, "Host selection", 1); err != nil {
		t.Fatalf("retry after rollback=%v", err)
	}
}

func TestRoundAudioRejectsMissingAndUnsafeFiles(t *testing.T) {
	s, users, id, root := activeBattle(t, 1)
	ctx := t.Context()
	roundID := roundIDFor(t, s, ctx, users[0], id)
	outside := filepath.Join(t.TempDir(), "outside.mp3")
	if err := os.WriteFile(outside, []byte("private"), 0600); err != nil {
		t.Fatal(err)
	}
	for _, path := range []string{filepath.Join(root, "songs", "missing.mp3"), outside} {
		execSQL(t, s, ctx, `UPDATE songs SET drums_path=$2 WHERE id=(SELECT guest_song_id FROM rounds WHERE id=$1)`, roundID, path)
		file, _, err := s.OpenRoundAudio(ctx, users[0], roundID)
		if file != nil {
			_ = file.Close()
			t.Fatal("opened unavailable audio")
		}
		if !errors.Is(err, ErrRoundAudioUnavailable) {
			t.Fatalf("audio error=%v", err)
		}
	}
	execSQL(t, s, ctx, `UPDATE songs SET status='PROCESSING' WHERE id=(SELECT guest_song_id FROM rounds WHERE id=$1)`, roundID)
	if _, _, err := s.OpenRoundAudio(ctx, users[0], roundID); !errors.Is(err, ErrRoundAudioUnavailable) {
		t.Fatalf("not-ready audio error=%v", err)
	}
	if _, err := s.SubmitGuess(ctx, users[0], roundID, "anything", 1); !errors.Is(err, ErrRoundAudioUnavailable) {
		t.Fatalf("not-ready guess error=%v", err)
	}
}

func guessRows(t *testing.T, s *Service, roundID, user pgtype.UUID) int32 {
	t.Helper()
	var n int32
	if err := s.pool.QueryRow(t.Context(), `SELECT count(*)::integer FROM guesses WHERE round_id=$1 AND user_id=$2`, roundID, user).Scan(&n); err != nil {
		t.Fatal(err)
	}
	return n
}

func TestGuessRejectsCorruptRounds(t *testing.T) {
	for _, c := range []struct{ name, corrupt, want string }{
		{"missing round", `DELETE FROM rounds WHERE battle_id=$1 AND round_number=2`, "battle has an incomplete round set"},
		{"deleted target", `UPDATE rounds SET guest_song_id=NULL, deleted_guest_title='Gone' WHERE battle_id=$1 AND round_number=1`, "round has inconsistent player progress"},
	} {
		t.Run(c.name, func(t *testing.T) {
			s, users, id, _ := activeBattle(t, 2)
			ctx := t.Context()
			roundID := roundIDFor(t, s, ctx, users[0], id)
			execSQL(t, s, ctx, c.corrupt, id)
			if _, err := s.SubmitGuess(ctx, users[0], roundID, "Guest selection", 1); err == nil || err.Error() != c.want {
				t.Fatalf("guess=%v, want %q", err, c.want)
			}
			if n := guessRows(t, s, roundID, users[0]); n != 0 {
				t.Fatalf("rejected guess persisted %d rows", n)
			}
		})
	}
}

func TestFinalRoundRejectsIncompleteScores(t *testing.T) {
	for _, timeout := range []bool{false, true} {
		t.Run(map[bool]string{false: "guess", true: "timeout"}[timeout], func(t *testing.T) {
			s, users, id, _ := activeBattle(t, 2)
			ctx := t.Context()
			first := roundIDFor(t, s, ctx, users[0], id)
			for i, title := range []string{"Guest selection", "Host selection"} {
				if _, err := s.SubmitGuess(ctx, users[i], first, title, 1); err != nil {
					t.Fatal(err)
				}
			}
			final := roundIDFor(t, s, ctx, users[0], id)
			if _, err := s.SubmitGuess(ctx, users[0], final, "Guest selection", 1); err != nil {
				t.Fatal(err)
			}
			var err error
			if timeout {
				execSQL(t, s, ctx, `WITH d AS (DELETE FROM rounds WHERE battle_id=$1 AND round_number=1), b AS (UPDATE battles SET guess_seconds=15 WHERE id=$1)
					UPDATE rounds SET guest_stage_started_at=now()-interval '70 seconds' WHERE battle_id=$1 AND round_number=2`, id)
				_, err = s.ExpireStages(ctx)
			} else {
				execSQL(t, s, ctx, `UPDATE rounds SET status='GUESSING' WHERE battle_id=$1 AND round_number=1`, id)
				_, err = s.SubmitGuess(ctx, users[1], final, "Host selection", 1)
			}
			if err == nil || !strings.HasSuffix(err.Error(), "battle has incomplete final scores") {
				t.Fatalf("finish=%v, want incomplete final scores", err)
			}
			if n := guessRows(t, s, final, users[1]); n != 0 || readEnding(t, s, ctx, id).status != "ONGOING" {
				t.Fatalf("failed finish persisted: guesses=%d ending=%+v", n, readEnding(t, s, ctx, id))
			}
		})
	}
}
