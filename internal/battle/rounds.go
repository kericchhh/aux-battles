package battle

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/kericchhh/aux-battles/internal/dbgen"
)

var roundStages = [...]struct {
	name   Stage
	points int32
}{{StageDrum, 100}, {StageBass, 75}, {StageMelody, 50}, {StageFull, 20}}

const (
	maxAttempts   = int32(len(roundStages))
	maxGuessRunes = 255
)

type GuessResult struct {
	BattleID       string  `json:"battleId"`
	RoundID        string  `json:"roundId"`
	Attempt        int32   `json:"attempt"`
	Correct        bool    `json:"correct"`
	Result         Verdict `json:"result"`
	BasePoints     int32   `json:"basePoints"`
	StreakBonus    int32   `json:"streakBonus"`
	PointsAwarded  int32   `json:"pointsAwarded"`
	Stage          Stage   `json:"stage"`
	PlayerFinished bool    `json:"playerFinished"`
	RoundFinished  bool    `json:"roundFinished"`
	BattleStatus   Status  `json:"battleStatus"`
}

func (l *Lobby) SubmitGuess(ctx context.Context, userID, roundID pgtype.UUID, guess string, expectedAttempt int32) (GuessResult, error) {
	guess = strings.TrimSpace(guess)
	if !validGuess(userID, roundID, guess, expectedAttempt) {
		return GuessResult{}, invalidInput("provide a song title and an expectedAttempt between 1 and 4")
	}
	var result GuessResult
	timeExpired := false
	err := pgx.BeginFunc(ctx, l.pool, func(tx pgx.Tx) error {
		var err error
		result, timeExpired, err = submitGuess(ctx, dbgen.New(tx), userID, roundID, guess, expectedAttempt)
		return err
	})
	if err == nil && timeExpired {
		err = ErrTimeExpired
	}
	if err != nil {
		return GuessResult{}, err
	}
	return result, nil
}

func validGuess(userID, roundID pgtype.UUID, guess string, expectedAttempt int32) bool {
	return userID.Valid && roundID.Valid && expectedAttempt >= 1 && expectedAttempt <= maxAttempts &&
		utf8.RuneCountInString(guess) <= maxGuessRunes && normalizeTitle(guess) != ""
}

func submitGuess(ctx context.Context, q *dbgen.Queries, userID, roundID pgtype.UUID, guess string, expectedAttempt int32) (GuessResult, bool, error) {
	b, r, err := lockGuessRound(ctx, q, userID, roundID)
	if err != nil {
		return GuessResult{}, false, err
	}
	isHost := b.HostID == userID
	if !roundOpenFor(b, r, isHost) {
		return GuessResult{}, false, rejectAttempt(ctx, q, roundID, userID, expectedAttempt, ErrRoundUnavailable)
	}
	now, err := q.CurrentTime(ctx)
	if err != nil {
		return GuessResult{}, false, fmt.Errorf("read database time: %w", err)
	}
	expired, _, err := expireStages(ctx, q, b, r, isHost, now.Time)
	if err != nil || expired > 0 {
		return GuessResult{}, expired > 0, err
	}
	attempt, err := nextAttempt(ctx, q, roundID, userID, expectedAttempt)
	if err != nil {
		return GuessResult{}, false, err
	}
	a, err := scoreGuess(ctx, q, b, r, userID, attempt, guess)
	if err != nil {
		return GuessResult{}, false, err
	}
	if err := touchBattle(ctx, q, b.ID); err != nil {
		return GuessResult{}, false, err
	}
	result, _, err := recordAttempt(ctx, q, b, r, isHost, a, now.Time)
	return result, false, err
}

func roundOpenFor(b dbgen.Battle, r dbgen.Round, isHost bool) bool {
	return b.Status == "ONGOING" && r.Status == "GUESSING" && r.RoundNumber == b.CurrentRound && !playerSide(r, isHost).finished
}

func lockGuessRound(ctx context.Context, q *dbgen.Queries, userID, roundID pgtype.UUID) (dbgen.Battle, dbgen.Round, error) {
	b, err := q.LockRoundBattleForParticipant(ctx, dbgen.LockRoundBattleForParticipantParams{RoundID: roundID, UserID: userID})
	if errors.Is(err, pgx.ErrNoRows) {
		return b, dbgen.Round{}, ErrNotFound
	}
	if err != nil {
		return b, dbgen.Round{}, fmt.Errorf("lock battle for guess: %w", err)
	}
	r, err := q.LockRoundForBattle(ctx, dbgen.LockRoundForBattleParams{ID: roundID, BattleID: b.ID})
	if errors.Is(err, pgx.ErrNoRows) {
		return b, r, ErrNotFound
	}
	if err != nil {
		return b, r, fmt.Errorf("lock guess round: %w", err)
	}
	return b, r, nil
}

