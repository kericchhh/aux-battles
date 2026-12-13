package battle

import (
	"context"
	"errors"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgtype"
)

func timedBattle(t *testing.T, rounds int32, hostAgo, guestAgo time.Duration) (*Service, context.Context, []pgtype.UUID, pgtype.UUID) {
	t.Helper()
	s, users, id, _ := activeBattle(t, rounds)
	ctx := t.Context()
	execSQL(t, s, ctx, `UPDATE battles SET guess_seconds = 15 WHERE id = $1`, id)
	execSQL(t, s, ctx, `UPDATE rounds SET host_stage_started_at = now() - make_interval(secs => $2),
		guest_stage_started_at = now() - make_interval(secs => $3) WHERE battle_id = $1 AND status = 'GUESSING'`,
		id, hostAgo.Seconds(), guestAgo.Seconds())
	return s, ctx, users, id
}

func roundFor(t *testing.T, s *Service, ctx context.Context, user, id pgtype.UUID) RoundView {
	t.Helper()
	view := viewFor(t, s, ctx, user, id)
	if view.Round == nil {
		t.Fatalf("no active round: %+v", view)
	}
	return *view.Round
}

func TestTimeoutCountsAsWrongGuess(t *testing.T) {
	s, ctx, users, id := timedBattle(t, 1, 17*time.Second, 0)
	before := roundFor(t, s, ctx, users[0], id)
	if before.StageEndsAt == nil {
		t.Fatal("timed round has no deadline")
	}
	expired, err := s.ExpireStages(ctx)
	if err != nil || expired != 1 {
		t.Fatalf("expired=%d err=%v", expired, err)
	}
	host := roundFor(t, s, ctx, users[0], id)
	if host.MyGuesses != 1 || host.MyStage != "BASS" || host.MyFinished || host.StageEndsAt == nil ||
		!host.StageEndsAt.Equal(before.StageEndsAt.Add(15*time.Second)) {
		t.Fatalf("host after timeout = %+v, before = %+v", host, before)
	}
	if guest := roundFor(t, s, ctx, users[1], id); guest.MyGuesses != 0 || guest.MyStage != "DRUM" {
		t.Fatalf("guest changed: %+v", guest)
	}
	var guess string
	var correct, timedOut bool
	var points int32
	if err := s.pool.QueryRow(ctx, `SELECT guess, correct, timed_out, points_awarded FROM guesses g
		JOIN rounds r ON r.id = g.round_id WHERE r.battle_id = $1 AND g.user_id = $2`, id, users[0]).Scan(&guess, &correct, &timedOut, &points); err != nil {
		t.Fatal(err)
	}
	if guess != "" || correct || !timedOut || points != 0 {
		t.Fatalf("recorded timeout guess=%q correct=%t timedOut=%t points=%d", guess, correct, timedOut, points)
	}
	if expired, err := s.ExpireStages(ctx); err != nil || expired != 0 {
		t.Fatalf("second sweep expired=%d err=%v", expired, err)
	}
}

func TestTimeoutsCatchUpMissedStems(t *testing.T) {
	s, ctx, users, id := timedBattle(t, 1, 40*time.Second, 0)
	if expired, err := s.ExpireStages(ctx); err != nil || expired != 2 {
		t.Fatalf("expired=%d err=%v", expired, err)
	}
	host := roundFor(t, s, ctx, users[0], id)
	if host.MyGuesses != 2 || host.MyStage != "MELODY" || host.StageEndsAt == nil {
		t.Fatalf("host after catch-up = %+v", host)
	}
	if remaining := time.Until(*host.StageEndsAt); remaining <= 0 || remaining > 6*time.Second {
		t.Fatalf("melody deadline in %v, want about 5s", remaining)
	}
}

