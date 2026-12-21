package main

import (
	"context"
	"log/slog"
	"os"
	"time"

	"github.com/kitalikedev/kcallift/backend/internal/config"
	"github.com/kitalikedev/kcallift/backend/internal/infrastructure/database"
	"github.com/kitalikedev/kcallift/backend/internal/seed"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))

	cfg, err := config.Load()
	if err != nil {
		logger.Error("seed_config_failed", "error", err)
		os.Exit(1)
	}

	db, err := database.NewPostgres(cfg.DatabaseURL, cfg.SlowQueryThreshold, nil)
	if err != nil {
		logger.Error("seed_db_connect_failed", "error", err)
		os.Exit(1)
	}
	if sqlDB, err := db.DB(); err == nil {
		defer func() { _ = sqlDB.Close() }()
	}

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	err = seed.Run(ctx, db, seed.Options{
		AppEnv:        cfg.AppEnv,
		DemoPassword:  os.Getenv("SEED_DEMO_PASSWORD"),
		AdminPassword: os.Getenv("SEED_ADMIN_PASSWORD"),
	})
	if err != nil {
		logger.Error("seed_failed", "error", err)
		os.Exit(1)
	}

	logger.Info("seed_completed", "env", cfg.AppEnv)
}
