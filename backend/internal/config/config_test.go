package config

import (
	"log/slog"
	"testing"
	"time"
)

func TestLoadDefaults(t *testing.T) {
	t.Setenv("APP_ENV", "")
	t.Setenv("PORT", "")
	t.Setenv("LOG_LEVEL", "")
	t.Setenv("CORS_ALLOWED_ORIGINS", "")
	t.Setenv("REDIS_URL", "")
	t.Setenv("REDIS_ADDR", "")
	t.Setenv("REDIS_DB", "")
	t.Setenv("S3_ENDPOINT", "")
	t.Setenv("DB_MAX_OPEN_CONNS", "")
	t.Setenv("SLOW_QUERY_THRESHOLD_MS", "")

	cfg, err := Load()
	if err != nil {
		t.Fatalf("expected default config to load, got error: %v", err)
	}
	if cfg.AppEnv != "development" {
		t.Fatalf("expected development env, got %q", cfg.AppEnv)
	}
	if cfg.Port != 8080 {
		t.Fatalf("expected port 8080, got %d", cfg.Port)
	}
	if cfg.DBMaxOpenConns != 10 {
		t.Fatalf("expected default DBMaxOpenConns 10, got %d", cfg.DBMaxOpenConns)
	}
	if cfg.RedisAddr != "localhost:6379" {
		t.Fatalf("expected dev default RedisAddr, got %q", cfg.RedisAddr)
	}
	if cfg.S3Endpoint != "http://localhost:9000" {
		t.Fatalf("expected dev default S3Endpoint, got %q", cfg.S3Endpoint)
	}
	if cfg.SlowQueryThreshold != 200*time.Millisecond {
		t.Fatalf("expected 200ms slow query threshold, got %v", cfg.SlowQueryThreshold)
	}
	if cfg.SlogLevel() != slog.LevelInfo {
		t.Fatalf("expected LevelInfo, got %v", cfg.SlogLevel())
	}
}

func TestLoadOverridesAndValidation(t *testing.T) {
	t.Setenv("APP_ENV", "production")
	t.Setenv("PORT", "9090")
	t.Setenv("LOG_LEVEL", "warn")
	t.Setenv("CORS_ALLOWED_ORIGINS", "https://kcallift.app, https://www.kcallift.app")
	t.Setenv("REDIS_DB", "2")
	t.Setenv("SLOW_QUERY_THRESHOLD_MS", "350")
	t.Setenv("JWT_SECRET", "")
	if _, err := Load(); err == nil {
		t.Fatalf("expected error when production secrets are missing")
	}

	t.Setenv("JWT_SECRET", "prod-jwt-secret-value-at-least-32-chars")
	t.Setenv("REDIS_URL", "")
	t.Setenv("REDIS_ADDR", "")
	t.Setenv("S3_ENDPOINT", "")
	t.Setenv("DB_MAX_OPEN_CONNS", "")

	cfg, err := Load()
	if err != nil {
		t.Fatalf("expected valid override config, got error: %v", err)
	}
	if cfg.Port != 9090 || len(cfg.CORSAllowedOrigins) != 2 || cfg.RedisDB != 2 {
		t.Fatalf("unexpected overrides loaded: %+v", cfg)
	}
	if cfg.RedisAddr != "" || cfg.S3Endpoint != "" {
		t.Fatalf("expected empty RedisAddr and S3Endpoint in production defaults, got redis=%q s3=%q", cfg.RedisAddr, cfg.S3Endpoint)
	}
	if cfg.SlogLevel() != slog.LevelWarn {
		t.Fatalf("expected LevelWarn, got %v", cfg.SlogLevel())
	}

	t.Setenv("REDIS_URL", "rediss://default:secret@example.com:6379")
	t.Setenv("DB_MAX_OPEN_CONNS", "15")
	cfg, err = Load()
	if err != nil {
		t.Fatalf("expected valid redis url and db pool override, got error: %v", err)
	}
	if cfg.RedisURL != "rediss://default:secret@example.com:6379" || cfg.DBMaxOpenConns != 15 {
		t.Fatalf("unexpected redis/pool overrides: %+v", cfg)
	}

	for _, invalidPool := range []string{"0", "200", "abc"} {
		t.Setenv("DB_MAX_OPEN_CONNS", invalidPool)
		if _, err := Load(); err == nil {
			t.Fatalf("expected error for invalid DB_MAX_OPEN_CONNS=%q", invalidPool)
		}
	}
	t.Setenv("DB_MAX_OPEN_CONNS", "10")

	t.Setenv("PORT", "not-a-number")
	if _, err := Load(); err == nil {
		t.Fatalf("expected error for non-integer PORT")
	}

	t.Setenv("PORT", "70000")
	if _, err := Load(); err == nil {
		t.Fatalf("expected validation error for out-of-range PORT")
	}

	t.Setenv("PORT", "8080")
	t.Setenv("SLOW_QUERY_THRESHOLD_MS", "0")
	if _, err := Load(); err == nil {
		t.Fatalf("expected error for non-positive SLOW_QUERY_THRESHOLD_MS")
	}
}

func TestSlogLevels(t *testing.T) {
	cases := map[string]slog.Level{
		"debug": slog.LevelDebug,
		"info":  slog.LevelInfo,
		"warn":  slog.LevelWarn,
		"error": slog.LevelError,
	}
	for input, want := range cases {
		cfg := &Config{LogLevel: input}
		if got := cfg.SlogLevel(); got != want {
			t.Fatalf("for %q expected %v, got %v", input, want, got)
		}
	}
}