func TestTimeoutsFinishRoundAfterOpponentGuessed(t *testing.T) {
	for _, rounds := range []int32{1, 2} {
		s, ctx, users, id := timedBattle(t, rounds, 0, 70*time.Second)
		if _, err := s.SubmitGuess(ctx, users[0], roundIDFor(t, s, ctx, users[0], id), "Guest selection", 1); err != nil {
			t.Fatal(err)
		}
		if expired, err := s.ExpireStages(ctx); err != nil || expired != 4 {
			t.Fatalf("rounds=%d: expired=%d err=%v", rounds, expired, err)
		}
		view := viewFor(t, s, ctx, users[0], id)
		if rounds == 1 {
			if view.Status != "FINISHED" || view.EndReason == nil || *view.EndReason != "COMPLETED" || view.Outcome == nil || *view.Outcome != "WIN" || view.MyScore != 100 {
				t.Fatalf("finished view = %+v", view)
			}
			continue
		}
		if view.Status != "ONGOING" || view.CurrentRound != 2 || view.Round == nil || view.Round.MyGuesses != 0 || view.Round.StageEndsAt == nil {
			t.Fatalf("view after timed out round = %+v", view)
		}
		if remaining := view.Round.StageEndsAt.Sub(view.ServerTime); remaining < 13*time.Second || remaining > 15*time.Second {
			t.Fatalf("next round deadline in %v, want a fresh 15s", remaining)
		}
		if len(view.CompletedRounds) != 1 || view.CompletedRounds[0].MyPoints != 100 || view.CompletedRounds[0].OpponentPoints != 0 {
			t.Fatalf("completed rounds = %+v", view.CompletedRounds)
		}
	}
}

func TestIdleTimedRoundCancelsBattle(t *testing.T) {
	s, ctx, users, id := timedBattle(t, 2, 70*time.Second, 70*time.Second)
	if expired, err := s.ExpireStages(ctx); err != nil || expired != 8 {
		t.Fatalf("expired=%d err=%v", expired, err)
	}
	view := viewFor(t, s, ctx, users[0], id)
	if view.Status != "CANCELLED" || view.EndReason == nil || *view.EndReason != "TIMEOUT" || view.Outcome != nil || view.Round != nil {
		t.Fatalf("idle battle view = %+v", view)
	}
	for _, user := range users[:2] {
		if stats, err := s.Stats(ctx, user); err != nil || stats != (Stats{}) {
			t.Fatalf("stats after idle battle = %+v, %v", stats, err)
		}
	}
	if _, err := s.SubmitGuess(ctx, users[0], firstRoundID(t, s, ctx, id), "Guest selection", 1); !errors.Is(err, ErrTimeExpired) {
		t.Fatalf("guess after idle cancellation err = %v", err)
	}
}

func firstRoundID(t *testing.T, s *Service, ctx context.Context, battleID pgtype.UUID) pgtype.UUID {
	t.Helper()
	var id pgtype.UUID
	if err := s.pool.QueryRow(ctx, `SELECT id FROM rounds WHERE battle_id = $1 AND round_number = 1`, battleID).Scan(&id); err != nil {
		t.Fatal(err)
	}
	return id
}

func TestGuessAfterSweptTimeoutReportsExpiredTime(t *testing.T) {
	s, ctx, users, id := timedBattle(t, 1, 17*time.Second, 70*time.Second)
	roundID := roundIDFor(t, s, ctx, users[0], id)
	if _, err := s.SubmitGuess(ctx, users[1], roundID, "wrong answer", 1); !errors.Is(err, ErrTimeExpired) {
		t.Fatalf("guest late guess err = %v", err)
	}
	if expired, err := s.ExpireStages(ctx); err != nil || expired != 1 {
		t.Fatalf("expired=%d err=%v", expired, err)
	}
	if _, err := s.SubmitGuess(ctx, users[0], roundID, "Guest selection", 1); !errors.Is(err, ErrTimeExpired) {
		t.Fatalf("host guess after sweep err = %v", err)
	}
	if _, err := s.SubmitGuess(ctx, users[1], roundID, "Host selection", 4); !errors.Is(err, ErrTimeExpired) {
		t.Fatalf("guest guess after round timed out err = %v", err)
	}
	if _, err := s.SubmitGuess(ctx, users[0], roundID, "Guest selection", 3); !errors.Is(err, ErrStaleGuess) {
		t.Fatalf("future guess err = %v", err)
	}
}

func TestBrokenBattleDoesNotBlockOtherTimeouts(t *testing.T) {
	s, ctx, users, broken := timedBattle(t, 1, 80*time.Second, 0)
	execSQL(t, s, ctx, `UPDATE rounds SET host_stage = 'MELODY' WHERE battle_id = $1`, broken)
	_, otherCtx, otherUsers, healthy := timedBattle(t, 1, 17*time.Second, 0)
	expired, err := s.ExpireStages(ctx)
	if err == nil || !strings.Contains(err.Error(), broken.String()) {
		t.Fatalf("sweep error = %v", err)
	}
	if expired != 1 {
		t.Fatalf("expired %d stages, want the healthy battle's 1", expired)
	}
	if r := roundFor(t, s, otherCtx, otherUsers[0], healthy); r.MyGuesses != 1 {
		t.Fatalf("healthy battle guesses = %d", r.MyGuesses)
	}
	if r := roundFor(t, s, ctx, users[0], broken); r.MyGuesses != 0 {
		t.Fatalf("broken battle changed: %+v", r)
	}
}

