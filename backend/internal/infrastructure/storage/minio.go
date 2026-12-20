package storage

import (
	"context"
	"fmt"
	"net/http"
	"strings"
	"time"
)

// HealthChecker probes an S3-compatible MinIO endpoint for liveness.
type HealthChecker struct {
	endpoint string
	client   *http.Client
}

// NewHealthChecker builds a lightweight HTTP health probe for MinIO.
func NewHealthChecker(endpoint string) *HealthChecker {
	return &HealthChecker{
		endpoint: strings.TrimRight(endpoint, "/"),
		client: &http.Client{
			Timeout: 2 * time.Second,
		},
	}
}

// Check calls GET /minio/health/live using the caller context.
func (h *HealthChecker) Check(ctx context.Context) error {
	if h == nil || h.endpoint == "" {
		return fmt.Errorf("storage endpoint is empty")
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, h.endpoint+"/minio/health/live", nil)
	if err != nil {
		return fmt.Errorf("build storage health request: %w", err)
	}
	resp, err := h.client.Do(req)
	if err != nil {
		return fmt.Errorf("storage health request failed: %w", err)
	}
	defer func() { _ = resp.Body.Close() }()
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("storage returned unexpected status %d", resp.StatusCode)
	}
	return nil
}
