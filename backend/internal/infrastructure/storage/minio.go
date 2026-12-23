package storage

import (
	"context"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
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

// LocalHealthChecker verifies that the local upload directory is writable when S3 is unconfigured.
type LocalHealthChecker struct {
	baseDir string
}

// NewLocalHealthChecker constructs a LocalHealthChecker rooted at baseDir.
func NewLocalHealthChecker(baseDir string) *LocalHealthChecker {
	trimmed := strings.TrimSpace(baseDir)
	if trimmed == "" {
		return &LocalHealthChecker{}
	}
	return &LocalHealthChecker{baseDir: filepath.Clean(trimmed)}
}

// Check creates and removes a temporary probe file inside baseDir.
func (h *LocalHealthChecker) Check(ctx context.Context) error {
	if err := ctx.Err(); err != nil {
		return err
	}
	if h == nil || h.baseDir == "" {
		return fmt.Errorf("local upload directory is empty")
	}
	if err := os.MkdirAll(h.baseDir, 0o750); err != nil {
		return fmt.Errorf("create upload directory: %w", err)
	}
	probe, err := os.CreateTemp(h.baseDir, ".health-*")
	if err != nil {
		return fmt.Errorf("create storage health probe: %w", err)
	}
	name := probe.Name()
	_ = probe.Close()
	if err := os.Remove(name); err != nil {
		return fmt.Errorf("remove storage health probe: %w", err)
	}
	return nil
}
