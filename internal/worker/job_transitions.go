package worker

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgtype"
	"github.com/kericchhh/aux-battles/internal/dbgen"
	"github.com/kericchhh/aux-battles/internal/media"
)

const maxAttempts int32 = 3

func expiredProcessingError() string {
	return fmt.Sprintf("Song processing stopped after %d attempts.", maxAttempts)
}

type jobTransitions struct {
	queries *dbgen.Queries
}

func (j jobTransitions) readyQueueStats(ctx context.Context) (int64, float64, error) {
	stats, err := j.queries.GetReadyQueueStats(ctx, maxAttempts)
	return stats.ReadyJobs, stats.OldestWaitSeconds, err
}

func (j jobTransitions) failExpired(ctx context.Context) ([]dbgen.FailExpiredSongJobsRow, error) {
	return j.queries.FailExpiredSongJobs(ctx, dbgen.FailExpiredSongJobsParams{
		MaxAttempts:     maxAttempts,
		ProcessingError: expiredProcessingError(),
	})
}

func (j jobTransitions) mediaSnapshot(ctx context.Context) (media.References, []string, error) {
	jobs, err := j.queries.ListSongJobMedia(ctx, media.FailedInputRetention.Seconds())
	if err != nil {
		return media.References{}, nil, fmt.Errorf("list song jobs for media cleanup: %w", err)
	}
	songs, err := j.queries.ListSongOutputPaths(ctx)
	if err != nil {
		return media.References{}, nil, fmt.Errorf("list song paths for media cleanup: %w", err)
	}
	now := time.Now()
	refs := media.References{ActiveAttempts: make(map[string]int32), Outputs: outputPaths(songs)}
	var terminalInputs []string
	for _, job := range jobs {
		if job.InputNeeded {
			refs.Inputs = append(refs.Inputs, job.InputPath)
		} else {
			terminalInputs = append(terminalInputs, job.InputPath)
		}
		if job.State == "RUNNING" && job.LeaseExpiresAt.Valid && job.LeaseExpiresAt.Time.After(now) {
			refs.ActiveAttempts[job.SongID] = job.AttemptCount
		}
	}
	return refs, terminalInputs, nil
}

func outputPaths(songs []dbgen.ListSongOutputPathsRow) []string {
	var paths []string
	for _, song := range songs {
		for _, path := range []pgtype.Text{song.FullSongPath, song.DrumsPath, song.BassPath, song.MelodyPath, song.VocalsPath} {
			if path.Valid {
				paths = append(paths, path.String)
			}
		}
	}
	return paths
}

func (j jobTransitions) claim(ctx context.Context) (Job, error) {
	claimed, err := j.queries.ClaimSongJob(ctx, maxAttempts)
	return Job{
		SongID: claimed.SongID, InputPath: claimed.InputPath,
		ClipStartSeconds: claimed.ClipStartSeconds, AttemptCount: claimed.AttemptCount, id: claimed.ID,
	}, err
}

func (j jobTransitions) complete(ctx context.Context, job Job, files AudioFiles) error {
	_, err := j.queries.CompleteSongJob(ctx, dbgen.CompleteSongJobParams{
		SongID: job.id, AttemptCount: job.AttemptCount,
		FullSongPath: files.FullSongPath, DrumsPath: files.DrumsPath,
		BassPath: files.BassPath, MelodyPath: files.MelodyPath, VocalsPath: files.VocalsPath,
	})
	return err
}

func (j jobTransitions) renew(ctx context.Context, job Job) error {
	_, err := j.queries.RenewSongJob(ctx, dbgen.RenewSongJobParams{SongID: job.id, AttemptCount: job.AttemptCount})
	return err
}

func (j jobTransitions) fail(ctx context.Context, job Job, cause error) (Outcome, error) {
	if job.AttemptCount < maxAttempts {
		_, err := j.queries.RetrySongJob(ctx, dbgen.RetrySongJobParams{
			SongID: job.id, AttemptCount: job.AttemptCount, DelaySeconds: 15 * job.AttemptCount,
		})
		if err != nil {
			return AttemptUnrecorded, fmt.Errorf("retry song job after %w: %w", cause, err)
		}
		return RetryScheduled, nil
	}
	_, err := j.queries.FailSongJob(ctx, dbgen.FailSongJobParams{
		SongID: job.id, AttemptCount: job.AttemptCount,
		ProcessingError: fmt.Sprintf("Song processing failed after %d attempts.", maxAttempts),
	})
	if err != nil {
		return AttemptUnrecorded, fmt.Errorf("fail song job after %w: %w", cause, err)
	}
	return PermanentlyFailed, nil
}
