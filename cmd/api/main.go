package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/kericchhh/aux-battles/internal/battle"
	"github.com/kericchhh/aux-battles/internal/dbgen"
	"github.com/kericchhh/aux-battles/internal/live"
	"github.com/kericchhh/aux-battles/internal/media"
	"github.com/kericchhh/aux-battles/internal/observability"
	"github.com/kericchhh/aux-battles/internal/postgres"
	"github.com/kericchhh/aux-battles/internal/server"
	"golang.org/x/sync/errgroup"
)

const (
	shutdownTimeout      = 8 * time.Second
	sessionPruneInterval = time.Hour
	battleSweepInterval  = time.Minute
	stageSweepInterval   = time.Second
)

func main() {
	logger, err := observability.NewLogger(os.Stdout, "api", os.Getenv("LOG_LEVEL"))
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	if err := run(logger); err != nil {
		logger.Error("API stopped", "error", err)
		os.Exit(1)
	}
}

func run(logger *slog.Logger) error {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	url := os.Getenv("DATABASE_URL")
	if url == "" {
		return errors.New("DATABASE_URL is required")
	}
	pool, err := postgres.Connect(ctx, url)
	if err != nil {
		return err
	}
	defer pool.Close()

	queries := dbgen.New(pool)
	store := media.New(os.Getenv("MEDIA_ROOT"))
	battles := battle.New(pool, store)
	events := live.NewHub(pool, logger)
	httpServer := newHTTPServer(server.New(queries, pool, store, events, logger, os.Getenv("APP_ENV") == "production"), logger)

	group, groupCtx := errgroup.WithContext(ctx)
	group.Go(func() error {
		logger.Info("API listening", slog.String("address", httpServer.Addr))
		if err := httpServer.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
			return fmt.Errorf("serve API: %w", err)
		}
		return nil
	})
	group.Go(func() error {
		events.Run(groupCtx)
		return nil
	})
	runSweeps(groupCtx, group, queries, battles, logger)
	group.Go(func() error {
		<-groupCtx.Done()
		stop()
		return shutdown(httpServer, logger)
	})
	return group.Wait()
}

func newHTTPServer(handler http.Handler, logger *slog.Logger) *http.Server {
	return &http.Server{
		Addr:              ":8080",
		Handler:           handler,
		ErrorLog:          slog.NewLogLogger(logger.Handler(), slog.LevelError),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       30 * time.Second,
		WriteTimeout:      60 * time.Second,
		IdleTimeout:       2 * time.Minute,
	}
}

type sweep struct {
	interval     time.Duration
	failed, done string
	run          func(context.Context) (int, error)
}

func runSweeps(ctx context.Context, group *errgroup.Group, queries *dbgen.Queries, battles *battle.Service, logger *slog.Logger) {
	pruneSessions := func(ctx context.Context) (int, error) {
		deleted, err := queries.DeleteExpiredSessions(ctx)
		return int(deleted), err
	}
	sweeps := []sweep{
		{stageSweepInterval, "expire timed out stages", "expired timed out stages", battles.ExpireStages},
		{sessionPruneInterval, "delete expired sessions", "deleted expired sessions", pruneSessions},
		{battleSweepInterval, "expire inactive battles", "expired inactive battles", battles.ExpireInactive},
	}
	for _, sw := range sweeps {
		group.Go(func() error {
			every(ctx, sw.interval, func(ctx context.Context) { sw.once(ctx, logger) })
			return nil
		})
	}
}

func (sw sweep) once(ctx context.Context, logger *slog.Logger) {
	count, err := sw.run(ctx)
	switch {
	case ctx.Err() != nil:
	case err != nil:
		logger.Error(sw.failed, "count", count, "error", err)
	case count > 0:
		logger.Info(sw.done, "count", count)
	}
}

func shutdown(httpServer *http.Server, logger *slog.Logger) error {
	logger.Info("API shutting down")
	shutdownCtx, cancel := context.WithTimeout(context.Background(), shutdownTimeout)
	defer cancel()
	err := httpServer.Shutdown(shutdownCtx)
	if errors.Is(err, context.DeadlineExceeded) {
		logger.Info("API shutdown timed out; closing remaining connections")
		return httpServer.Close()
	}
	if err != nil {
		return errors.Join(fmt.Errorf("shut down API: %w", err), httpServer.Close())
	}
	return nil
}

func every(ctx context.Context, interval time.Duration, run func(context.Context)) {
	ticker := time.NewTicker(interval)
	defer ticker.Stop()
	for {
		run(ctx)
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
	}
}