func TestGuessWithinGraceIsNotSwept(t *testing.T) {
	s, ctx, users, id := timedBattle(t, 1, 15*time.Second+300*time.Millisecond, 0)
	roundID := roundIDFor(t, s, ctx, users[0], id)
	var wg sync.WaitGroup
	var result GuessResult
	var guessErr, sweepErr error
	var expired int
	wg.Go(func() { result, guessErr = s.SubmitGuess(ctx, users[0], roundID, "Guest selection", 1) })
	wg.Go(func() { expired, sweepErr = s.ExpireStages(ctx) })
	wg.Wait()
	if guessErr != nil || sweepErr != nil || !result.Correct || result.PointsAwarded != 100 || expired != 0 {
		t.Fatalf("guess=%+v err=%v; sweep expired=%d err=%v", result, guessErr, expired, sweepErr)
	}
}

func TestLateGuessIsRejectedAfterRecordingTimeout(t *testing.T) {
	s, ctx, users, id := timedBattle(t, 1, 17*time.Second, 0)
	roundID := roundIDFor(t, s, ctx, users[0], id)
	if _, err := s.SubmitGuess(ctx, users[0], roundID, "Guest selection", 1); !errors.Is(err, ErrTimeExpired) {
		t.Fatalf("late guess err = %v", err)
	}
	if host := roundFor(t, s, ctx, users[0], id); host.MyGuesses != 1 || host.MyStage != "BASS" {
		t.Fatalf("host after late guess = %+v", host)
	}
	result, err := s.SubmitGuess(ctx, users[0], roundID, "Guest selection", 2)
	if err != nil || !result.Correct || result.PointsAwarded != 75 {
		t.Fatalf("bass guess = %+v, %v", result, err)
	}
}

func TestGuessResetsStemClock(t *testing.T) {
	s, ctx, users, id := timedBattle(t, 1, 10*time.Second, 0)
	if _, err := s.SubmitGuess(ctx, users[0], roundIDFor(t, s, ctx, users[0], id), "wrong answer", 1); err != nil {
		t.Fatal(err)
	}
	host := roundFor(t, s, ctx, users[0], id)
	if host.StageEndsAt == nil {
		t.Fatal("no deadline after wrong guess")
	}
	if remaining := time.Until(*host.StageEndsAt); remaining < 13*time.Second || remaining > 15*time.Second {
		t.Fatalf("bass deadline in %v, want a fresh 15s", remaining)
	}
}

func TestConcurrentStageSweepsExpireOnce(t *testing.T) {
	s, ctx, users, id := timedBattle(t, 1, 17*time.Second, 17*time.Second)
	var wg sync.WaitGroup
	totals := make([]int, 4)
	errs := make([]error, 4)
	for i := range totals {
		wg.Go(func() { totals[i], errs[i] = s.ExpireStages(ctx) })
	}
	wg.Wait()
	sum := 0
	for i, n := range totals {
		if errs[i] != nil {
			t.Fatal(errs[i])
		}
		sum += n
	}
	if sum != 2 {
		t.Fatalf("concurrent sweeps expired %d stages, want 2", sum)
	}
	for _, user := range users[:2] {
		if r := roundFor(t, s, ctx, user, id); r.MyGuesses != 1 {
			t.Fatalf("guesses = %d, want 1", r.MyGuesses)
		}
	}
}

func TestUntimedBattleNeverExpires(t *testing.T) {
	s, users, id, _ := activeBattle(t, 1)
	ctx := t.Context()
	execSQL(t, s, ctx, `UPDATE rounds SET host_stage_started_at = now() - interval '1 hour' WHERE battle_id = $1`, id)
	if expired, err := s.ExpireStages(ctx); err != nil || expired != 0 {
		t.Fatalf("expired=%d err=%v", expired, err)
	}
	view := viewFor(t, s, ctx, users[0], id)
	if view.GuessSeconds != nil || view.Round == nil || view.Round.StageEndsAt != nil {
		t.Fatalf("untimed view = %+v", view)
	}
}

