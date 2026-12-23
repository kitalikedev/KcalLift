package storage

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestHealthChecker(t *testing.T) {
	t.Run("healthy endpoint returns nil", func(t *testing.T) {
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path != "/minio/health/live" {
				t.Errorf("unexpected path: %s", r.URL.Path)
			}
			w.WriteHeader(http.StatusOK)
		}))
		defer srv.Close()

		checker := NewHealthChecker(srv.URL)
		if err := checker.Check(context.Background()); err != nil {
			t.Fatalf("expected nil error, got %v", err)
		}
	})

	t.Run("non-200 status returns error", func(t *testing.T) {
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
			w.WriteHeader(http.StatusServiceUnavailable)
		}))
		defer srv.Close()

		checker := NewHealthChecker(srv.URL)
		if err := checker.Check(context.Background()); err == nil {
			t.Fatalf("expected error on 503 response")
		}
	})

	t.Run("empty endpoint returns error", func(t *testing.T) {
		checker := NewHealthChecker("")
		if err := checker.Check(context.Background()); err == nil {
			t.Fatalf("expected error on empty endpoint")
		}
	})
}

func TestLocalHealthChecker(t *testing.T) {
	checker := NewLocalHealthChecker(t.TempDir())
	if err := checker.Check(context.Background()); err != nil {
		t.Fatalf("expected writable temp dir to succeed, got %v", err)
	}

	canceled, cancel := context.WithCancel(context.Background())
	cancel()
	if err := checker.Check(canceled); err == nil {
		t.Fatalf("expected error on canceled context")
	}

	emptyChecker := NewLocalHealthChecker("")
	if err := emptyChecker.Check(context.Background()); err == nil {
		t.Fatalf("expected error on empty baseDir")
	}
}
