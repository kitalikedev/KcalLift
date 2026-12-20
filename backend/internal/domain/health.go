package domain

import "context"

// HealthChecker defines a readiness probe for an infrastructure dependency.
type HealthChecker interface {
	Check(ctx context.Context) error
}

// DependencyStatus captures the health result and latency for one dependency.
type DependencyStatus struct {
	Status    string `json:"status"`
	LatencyMS int64  `json:"latency_ms"`
	Error     string `json:"error,omitempty"`
}

// HealthStatus summarizes overall API and dependency readiness.
type HealthStatus struct {
	Status    string                      `json:"status"`
	Service   string                      `json:"service"`
	Version   string                      `json:"version"`
	Timestamp string                      `json:"timestamp"`
	Checks    map[string]DependencyStatus `json:"checks"`
}