func TestStatsCountOnlyFinishedBattles(t *testing.T) {
	s, users, id, _ := activeBattle(t, 1)
	ctx := t.Context()
	roundID := roundIDFor(t, s, ctx, users[0], id)
	if _, err := s.SubmitGuess(ctx, users[0], roundID, "Guest selection", 1); err != nil {
		t.Fatal(err)
	}
	for number := int32(1); number <= 4; number++ {
		if _, err := s.SubmitGuess(ctx, users[1], roundID, "wrong answer", number); err != nil {
			t.Fatal(err)
		}
	}
	cancelled, err := s.Create(ctx, users[0], 1, 0)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.Forfeit(ctx, users[0], cancelled); err != nil {
		t.Fatal(err)
	}
	host, err := s.Stats(ctx, users[0])
	if err != nil {
		t.Fatal(err)
	}
	if host != (Stats{Played: 1, Wins: 1, BestScore: 100, AverageScore: 100}) {
		t.Fatalf("host stats = %+v", host)
	}
	guest, err := s.Stats(ctx, users[1])
	if err != nil {
		t.Fatal(err)
	}
	if guest != (Stats{Played: 1, Losses: 1}) {
		t.Fatalf("guest stats = %+v", guest)
	}
	draw, drawUsers, drawID, _ := activeBattle(t, 1)
	drawRound := roundIDFor(t, draw, ctx, drawUsers[0], drawID)
	if _, err := draw.SubmitGuess(ctx, drawUsers[0], drawRound, "Guest selection", 1); err != nil {
		t.Fatal(err)
	}
	if _, err := draw.SubmitGuess(ctx, drawUsers[1], drawRound, "Host selection", 1); err != nil {
		t.Fatal(err)
	}
	if stats, err := draw.Stats(ctx, drawUsers[1]); err != nil || stats != (Stats{Played: 1, Draws: 1, BestScore: 100, AverageScore: 100}) {
		t.Fatalf("draw stats = %+v, %v", stats, err)
	}
	if none, err := s.Stats(ctx, users[2]); err != nil || none != (Stats{}) {
		t.Fatalf("stats without battles = %+v, %v", none, err)
	}
}

func TestSweepUsesEachPlayersGuessCount(t *testing.T) {
	s, ctx, users, id := timedBattle(t, 1, 0, 0)
	round := firstRoundID(t, s, ctx, id)
	for i, prior := range []int32{1, 2} {
		for n := int32(1); n <= prior; n++ {
			if _, err := s.SubmitGuess(ctx, users[i], round, "wrong", n); err != nil {
				t.Fatal(err)
			}
		}
	}
	execSQL(t, s, ctx, `UPDATE rounds SET host_stage_started_at = now() - interval '17 seconds',
		guest_stage_started_at = now() - interval '17 seconds' WHERE id = $1`, round)
	if expired, err := s.ExpireStages(ctx); err != nil || expired != 2 {
		t.Fatalf("expired=%d err=%v", expired, err)
	}
	for i, stage := range []Stage{"MELODY", "FULL"} {
		var numbers []int32
		if err := s.pool.QueryRow(ctx, `SELECT array_agg(number) FROM guesses
			WHERE round_id = $1 AND user_id = $2 AND timed_out`, round, users[i]).Scan(&numbers); err != nil {
			t.Fatal(err)
		}
		r := roundFor(t, s, ctx, users[i], id)
		want := int32(i + 2)
		if len(numbers) != 1 || numbers[0] != want || r.MyGuesses != want || r.MyStage != stage {
			t.Fatalf("player %d: timeouts=%v guesses=%d stage=%s, want [%d] %d %s", i, numbers, r.MyGuesses, r.MyStage, want, want, stage)
		}
	}
}

func TestSweepDoesNotWaitForAnswerSong(t *testing.T) {
	s, ctx, _, id := timedBattle(t, 1, 17*time.Second, 0)
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = tx.Rollback(ctx) }()
	var song pgtype.UUID
	if err := tx.QueryRow(ctx, `SELECT id FROM songs WHERE id =
		(SELECT guest_song_id FROM rounds WHERE battle_id = $1) FOR UPDATE`, id).Scan(&song); err != nil {
		t.Fatal(err)
	}
	sweep, cancel := context.WithTimeout(ctx, 2*time.Second)
	defer cancel()
	if expired, err := s.ExpireStages(sweep); err != nil || expired != 1 {
		t.Fatalf("sweep with answer song locked: expired=%d err=%v", expired, err)
	}
}
