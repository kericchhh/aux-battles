package battle

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/kericchhh/aux-battles/internal/dbgen"
)

type LineupResult struct {
	BattleID string       `json:"battleId"`
	Status   LineupStatus `json:"status"`
}

func (l *Lobby) SubmitLineup(ctx context.Context, userID, battleID pgtype.UUID, songIDs []pgtype.UUID) (LineupResult, error) {
	if err := validateLineupIDs(songIDs); err != nil {
		return LineupResult{}, err
	}
	var status LineupStatus
	err := pgx.BeginFunc(ctx, l.pool, func(tx pgx.Tx) error {
		var err error
		status, err = l.saveLineup(ctx, dbgen.New(tx), userID, battleID, songIDs)
		return err
	})
	if err != nil {
		return LineupResult{}, err
	}
	return LineupResult{BattleID: battleID.String(), Status: status}, nil
}

func validateLineupIDs(songIDs []pgtype.UUID) error {
	if len(songIDs) < 1 || len(songIDs) > MaxRounds {
		return invalidInput("choose between 1 and 7 songs")
	}
	seen := make(map[pgtype.UUID]bool, len(songIDs))
	for _, id := range songIDs {
		if !id.Valid {
			return invalidInput("invalid song ID")
		}
		if seen[id] {
			return invalidInput("each round must use a different song")
		}
		seen[id] = true
	}
	return nil
}

func (l *Lobby) saveLineup(ctx context.Context, q *dbgen.Queries, userID, battleID pgtype.UUID, songIDs []pgtype.UUID) (LineupStatus, error) {
	b, err := lockLineupBattle(ctx, q, userID, battleID, len(songIDs))
	if err != nil {
		return "", err
	}
	isHost := b.HostID == userID
	rounds, opponentReady, err := openLineupRounds(ctx, q, b, userID, isHost)
	if err != nil {
		return "", err
	}
	if err := l.checkLineupSongs(ctx, q, songIDs); err != nil {
		return "", err
	}
	if err := setLineupSongs(ctx, q, rounds, songIDs, isHost); err != nil {
		return "", err
	}
	if err := touchBattle(ctx, q, battleID); err != nil {
		return "", err
	}
	if !opponentReady {
		return LineupWaiting, nil
	}
	if err := one(q.ActivateFirstRound(ctx, battleID)); err != nil {
		return "", fmt.Errorf("activate first round: %w", err)
	}
	if err := one(q.StartBattle(ctx, battleID)); err != nil {
		return "", fmt.Errorf("start battle: %w", err)
	}
	return LineupStarted, nil
}

func lockLineupBattle(ctx context.Context, q *dbgen.Queries, userID, battleID pgtype.UUID, songCount int) (dbgen.Battle, error) {
	b, err := q.LockBattleForParticipant(ctx, dbgen.LockBattleForParticipantParams{ID: battleID, UserID: userID})
	if errors.Is(err, pgx.ErrNoRows) {
		return b, ErrNotFound
	}
	if err != nil {
		return b, fmt.Errorf("lock battle for lineup: %w", err)
	}
	if b.Status != "SELECTING" {
		return b, ErrLineupConflict
	}
	if songCount != int(b.RoundCount) {
		return b, invalidInput(fmt.Sprintf("choose exactly %d songs", b.RoundCount))
	}
	return b, nil
}

func openLineupRounds(ctx context.Context, q *dbgen.Queries, b dbgen.Battle, userID pgtype.UUID, isHost bool) ([]dbgen.ListBattleRoundsRow, bool, error) {
	rounds, err := q.ListBattleRounds(ctx, dbgen.ListBattleRoundsParams{BattleID: b.ID, UserID: userID})
	if err != nil {
		return nil, false, fmt.Errorf("read lineup rounds: %w", err)
	}
	if len(rounds) != int(b.RoundCount) {
		return nil, false, errors.New("battle has an incomplete round set")
	}
	ownCount, opponentCount, err := countLineupSongs(rounds, isHost)
	if err != nil {
		return nil, false, err
	}
	if ownCount == len(rounds) {
		return nil, false, ErrLineupConflict
	}
	if ownCount != 0 || (opponentCount != 0 && opponentCount != len(rounds)) {
		return nil, false, errors.New("battle contains a partially saved lineup")
	}
	return rounds, opponentCount == len(rounds), nil
}

func countLineupSongs(rounds []dbgen.ListBattleRoundsRow, isHost bool) (own, opponent int, err error) {
	for i, r := range rounds {
		if r.RoundNumber != int32(i+1) || r.Status != "WAITING" {
			return 0, 0, errors.New("battle has inconsistent lineup rounds")
		}
		mine, theirs := sides(isHost, r.HostSongID, r.GuestSongID)
		if mine.Valid {
			own++
		}
		if theirs.Valid {
			opponent++
		}
	}
	return own, opponent, nil
}

func setLineupSongs(ctx context.Context, q *dbgen.Queries, rounds []dbgen.ListBattleRoundsRow, songIDs []pgtype.UUID, isHost bool) error {
	for i, r := range rounds {
		if err := one(setRoundSong(ctx, q, r.ID, songIDs[i], isHost)); err != nil {
			return fmt.Errorf("save lineup song: %w", err)
		}
	}
	return nil
}

func setRoundSong(ctx context.Context, q *dbgen.Queries, roundID, songID pgtype.UUID, isHost bool) (int64, error) {
	if isHost {
		return q.SetHostRoundSong(ctx, dbgen.SetHostRoundSongParams{ID: roundID, SongID: songID})
	}
	return q.SetGuestRoundSong(ctx, dbgen.SetGuestRoundSongParams{ID: roundID, SongID: songID})
}

func (l *Lobby) checkLineupSongs(ctx context.Context, q *dbgen.Queries, songIDs []pgtype.UUID) error {
	songs, err := q.GetLineupSongs(ctx, songIDs)
	if err != nil {
		return fmt.Errorf("read selected songs: %w", err)
	}
	if len(songs) != len(songIDs) {
		return ErrSongNotFound
	}
	for _, song := range songs {
		if err := l.checkLineupSong(ctx, song); err != nil {
			return err
		}
	}
	return nil
}

func (l *Lobby) checkLineupSong(ctx context.Context, song dbgen.GetLineupSongsRow) error {
	if normalizeTitle(song.Title) == "" {
		return invalidInput("a selected song has an unmatchable title")
	}
	if song.Status != "READY" {
		return ErrSongNotReady
	}
	if err := ctx.Err(); err != nil {
		return err
	}
	for _, path := range []pgtype.Text{song.FullSongPath, song.DrumsPath, song.BassPath, song.MelodyPath, song.VocalsPath} {
		if err := l.checkSongAudio(song.ID, path); err != nil {
			return err
		}
	}
	return nil
}

func (l *Lobby) checkSongAudio(songID pgtype.UUID, path pgtype.Text) error {
	if !path.Valid || path.String == "" {
		return withCause(ErrAudioUnavailable, fmt.Errorf("song %s has an empty audio path", songID.String()))
	}
	file, _, err := l.media.OpenAudio(path.String)
	if err != nil {
		return withCause(ErrAudioUnavailable, fmt.Errorf("song %s: %w", songID.String(), err))
	}
	if err := file.Close(); err != nil {
		return fmt.Errorf("close selected song audio: %w", err)
	}
	return nil
}
