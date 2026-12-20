package service

import (
	"context"
	"time"

	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/repository"
)

// HealthService computes aggregate service readiness across dependencies.
type HealthService interface {
	Check(ctx context.Context) domain.HealthStatus
}

type healthService struct {
	serviceName string
	version     string
	timeout     time.Duration
	repo        repository.HealthRepository
}

// NewHealthService constructs a HealthService using the injected HealthRepository.
func NewHealthService(
	serviceName string,
	version string,
	timeout time.Duration,
	repo repository.HealthRepository,
) HealthService {
	if timeout <= 0 {
		timeout = 2 * time.Second
	}
	return &healthService{
		serviceName: serviceName,
		version:     version,
		timeout:     timeout,
		repo:        repo,
	}
}

// Check aggregates dependency statuses into an overall health response.
func (s *healthService) Check(ctx context.Context) domain.HealthStatus {
	checks := s.repo.ProbeAll(ctx, s.timeout)
	overall := "ok"
	for _, dep := range checks {
		if dep.Status != "up" {
			overall = "degraded"
			break
		}
	}

	return domain.HealthStatus{
		Status:    overall,
		Service:   s.serviceName,
		Version:   s.version,
		Timestamp: time.Now().UTC().Format(time.RFC3339),
		Checks:    checks,
	}
}