func nextAttempt(ctx context.Context, q *dbgen.Queries, roundID, userID pgtype.UUID, expectedAttempt int32) (int32, error) {
	attempts, err := q.CountRoundGuesses(ctx, dbgen.CountRoundGuessesParams{RoundID: roundID, UserID: userID})
	if err != nil {
		return 0, fmt.Errorf("count round guesses: %w", err)
	}
	attempt := attempts + 1
	if attempt > maxAttempts || expectedAttempt != attempt {
		return 0, rejectAttempt(ctx, q, roundID, userID, expectedAttempt, ErrStaleAttempt)
	}
	return attempt, nil
}

func scoreGuess(ctx context.Context, q *dbgen.Queries, b dbgen.Battle, r dbgen.Round, userID pgtype.UUID, attempt int32, guess string) (attemptInput, error) {
	isHost := b.HostID == userID
	targetID := playerSide(r, isHost).target
	if !targetID.Valid {
		return attemptInput{}, errors.New("round has inconsistent player progress")
	}
	title, err := q.GetRoundAnswer(ctx, targetID)
	if errors.Is(err, pgx.ErrNoRows) {
		return attemptInput{}, ErrRoundAudioUnavailable
	}
	if err != nil {
		return attemptInput{}, fmt.Errorf("read round answer: %w", err)
	}
	history, err := q.ListBattleRounds(ctx, dbgen.ListBattleRoundsParams{BattleID: b.ID, UserID: userID})
	if err != nil {
		return attemptInput{}, fmt.Errorf("read battle progress: %w", err)
	}
	if len(history) != int(b.RoundCount) {
		return attemptInput{}, errors.New("battle has an incomplete round set")
	}
	a := attemptInput{number: attempt, guess: guess, correct: matchesTitle(guess, title)}
	if a.correct {
		a.streakBonus = streakBonus(history, r.RoundNumber, isHost)
	}
	return a, nil
}

type side struct {
	stage     string
	finished  bool
	target    pgtype.UUID
	startedAt pgtype.Timestamptz
}

func playerSide(r dbgen.Round, isHost bool) side {
	if isHost {
		return side{r.HostStage, r.HostFinished, r.GuestSongID, r.HostStageStartedAt}
	}
	return side{r.GuestStage, r.GuestFinished, r.HostSongID, r.GuestStageStartedAt}
}

type attemptInput struct {
	number      int32
	guess       string
	correct     bool
	timedOut    bool
	streakBonus int32
}

func recordAttempt(ctx context.Context, q *dbgen.Queries, b dbgen.Battle, r dbgen.Round, isHost bool, a attemptInput, nextStageStart time.Time) (GuessResult, dbgen.Round, error) {
	stage := playerSide(r, isHost).stage
	if Stage(stage) != roundStages[a.number-1].name {
		return GuessResult{}, r, errors.New("round has inconsistent player progress")
	}
	userID, _ := sides(isHost, b.HostID, b.GuestID)
	result := attemptResult(b, r, a, Stage(stage))
	if err := one(q.InsertRoundGuess(ctx, dbgen.InsertRoundGuessParams{RoundID: r.ID, UserID: userID, Attempt: a.number, Guess: a.guess,
		Correct: a.correct, PointsAwarded: result.PointsAwarded, TimedOut: a.timedOut})); err != nil {
		return GuessResult{}, r, fmt.Errorf("save round guess: %w", err)
	}
	updated, err := q.UpdateRoundPlayerProgress(ctx, dbgen.UpdateRoundPlayerProgressParams{ID: r.ID, IsHost: isHost, Stage: string(result.Stage),
		Points: result.PointsAwarded, Finished: result.PlayerFinished, StageStartedAt: pgtype.Timestamptz{Time: nextStageStart, Valid: true}})
	if err != nil {
		return GuessResult{}, r, fmt.Errorf("save player progress: %w", err)
	}
	result.RoundFinished = updated.HostFinished && updated.GuestFinished
	if !result.RoundFinished {
		return result, updated, nil
	}
	result.BattleStatus, err = finishRound(ctx, q, b, r.ID, a)
	if err != nil {
		return GuessResult{}, r, err
	}
	return result, updated, nil
}

func attemptResult(b dbgen.Battle, r dbgen.Round, a attemptInput, stage Stage) GuessResult {
	result := GuessResult{BattleID: b.ID.String(), RoundID: r.ID.String(), Attempt: a.number, Correct: a.correct,
		Result: VerdictIncorrect, Stage: stage, BattleStatus: Status(b.Status), PlayerFinished: a.correct || a.number == maxAttempts}
	if a.timedOut {
		result.Result = VerdictTimedOut
	}
	if a.correct {
		result.Result = VerdictCorrect
		result.BasePoints = roundStages[a.number-1].points
		result.StreakBonus = a.streakBonus
		result.PointsAwarded = result.BasePoints + result.StreakBonus
	}
	if !result.PlayerFinished {
		result.Stage = roundStages[a.number].name
	}
	return result
}

