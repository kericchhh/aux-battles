package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/exec"
	"os/signal"
	"path/filepath"
	"syscall"
	"time"

	"github.com/kericchhh/aux-battles/internal/observability"
	"github.com/kericchhh/aux-battles/internal/postgres"
	"github.com/kericchhh/aux-battles/internal/worker"
	"github.com/prometheus/client_golang/prometheus/promhttp"
	"golang.org/x/sync/errgroup"
)

func main() {
	logger, err := observability.NewLogger(os.Stdout, "worker", os.Getenv("LOG_LEVEL"))
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	err = run(ctx, logger)
	stop()
	if err != nil {
		logger.Error("song worker stopped", "error", err)
		os.Exit(1)
	}
}

type config struct {
	databaseURL    string
	mediaRoot      string
	demucsBin      string
	attemptTimeout time.Duration
	metricsAddr    string
}

func run(ctx context.Context, logger *slog.Logger) error {
	cfg, err := loadConfig()
	if err != nil {
		return err
	}
	pool, err := postgres.Connect(ctx, cfg.databaseURL)
	if err != nil {
		return err
	}
	defer pool.Close()

	logger.Info("song worker started", "media_root", cfg.mediaRoot)
	processor := worker.NewAudioProcessor(cfg.mediaRoot, cfg.demucsBin, logger)
	runner := worker.New(pool, processor, cfg.mediaRoot, logger, cfg.attemptTimeout)
	mux := http.NewServeMux()
	mux.Handle("GET /metrics", promhttp.Handler())
	metricsServer := &http.Server{
		Addr:              cfg.metricsAddr,
		Handler:           mux,
		ReadHeaderTimeout: 5 * time.Second,
	}
	group, groupCtx := errgroup.WithContext(ctx)
	group.Go(func() error {
		err := metricsServer.ListenAndServe()
		if errors.Is(err, http.ErrServerClosed) {
			return nil
		}
		return fmt.Errorf("serve worker with metrics: %w", err)
	})
	group.Go(func() error {
		return runner.Run(groupCtx)
	})
	group.Go(func() error {
		return runner.MonitorQueue(groupCtx)
	})
	group.Go(func() error {
		<-groupCtx.Done()
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		return metricsServer.Shutdown(shutdownCtx)
	})
	return group.Wait()
}

func loadConfig() (config, error) {
	cfg := config{
		databaseURL:    os.Getenv("DATABASE_URL"),
		demucsBin:      envOr("DEMUCS_BIN", "demucs"),
		attemptTimeout: worker.DefaultAttemptTimeout,
		metricsAddr:    envOr("WORKER_METRICS_ADDR", ":9091"),
	}
	if cfg.databaseURL == "" {
		return cfg, errors.New("DATABASE_URL is required")
	}
	mediaRoot, err := filepath.Abs(envOr("MEDIA_ROOT", "storage"))
	if err != nil {
		return cfg, fmt.Errorf("resolve media directory: %w", err)
	}
	cfg.mediaRoot = mediaRoot
	if _, err := exec.LookPath(cfg.demucsBin); err != nil {
		return cfg, fmt.Errorf("find Demucs executable: %w", err)
	}
	if raw := os.Getenv("WORKER_ATTEMPT_TIMEOUT"); raw != "" {
		cfg.attemptTimeout, err = time.ParseDuration(raw)
		if err != nil || cfg.attemptTimeout <= 0 {
			return cfg, fmt.Errorf("WORKER_ATTEMPT_TIMEOUT must be a positive duration")
		}
	}
	return cfg, nil
}

func envOr(name, fallback string) string {
	if value := os.Getenv(name); value != "" {
		return value
	}
	return fallback
}
