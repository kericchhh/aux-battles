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
	maxGuesses    = int32(len(roundStages))
	maxGuessRunes = 255
)

type GuessResult struct {
	BattleID       string  `json:"battleId"`
	RoundID        string  `json:"roundId"`
	Number         int32   `json:"number"`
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

func (s *Service) SubmitGuess(ctx context.Context, userID, roundID pgtype.UUID, guess string, expectedGuess int32) (GuessResult, error) {
	guess = strings.TrimSpace(guess)
	if !validGuess(userID, roundID, guess, expectedGuess) {
		return GuessResult{}, invalidInput("provide a song title and an expectedGuess between 1 and 4")
	}
	var result GuessResult
	timeExpired := false
	err := pgx.BeginFunc(ctx, s.pool, func(tx pgx.Tx) error {
		var err error
		result, timeExpired, err = submitGuess(ctx, dbgen.New(tx), userID, roundID, guess, expectedGuess)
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

func validGuess(userID, roundID pgtype.UUID, guess string, expectedGuess int32) bool {
	return userID.Valid && roundID.Valid && expectedGuess >= 1 && expectedGuess <= maxGuesses &&
		utf8.RuneCountInString(guess) <= maxGuessRunes && normalizeTitle(guess) != ""
}

func submitGuess(ctx context.Context, q *dbgen.Queries, userID, roundID pgtype.UUID, guess string, expectedGuess int32) (GuessResult, bool, error) {
	row, err := lockGuess(ctx, q, dbgen.LockGuessParams{RoundID: roundID, UserID: userID, Number: expectedGuess})
	if err != nil {
		return GuessResult{}, false, err
	}
	isHost := row.Battle.HostID == userID
	if !roundOpenFor(row.Battle, row.Round, isHost) {
		return GuessResult{}, false, rejectGuess(row, ErrRoundUnavailable)
	}
	expired, _, err := expireStages(ctx, q, row.Battle, &row.Round, row.Now.Time, row.Guesses, isHost)
	if err != nil || expired > 0 {
		return GuessResult{}, expired > 0, err
	}
	number := row.Guesses + 1
	if number > maxGuesses || expectedGuess != number {
		return GuessResult{}, false, rejectGuess(row, ErrStaleGuess)
	}
	a, err := scoreGuess(row, number, guess)
	if err != nil {
		return GuessResult{}, false, err
	}
	result, _, err := recordGuess(ctx, q, row.Battle, row.Round, isHost, a, row.Now.Time)
	return result, false, err
}

func scoreGuess(row dbgen.LockGuessRow, number int32, guess string) (guessInput, error) {
	switch {
	case !row.HasTarget:
		return guessInput{}, errors.New("round has inconsistent player progress")
	case !row.HasAnswer:
		return guessInput{}, ErrRoundAudioUnavailable
	case row.Rounds != row.Battle.RoundCount:
		return guessInput{}, errors.New("battle has an incomplete round set")
	}
	a := guessInput{number: number, guess: guess, correct: matchesTitle(guess, row.Answer)}
	if a.correct {
		a.streakBonus = row.Streak * 10
	}
	return a, nil
}

func lockGuess(ctx context.Context, q *dbgen.Queries, params dbgen.LockGuessParams) (dbgen.LockGuessRow, error) {
	if err := q.LockGuessBattle(ctx, dbgen.LockGuessBattleParams{RoundID: params.RoundID, UserID: params.UserID}); err != nil {
		return dbgen.LockGuessRow{}, fmt.Errorf("lock battle for guess: %w", err)
	}
	row, err := q.LockGuess(ctx, params)
	if errors.Is(err, pgx.ErrNoRows) {
		return row, ErrNotFound
	}
	if err != nil {
		return row, fmt.Errorf("lock guess round: %w", err)
	}
	return row, nil
}

func roundOpenFor(b dbgen.Battle, r dbgen.Round, isHost bool) bool {
	return b.Status == "ONGOING" && r.Status == "GUESSING" && r.RoundNumber == b.CurrentRound && !playerSide(r, isHost).finished
}

func rejectGuess(row dbgen.LockGuessRow, reason error) error {
	if row.NumberTimedOut {
		return ErrTimeExpired
	}
	return reason
}

type side struct {
	stage     string
	finished  bool
	startedAt pgtype.Timestamptz
}

func playerSide(r dbgen.Round, isHost bool) side {
	if isHost {
		return side{r.HostStage, r.HostFinished, r.HostStageStartedAt}
	}
	return side{r.GuestStage, r.GuestFinished, r.GuestStageStartedAt}
}

type guessInput struct {
	number      int32
	guess       string
	correct     bool
	timedOut    bool
	streakBonus int32
}

func recordGuess(ctx context.Context, q *dbgen.Queries, b dbgen.Battle, r dbgen.Round, isHost bool, a guessInput, nextStageStart time.Time) (GuessResult, dbgen.Round, error) {
	stage := playerSide(r, isHost).stage
	if Stage(stage) != roundStages[a.number-1].name {
		return GuessResult{}, r, errors.New("round has inconsistent player progress")
	}
	userID, _ := sides(isHost, b.HostID, b.GuestID)
	result := guessResult(b, r, a, Stage(stage))
	updated, err := q.RecordGuess(ctx, dbgen.RecordGuessParams{RoundID: r.ID, BattleID: b.ID, UserID: userID, IsHost: isHost,
		Number: a.number, Guess: a.guess, Correct: a.correct, TimedOut: a.timedOut, Points: result.PointsAwarded,
		Stage: string(result.Stage), Finished: result.PlayerFinished, StageStartedAt: pgtype.Timestamptz{Time: nextStageStart, Valid: true}})
	if err != nil {
		return GuessResult{}, r, fmt.Errorf("save round guess: %w", err)
	}
	result.RoundFinished = updated.HostFinished && updated.GuestFinished
	if result.RoundFinished {
		finished, err := q.FinishRound(ctx, dbgen.FinishRoundParams{RoundID: r.ID, TimedOut: a.timedOut})
		if err != nil {
			return GuessResult{}, r, fmt.Errorf("finish round: %w", err)
		}
		if !finished.ScoresComplete {
			return GuessResult{}, r, errors.New("battle has incomplete final scores")
		}
		result.BattleStatus = Status(finished.Status)
	}
	return result, updated, nil
}

func guessResult(b dbgen.Battle, r dbgen.Round, a guessInput, stage Stage) GuessResult {
	result := GuessResult{BattleID: b.ID.String(), RoundID: r.ID.String(), Number: a.number, Correct: a.correct,
		Result: VerdictIncorrect, Stage: stage, BattleStatus: Status(b.Status), PlayerFinished: a.correct || a.number == maxGuesses}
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

func sides[T any](isHost bool, host, guest T) (mine, theirs T) {
	if isHost {
		return host, guest
	}
	return guest, host
}