func finishRound(ctx context.Context, q *dbgen.Queries, b dbgen.Battle, roundID pgtype.UUID, last attemptInput) (Status, error) {
	if err := one(q.FinishRound(ctx, roundID)); err != nil {
		return "", fmt.Errorf("finish round: %w", err)
	}
	abandoned, err := roundAbandoned(ctx, q, roundID, last)
	if err != nil {
		return "", err
	}
	if !abandoned {
		return advanceBattle(ctx, q, b)
	}
	if err := endBattle(ctx, q, dbgen.EndBattleParams{ID: b.ID, Status: "CANCELLED", EndReason: "TIMEOUT"}); err != nil {
		return "", err
	}
	return StatusCancelled, nil
}

func roundAbandoned(ctx context.Context, q *dbgen.Queries, roundID pgtype.UUID, last attemptInput) (bool, error) {
	if !last.timedOut {
		return false, nil
	}
	played, err := q.CountPlayedRoundGuesses(ctx, roundID)
	if err != nil {
		return false, fmt.Errorf("count played round guesses: %w", err)
	}
	return played == 0, nil
}

func rejectAttempt(ctx context.Context, q *dbgen.Queries, roundID, userID pgtype.UUID, attempt int32, reason error) error {
	timedOut, err := q.GuessTimedOut(ctx, dbgen.GuessTimedOutParams{RoundID: roundID, UserID: userID, Attempt: attempt})
	if err != nil {
		return fmt.Errorf("read timed out attempt: %w", err)
	}
	if timedOut {
		return ErrTimeExpired
	}
	return reason
}

func streakBonus(rounds []dbgen.ListBattleRoundsRow, current int32, isHost bool) int32 {
	var streak int32
	for i := len(rounds) - 1; i >= 0; i-- {
		r := rounds[i]
		if r.RoundNumber >= current {
			continue
		}
		points, _ := sides(isHost, r.HostPoints, r.GuestPoints)
		if r.Status != "FINISHED" || points == 0 {
			break
		}
		streak++
		if streak == 2 {
			break
		}
	}
	return streak * 10
}

func advanceBattle(ctx context.Context, q *dbgen.Queries, b dbgen.Battle) (Status, error) {
	if b.CurrentRound < b.RoundCount {
		if err := startNextRound(ctx, q, b); err != nil {
			return "", err
		}
		return StatusOngoing, nil
	}
	if err := finishBattle(ctx, q, b); err != nil {
		return "", err
	}
	return StatusFinished, nil
}

func startNextRound(ctx context.Context, q *dbgen.Queries, b dbgen.Battle) error {
	if err := one(q.ActivateRound(ctx, dbgen.ActivateRoundParams{BattleID: b.ID, RoundNumber: b.CurrentRound + 1})); err != nil {
		return fmt.Errorf("activate next round: %w", err)
	}
	if err := one(q.AdvanceBattle(ctx, dbgen.AdvanceBattleParams{ID: b.ID, CurrentRound: b.CurrentRound})); err != nil {
		return fmt.Errorf("advance battle: %w", err)
	}
	return nil
}

func finishBattle(ctx context.Context, q *dbgen.Queries, b dbgen.Battle) error {
	totals, err := q.GetBattleTotals(ctx, b.ID)
	if err != nil {
		return fmt.Errorf("read final scores: %w", err)
	}
	if totals.Rounds != b.RoundCount || totals.FinishedRounds != totals.Rounds || !b.GuestID.Valid {
		return errors.New("battle has incomplete final scores")
	}
	winner := battleWinner(b, totals)
	if err := one(q.FinishBattle(ctx, dbgen.FinishBattleParams{ID: b.ID, WinnerID: winner})); err != nil {
		return fmt.Errorf("finish battle: %w", err)
	}
	return nil
}

func battleWinner(b dbgen.Battle, totals dbgen.GetBattleTotalsRow) pgtype.UUID {
	switch {
	case totals.HostTotal > totals.GuestTotal:
		return b.HostID
	case totals.GuestTotal > totals.HostTotal:
		return b.GuestID
	}
	return pgtype.UUID{}
}

func touchBattle(ctx context.Context, q *dbgen.Queries, id pgtype.UUID) error {
	if err := one(q.TouchBattle(ctx, id)); err != nil {
		return fmt.Errorf("record battle activity: %w", err)
	}
	return nil
}

func one(count int64, err error) error {
	if err == nil && count != 1 {
		err = fmt.Errorf("affected %d rows, want 1", count)
	}
	return err
}

func sides[T any](isHost bool, host, guest T) (mine, theirs T) {
	if isHost {
		return host, guest
	}
	return guest, host
}
