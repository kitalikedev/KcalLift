package service

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/repository"
)

type stubChecker struct {
	err   error
	delay time.Duration
}

func (s stubChecker) Check(ctx context.Context) error {
	if s.delay > 0 {
		select {
		case <-time.After(s.delay):
		case <-ctx.Done():
			return ctx.Err()
		}
	}
	return s.err
}

func TestHealthService(t *testing.T) {
	t.Run("all dependencies up returns ok", func(t *testing.T) {
		repo := repository.NewHealthRepository(map[string]domain.HealthChecker{
			"postgres": stubChecker{},
			"redis":    stubChecker{},
		})
		svc := NewHealthService("kcallift-api", "0.1.0", time.Second, repo)

		got := svc.Check(context.Background())
		if got.Status != "ok" {
			t.Fatalf("expected ok, got %q", got.Status)
		}
		if got.Checks["postgres"].Status != "up" || got.Checks["redis"].Status != "up" {
			t.Fatalf("expected all checks up, got %+v", got.Checks)
		}
	})

	t.Run("one dependency down returns degraded", func(t *testing.T) {
		repo := repository.NewHealthRepository(map[string]domain.HealthChecker{
			"postgres": stubChecker{},
			"redis":    stubChecker{err: errors.New("connection refused")},
		})
		svc := NewHealthService("kcallift-api", "0.1.0", time.Second, repo)

		got := svc.Check(context.Background())
		if got.Status != "degraded" {
			t.Fatalf("expected degraded, got %q", got.Status)
		}
		if got.Checks["redis"].Status != "down" || got.Checks["redis"].Error == "" {
			t.Fatalf("expected redis down with error message, got %+v", got.Checks["redis"])
		}
	})

	t.Run("slow dependency times out cleanly", func(t *testing.T) {
		repo := repository.NewHealthRepository(map[string]domain.HealthChecker{
			"postgres": stubChecker{delay: 200 * time.Millisecond},
		})
		svc := NewHealthService("kcallift-api", "0.1.0", 20*time.Millisecond, repo)

		got := svc.Check(context.Background())
		if got.Status != "degraded" {
			t.Fatalf("expected degraded on timeout, got %q", got.Status)
		}
		if got.Checks["postgres"].Error == "" {
			t.Fatalf("expected timeout error details")
		}
	})
}
