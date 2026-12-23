package config

import (
	"fmt"
	"log/slog"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/go-playground/validator/v10"
)

var configValidator = validator.New()

// Config holds runtime settings loaded from environment variables.
type Config struct {
	AppEnv               string        `validate:"required,oneof=development test staging production"`
	AppVersion           string        `validate:"required"`
	Port                 int           `validate:"required,min=1,max=65535"`
	LogLevel             string        `validate:"required,oneof=debug info warn error"`
	CORSAllowedOrigins   []string      `validate:"required,min=1,dive,required"`
	DatabaseURL          string        `validate:"required"`
	DBMaxOpenConns       int           `validate:"required,min=1,max=100"`
	RedisURL             string
	RedisAddr            string
	RedisPassword        string
	RedisDB              int           `validate:"min=0,max=15"`
	S3Endpoint           string        `validate:"omitempty,url"`
	UploadDir            string        `validate:"required"`
	GeminiAPIKey         string
	GeminiTimeout        time.Duration `validate:"required"`
	JWTSecret            string        `validate:"required,min=16"`
	JWTAccessTTL         time.Duration `validate:"required"`
	JWTRefreshTTL        time.Duration `validate:"required"`
	SlowQueryThreshold   time.Duration `validate:"required"`
	AlertWebhookURL      string
	HealthCheckTimeout   time.Duration `validate:"required"`
	ReadHeaderTimeout    time.Duration `validate:"required"`
	ReadTimeout          time.Duration `validate:"required"`
	WriteTimeout         time.Duration `validate:"required"`
	IdleTimeout          time.Duration `validate:"required"`
	ShutdownTimeout      time.Duration `validate:"required"`
}

// Load reads environment variables with local development defaults and validates them.
func Load() (*Config, error) {
	port, err := envInt("PORT", 8080)
	if err != nil {
		return nil, err
	}
	redisDB, err := envInt("REDIS_DB", 0)
	if err != nil {
		return nil, err
	}
	slowQueryMs, err := envInt("SLOW_QUERY_THRESHOLD_MS", 200)
	if err != nil {
		return nil, err
	}
	jwtAccessMin, err := envInt("JWT_ACCESS_TTL_MINUTES", 15)
	if err != nil {
		return nil, err
	}
	jwtRefreshHrs, err := envInt("JWT_REFRESH_TTL_HOURS", 168)
	if err != nil {
		return nil, err
	}
	dbMaxOpenConns, err := envInt("DB_MAX_OPEN_CONNS", 10)
	if err != nil {
		return nil, err
	}
	geminiTimeoutMs, err := envInt("GEMINI_TIMEOUT_MS", 10000)
	if err != nil {
		return nil, err
	}

	appEnv := envString("APP_ENV", "development")
	jwtSecret := envString("JWT_SECRET", "")
	if appEnv != "production" && jwtSecret == "" {
		jwtSecret = "dev-only-jwt-secret-change-me-32ch"
	}

	redisURL := envString("REDIS_URL", "")
	defaultRedisAddr := ""
	if appEnv != "production" && redisURL == "" {
		defaultRedisAddr = "localhost:6379"
	}
	defaultS3Endpoint := ""
	if appEnv != "production" {
		defaultS3Endpoint = "http://localhost:9000"
	}

	cfg := &Config{
		AppEnv:             appEnv,
		AppVersion:         envString("APP_VERSION", "0.1.0"),
		Port:               port,
		LogLevel:           strings.ToLower(envString("LOG_LEVEL", "info")),
		CORSAllowedOrigins: envCSV("CORS_ALLOWED_ORIGINS", []string{"http://localhost:3000"}),
		DatabaseURL: envString(
			"DATABASE_URL",
			"postgres://kcallift:kcallift_dev_password@localhost:5432/kcallift?sslmode=disable",
		),
		DBMaxOpenConns:     dbMaxOpenConns,
		RedisURL:           redisURL,
		RedisAddr:          envString("REDIS_ADDR", defaultRedisAddr),
		RedisPassword:      os.Getenv("REDIS_PASSWORD"),
		RedisDB:            redisDB,
		S3Endpoint:         envString("S3_ENDPOINT", defaultS3Endpoint),
		UploadDir:          envString("UPLOAD_DIR", "./uploads"),
		GeminiAPIKey:       strings.TrimSpace(os.Getenv("GEMINI_API_KEY")),
		GeminiTimeout:      time.Duration(geminiTimeoutMs) * time.Millisecond,
		JWTSecret:          jwtSecret,
		JWTAccessTTL:       time.Duration(jwtAccessMin) * time.Minute,
		JWTRefreshTTL:      time.Duration(jwtRefreshHrs) * time.Hour,
		SlowQueryThreshold: time.Duration(slowQueryMs) * time.Millisecond,
		AlertWebhookURL:    strings.TrimSpace(os.Getenv("ALERT_WEBHOOK_URL")),
		HealthCheckTimeout: 2 * time.Second,
		ReadHeaderTimeout:  5 * time.Second,
		ReadTimeout:        15 * time.Second,
		WriteTimeout:       30 * time.Second,
		IdleTimeout:        60 * time.Second,
		ShutdownTimeout:    10 * time.Second,
	}

	if err := cfg.Validate(); err != nil {
		return nil, err
	}
	return cfg, nil
}

// Validate enforces structural and domain bounds on Config fields.
func (c *Config) Validate() error {
	if err := configValidator.Struct(c); err != nil {
		return fmt.Errorf("invalid configuration: %w", err)
	}
	if c.SlowQueryThreshold <= 0 {
		return fmt.Errorf("invalid configuration: SLOW_QUERY_THRESHOLD_MS must be positive")
	}
	return nil
}

// SlogLevel maps the configured string level to a slog.Level value.
func (c *Config) SlogLevel() slog.Level {
	switch c.LogLevel {
	case "debug":
		return slog.LevelDebug
	case "warn":
		return slog.LevelWarn
	case "error":
		return slog.LevelError
	default:
		return slog.LevelInfo
	}
}

func envString(key, fallback string) string {
	val := strings.TrimSpace(os.Getenv(key))
	if val == "" {
		return fallback
	}
	return val
}

func envInt(key string, fallback int) (int, error) {
	raw := strings.TrimSpace(os.Getenv(key))
	if raw == "" {
		return fallback, nil
	}
	parsed, err := strconv.Atoi(raw)
	if err != nil {
		return 0, fmt.Errorf("invalid integer for %s: %w", key, err)
	}
	return parsed, nil
}

func envCSV(key string, fallback []string) []string {
	raw := strings.TrimSpace(os.Getenv(key))
	if raw == "" {
		return fallback
	}
	parts := strings.Split(raw, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		trimmed := strings.TrimSpace(p)
		if trimmed != "" {
			out = append(out, trimmed)
		}
	}
	if len(out) == 0 {
		return fallback
	}
	return out
}
