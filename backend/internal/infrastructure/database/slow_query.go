package database

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"time"

	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

// SlowQueryCounter records slow SQL queries exceeding the configured threshold.
type SlowQueryCounter interface {
	IncSlowQuery()
}

// AlertNotifier dispatches operational alerts on slow queries or critical failures.
type AlertNotifier interface {
	Send(ctx context.Context, severity, event, message string) error
}

// SlowQueryLogger implements gorm logger.Interface emitting structured WARN logs and metrics on slow queries.
type SlowQueryLogger struct {
	log       *slog.Logger
	threshold time.Duration
	metrics   SlowQueryCounter
	alerter   AlertNotifier
	level     logger.LogLevel
}

// NewSlowQueryLogger constructs a GORM logger that alerts when query elapsed time exceeds threshold.
func NewSlowQueryLogger(
	log *slog.Logger,
	threshold time.Duration,
	metrics SlowQueryCounter,
	alerter AlertNotifier,
) *SlowQueryLogger {
	if threshold <= 0 {
		threshold = 200 * time.Millisecond
	}
	return &SlowQueryLogger{
		log:       log,
		threshold: threshold,
		metrics:   metrics,
		alerter:   alerter,
		level:     logger.Warn,
	}
}

func (l *SlowQueryLogger) LogMode(level logger.LogLevel) logger.Interface {
	cp := *l
	cp.level = level
	return &cp
}

func (l *SlowQueryLogger) Info(ctx context.Context, msg string, data ...any) {
	if l.level >= logger.Info && l.log != nil {
		l.log.InfoContext(ctx, fmt.Sprintf(msg, data...))
	}
}

func (l *SlowQueryLogger) Warn(ctx context.Context, msg string, data ...any) {
	if l.level >= logger.Warn && l.log != nil {
		l.log.WarnContext(ctx, fmt.Sprintf(msg, data...))
	}
}

func (l *SlowQueryLogger) Error(ctx context.Context, msg string, data ...any) {
	if l.level >= logger.Error && l.log != nil {
		l.log.ErrorContext(ctx, fmt.Sprintf(msg, data...))
	}
}

func (l *SlowQueryLogger) Trace(ctx context.Context, begin time.Time, fc func() (sql string, rowsAffected int64), err error) {
	if l.level <= logger.Silent {
		return
	}
	elapsed := time.Since(begin)
	if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
		if l.log != nil {
			l.log.ErrorContext(ctx, "db_query_error", "elapsed_ms", elapsed.Milliseconds(), "error", err)
		}
		return
	}
	if elapsed > l.threshold {
		if l.metrics != nil {
			l.metrics.IncSlowQuery()
		}
		if l.log != nil {
			l.log.WarnContext(ctx, "slow_query", "elapsed_ms", elapsed.Milliseconds(), "threshold_ms", l.threshold.Milliseconds())
		}
		if l.alerter != nil {
			go func(ms int64) {
				_ = l.alerter.Send(context.Background(), "warning", "slow_query", fmt.Sprintf("Database query took %dms", ms))
			}(elapsed.Milliseconds())
		}
	}
}
