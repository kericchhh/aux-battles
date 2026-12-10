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
	incoming, err := s.dir("incoming")
	if err != nil {
		return removed, err
	}
	work, err := s.dir("work")
	if err != nil {
		return removed, err
	}
	songs, err := s.dir("songs")
	if err != nil {
		return removed, err
	}

	needed := make(map[string]bool, len(refs.Inputs))
	for _, path := range refs.Inputs {
		needed[filepath.Clean(path)] = true
	}
	referenced := make(map[string]bool)
	for _, path := range refs.Outputs {
		if within(songs, path) {
			referenced[filepath.Clean(filepath.Dir(path))] = true
		}
	}

	cutoff := time.Now().Add(-CleanupInterval)
	if err := cleanupIncoming(ctx, incoming, needed, cutoff, &removed); err != nil {
		return removed, err
	}
	if err := cleanupAttempts(ctx, work, refs.ActiveAttempts, nil, cutoff, &removed); err != nil {
		return removed, err
	}
	if err := cleanupAttempts(ctx, songs, refs.ActiveAttempts, referenced, cutoff, &removed); err != nil {
		return removed, err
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
	active     map[string]int32
	referenced map[string]bool
	cutoff     time.Time
	removed    *Removed
}

func cleanupAttempts(ctx context.Context, root string, active map[string]int32, referenced map[string]bool, cutoff time.Time, removed *Removed) error {
	songDirs, err := readDirectory(root)
	if err != nil {
		return fmt.Errorf("read song media directory: %w", err)
	}
	sweep := attemptSweep{active: active, referenced: referenced, cutoff: cutoff, removed: removed}
	for _, songDir := range songDirs {
		if !songDir.IsDir() {
			continue
		}
		if err := sweep.song(ctx, root, songDir.Name()); err != nil {
			return err
		}
	}
	return nil
}

func (s attemptSweep) song(ctx context.Context, root, song string) error {
	songPath := filepath.Join(root, song)
	attemptDirs, err := readDirectory(songPath)
	if err != nil {
		return fmt.Errorf("read song attempts: %w", err)
	}
	for _, attemptDir := range attemptDirs {
		if err := ctx.Err(); err != nil {
			return err
		}
		path := filepath.Join(songPath, attemptDir.Name())
		if !s.removable(song, attemptDir, path) {
			continue
		}
		if err := s.removeStale(attemptDir, path); err != nil {
			return err
		}
	}
	return nil
}

func (s attemptSweep) removable(song string, dir os.DirEntry, path string) bool {
	attempt, ok := attemptNumber(dir)
	if !ok || s.referenced[path] {
		return false
	}
	return s.active[song] <= 0 || s.active[song] != attempt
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
