package media

import (
	"context"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"
)

const (
	CleanupInterval      = time.Hour
	FailedInputRetention = 48 * time.Hour
)

type References struct {
	Inputs         []string
	ActiveAttempts map[string]int32
	Outputs        []string
}

type Removed struct {
	Inputs   []string
	Attempts []string
}

func (s Store) Cleanup(ctx context.Context, refs References) (Removed, error) {
	var removed Removed
	root, err := filepath.Abs(s.root)
	if err != nil {
		return removed, err
	}
	incoming, work, songs := filepath.Join(root, "incoming"), filepath.Join(root, "work"), filepath.Join(root, "songs")

	needed := make(map[string]bool, len(refs.Inputs))
	for _, path := range refs.Inputs {
		needed[filepath.Clean(path)] = true
	}
	referenced := make(map[string]bool)
	for _, path := range refs.Outputs {
		if within(songs, path) {
			referenced[filepath.Dir(path)] = true
		}
	}

	cutoff := time.Now().Add(-CleanupInterval)
	if err := cleanupIncoming(ctx, incoming, needed, cutoff, &removed); err != nil {
		return removed, err
	}
	for _, sweep := range []attemptSweep{
		{root: work, active: refs.ActiveAttempts, cutoff: cutoff, removed: &removed},
		{root: songs, active: refs.ActiveAttempts, referenced: referenced, cutoff: cutoff, removed: &removed},
	} {
		if err := sweep.run(ctx); err != nil {
			return removed, err
		}
	}
	return removed, nil
}

func cleanupIncoming(ctx context.Context, root string, needed map[string]bool, cutoff time.Time, removed *Removed) error {
	entries, err := readDirectory(root)
	if err != nil {
		return fmt.Errorf("read incoming media: %w", err)
	}
	for _, entry := range entries {
		if err := ctx.Err(); err != nil {
			return err
		}
		path := filepath.Join(root, entry.Name())
		if !isIncomingAudio(entry.Name()) || needed[path] {
			continue
		}
		gone, err := removeStaleInput(entry, path, cutoff)
		if err != nil {
			return err
		}
		if gone {
			removed.Inputs = append(removed.Inputs, path)
		}
	}
	return nil
}

func isIncomingAudio(name string) bool {
	return strings.HasPrefix(name, "song-") && filepath.Ext(name) == ".mp3"
}

func removeStaleInput(entry os.DirEntry, path string, cutoff time.Time) (bool, error) {
	info, err := entry.Info()
	if err != nil {
		return false, fmt.Errorf("inspect incoming media: %w", err)
	}
	if !info.Mode().IsRegular() || !info.ModTime().Before(cutoff) {
		return false, nil
	}
	if err := os.Remove(path); err != nil && !errors.Is(err, os.ErrNotExist) {
		return false, fmt.Errorf("remove orphaned input: %w", err)
	}
	return true, nil
}

type attemptSweep struct {
	root       string
	active     map[string]int32
	referenced map[string]bool
	cutoff     time.Time
	removed    *Removed
}

func (s attemptSweep) run(ctx context.Context) error {
	songDirs, err := readDirectory(s.root)
	if err != nil {
		return fmt.Errorf("read song media directory: %w", err)
	}
	for _, songDir := range songDirs {
		if !songDir.IsDir() {
			continue
		}
		if err := s.song(ctx, songDir.Name()); err != nil {
			return err
		}
	}
	return nil
}

func (s attemptSweep) song(ctx context.Context, song string) error {
	songPath := filepath.Join(s.root, song)
	attemptDirs, err := readDirectory(songPath)
	if err != nil {
		return fmt.Errorf("read song attempts: %w", err)
	}
	for _, attemptDir := range attemptDirs {
		if err := ctx.Err(); err != nil {
			return err
		}
		path := filepath.Join(songPath, attemptDir.Name())
		attempt, ok := attemptNumber(attemptDir)
		if !ok || s.referenced[path] || (s.active[song] > 0 && s.active[song] == attempt) {
			continue
		}
		if err := s.removeStale(attemptDir, path); err != nil {
			return err
		}
	}
	return nil
}

func attemptNumber(dir os.DirEntry) (int32, bool) {
	if !dir.IsDir() || !strings.HasPrefix(dir.Name(), "attempt-") {
		return 0, false
	}
	attempt, err := strconv.ParseInt(strings.TrimPrefix(dir.Name(), "attempt-"), 10, 32)
	if err != nil || attempt < 0 {
		return 0, false
	}
	return int32(attempt), true
}

func (s attemptSweep) removeStale(dir os.DirEntry, path string) error {
	info, err := dir.Info()
	if err != nil {
		return fmt.Errorf("inspect song attempt: %w", err)
	}
	if !info.ModTime().Before(s.cutoff) {
		return nil
	}
	if err := os.RemoveAll(path); err != nil {
		return fmt.Errorf("remove orphaned song attempt: %w", err)
	}
	s.removed.Attempts = append(s.removed.Attempts, path)
	return nil
}

func readDirectory(path string) ([]os.DirEntry, error) {
	entries, err := os.ReadDir(path)
	if errors.Is(err, os.ErrNotExist) {
		return nil, nil
	}
	return entries, err
}
