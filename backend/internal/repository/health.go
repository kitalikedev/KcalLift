package repository

import (
	"context"
	"time"

	"github.com/kitalikedev/kcallift/backend/internal/domain"
)

// HealthRepository executes named infrastructure readiness probes.
type HealthRepository interface {
	ProbeAll(ctx context.Context, timeout time.Duration) map[string]domain.DependencyStatus
}

type healthRepository struct {
	checkers map[string]domain.HealthChecker
}

// NewHealthRepository creates a repository backed by registered HealthCheckers.
func NewHealthRepository(checkers map[string]domain.HealthChecker) HealthRepository {
	cloned := make(map[string]domain.HealthChecker, len(checkers))
	for name, checker := range checkers {
		cloned[name] = checker
	}
	return &healthRepository{checkers: cloned}
}

// ProbeAll runs each probe under a bounded timeout and captures status and latency.
func (r *healthRepository) ProbeAll(ctx context.Context, timeout time.Duration) map[string]domain.DependencyStatus {
	results := make(map[string]domain.DependencyStatus, len(r.checkers))
	for name, checker := range r.checkers {
		probeCtx, cancel := context.WithTimeout(ctx, timeout)
		start := time.Now()
		err := checker.Check(probeCtx)
		latencyMS := time.Since(start).Milliseconds()
		cancel()

		if err != nil {
			results[name] = domain.DependencyStatus{
				Status:    "down",
				LatencyMS: latencyMS,
				Error:     err.Error(),
			}
			continue
		}
		results[name] = domain.DependencyStatus{
			Status:    "up",
			LatencyMS: latencyMS,
		}
	}
	return results
}
