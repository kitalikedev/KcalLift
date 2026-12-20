package database

import (
	"bytes"
	"context"
	"errors"
	"log/slog"
	"strings"
	"testing"
	"time"

	"github.com/kitalikedev/kcallift/backend/internal/infrastructure/observability"
	"gorm.io/gorm/logger"
)

func TestSlowQueryLoggerTriggersWarningAndMetrics(t *testing.T) {
	var buf bytes.Buffer
	log := slog.New(slog.NewJSONHandler(&buf, nil))
	metrics := observability.NewMetrics()
	sl := NewSlowQueryLogger(log, 10*time.Millisecond, metrics, nil)

	sl.LogMode(logger.Info).Info(context.Background(), "hello %s", "gorm")
	sl.Warn(context.Background(), "warn %d", 1)
	sl.Error(context.Background(), "err %d", 2)

	// Slow query triggers counter and WARN log
	sl.Trace(context.Background(), time.Now().Add(-50*time.Millisecond), func() (string, int64) { return "SELECT 1", 1 }, nil)
	if !strings.Contains(metrics.PrometheusText(), "db_slow_queries_total 1") {
		t.Fatalf("expected slow query metric incremented, got:\n%s", metrics.PrometheusText())
	}
	if !strings.Contains(buf.String(), "slow_query") {
		t.Fatalf("expected slow_query log line, got:\n%s", buf.String())
	}

	// Non-RecordNotFound error logs db_query_error
	sl.Trace(context.Background(), time.Now(), func() (string, int64) { return "SELECT bad", 0 }, errors.New("syntax error"))
	if !strings.Contains(buf.String(), "db_query_error") {
		t.Fatalf("expected db_query_error log line")
	}
}
