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

func (s *Service) SubmitLineup(ctx context.Context, userID, battleID pgtype.UUID, songIDs []pgtype.UUID) (LineupResult, error) {
	if err := validateLineupIDs(songIDs); err != nil {
		return LineupResult{}, err
	}
	var status LineupStatus
	err := pgx.BeginFunc(ctx, s.pool, func(tx pgx.Tx) error {
		var err error
		status, err = s.saveLineup(ctx, dbgen.New(tx), userID, battleID, songIDs)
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

func (s *Service) saveLineup(ctx context.Context, q *dbgen.Queries, userID, battleID pgtype.UUID, songIDs []pgtype.UUID) (LineupStatus, error) {
	b, err := lockLineupBattle(ctx, q, userID, battleID, len(songIDs))
	if err != nil {
		return "", err
	}
	isHost := b.HostID == userID
	rounds, err := q.LineupRounds(ctx, dbgen.LineupRoundsParams{BattleID: battleID, IsHost: isHost})
	if err != nil {
		return "", fmt.Errorf("read lineup rounds: %w", err)
	}
	if err := checkLineupRounds(rounds, b.RoundCount); err != nil {
		return "", err
	}
	if err := s.checkLineupSongs(ctx, q, songIDs); err != nil {
		return "", err
	}
	start := rounds.Opponent == rounds.Rounds
	saved, err := q.SaveLineup(ctx, dbgen.SaveLineupParams{BattleID: battleID, IsHost: isHost, SongIds: songIDs, Start: start})
	if err == nil && int(saved) != len(songIDs) {
		err = fmt.Errorf("saved %d songs, want %d", saved, len(songIDs))
	}
	if err != nil {
		return "", fmt.Errorf("save lineup: %w", err)
	}
	if start {
		return LineupStarted, nil
	}
	return LineupWaiting, nil
}

func lockLineupBattle(ctx context.Context, q *dbgen.Queries, userID, battleID pgtype.UUID, songCount int) (dbgen.Battle, error) {
	b, err := q.LockBattleForPlayer(ctx, dbgen.LockBattleForPlayerParams{ID: battleID, UserID: userID})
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

func checkLineupRounds(r dbgen.LineupRoundsRow, roundCount int32) error {
	switch {
	case r.Rounds != roundCount:
		return errors.New("battle has an incomplete round set")
	case !r.Ordered:
		return errors.New("battle has inconsistent lineup rounds")
	case r.Own == r.Rounds:
		return ErrLineupConflict
	case r.Own != 0 || (r.Opponent != 0 && r.Opponent != r.Rounds):
		return errors.New("battle contains a partially saved lineup")
	}
	return nil
}

func (s *Service) checkLineupSongs(ctx context.Context, q *dbgen.Queries, songIDs []pgtype.UUID) error {
	songs, err := q.GetLineupSongs(ctx, songIDs)
	if err != nil {
		return fmt.Errorf("read selected songs: %w", err)
	}
	if len(songs) != len(songIDs) {
		return ErrSongNotFound
	}
	for _, song := range songs {
		if err := s.checkLineupSong(ctx, song); err != nil {
			return err
		}
	}
	return nil
}

func (s *Service) checkLineupSong(ctx context.Context, song dbgen.GetLineupSongsRow) error {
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
		if err := s.checkSongAudio(song.ID, path); err != nil {
			return err
		}
	}
	return nil
}

func (s *Service) checkSongAudio(songID pgtype.UUID, path pgtype.Text) error {
	if !path.Valid || path.String == "" {
		return withCause(ErrAudioUnavailable, fmt.Errorf("song %s has an empty audio path", songID.String()))
	}
	file, _, err := s.media.OpenAudio(path.String)
	if err != nil {
		return withCause(ErrAudioUnavailable, fmt.Errorf("song %s: %w", songID.String(), err))
	}
	if err := file.Close(); err != nil {
		return fmt.Errorf("close selected song audio: %w", err)
	}
	return nil
}
