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
	if len(songIDs) < 1 || len(songIDs) > MaxRounds {
		return LineupResult{}, invalidInput("choose between 1 and 7 songs")
	}
	seen := make(map[pgtype.UUID]bool, len(songIDs))
	for _, id := range songIDs {
		if !id.Valid {
			return LineupResult{}, invalidInput("invalid song ID")
		}
		if seen[id] {
			return LineupResult{}, invalidInput("each round must use a different song")
		}
		seen[id] = true
	}
	status := LineupWaiting
	err := pgx.BeginFunc(ctx, l.pool, func(tx pgx.Tx) error {
		q := dbgen.New(tx)
		b, err := q.LockBattleForParticipant(ctx, dbgen.LockBattleForParticipantParams{ID: battleID, UserID: userID})
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrNotFound
		}
		if err != nil {
			return fmt.Errorf("lock battle for lineup: %w", err)
		}
		if b.Status != "SELECTING" {
			return ErrLineupConflict
		}
		if len(songIDs) != int(b.RoundCount) {
			return invalidInput(fmt.Sprintf("choose exactly %d songs", b.RoundCount))
		}
		rounds, err := q.ListBattleRounds(ctx, dbgen.ListBattleRoundsParams{BattleID: battleID, UserID: userID})
		if err != nil {
			return fmt.Errorf("read lineup rounds: %w", err)
		}
		if len(rounds) != int(b.RoundCount) {
			return errors.New("battle has an incomplete round set")
		}
		isHost := b.HostID == userID
		ownCount, opponentCount := 0, 0
		for i, r := range rounds {
			if r.RoundNumber != int32(i+1) || r.Status != "WAITING" {
				return errors.New("battle has inconsistent lineup rounds")
			}
			own, opponent := sides(isHost, r.HostSongID, r.GuestSongID)
			if own.Valid {
				ownCount++
			}
			if opponent.Valid {
				opponentCount++
			}
		}
		if ownCount == len(rounds) {
			return ErrLineupConflict
		}
		if ownCount != 0 || (opponentCount != 0 && opponentCount != len(rounds)) {
			return errors.New("battle contains a partially saved lineup")
		}
		if err := l.checkLineupSongs(ctx, q, songIDs); err != nil {
			return err
		}
		for i, r := range rounds {
			var count int64
			if isHost {
				count, err = q.SetHostRoundSong(ctx, dbgen.SetHostRoundSongParams{ID: r.ID, SongID: songIDs[i]})
			} else {
				count, err = q.SetGuestRoundSong(ctx, dbgen.SetGuestRoundSongParams{ID: r.ID, SongID: songIDs[i]})
			}
			if err := one(count, err); err != nil {
				return fmt.Errorf("save lineup song: %w", err)
			}
		}
		if err := touchBattle(ctx, q, battleID); err != nil {
			return err
		}
		if opponentCount != len(rounds) {
			return nil
		}
		if err := one(q.ActivateFirstRound(ctx, battleID)); err != nil {
			return fmt.Errorf("activate first round: %w", err)
		}
		if err := one(q.StartBattle(ctx, battleID)); err != nil {
			return fmt.Errorf("start battle: %w", err)
		}
		status = LineupStarted
		return nil
	})
	if err != nil {
		return LineupResult{}, err
	}
	return LineupResult{BattleID: battleID.String(), Status: status}, nil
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
