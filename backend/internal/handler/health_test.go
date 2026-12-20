package handler

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/handler/response"
	"github.com/kitalikedev/kcallift/backend/internal/repository"
	"github.com/kitalikedev/kcallift/backend/internal/service"
)

type fnChecker func(ctx context.Context) error

func (f fnChecker) Check(ctx context.Context) error { return f(ctx) }

func newTestRouter(t *testing.T, checkers map[string]domain.HealthChecker) (*gin.Engine, *bytes.Buffer) {
	t.Helper()
	gin.SetMode(gin.TestMode)
	var logBuf bytes.Buffer
	logger := slog.New(slog.NewJSONHandler(&logBuf, nil))
	repo := repository.NewHealthRepository(checkers)
	healthSvc := service.NewHealthService("kcallift-api", "0.1.0", time.Second, repo)
	router := NewRouter(RouterDeps{
		Logger:         logger,
		AllowedOrigins: []string{"http://localhost:3000"},
		HealthHandler:  NewHealthHandler(healthSvc),
	})
	return router, &logBuf
}

func TestHealthEndpointHealthy(t *testing.T) {
	router, _ := newTestRouter(t, map[string]domain.HealthChecker{
		"postgres": fnChecker(func(context.Context) error { return nil }),
		"redis":    fnChecker(func(context.Context) error { return nil }),
	})

	req := httptest.NewRequest(http.MethodGet, "/health", nil)
	req.Header.Set("X-Request-ID", "req_test_123")
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d body=%s", rec.Code, rec.Body.String())
	}
	if rec.Header().Get("X-Request-ID") != "req_test_123" {
		t.Fatalf("expected X-Request-ID propagated, got %q", rec.Header().Get("X-Request-ID"))
	}
	if rec.Header().Get("X-Content-Type-Options") != "nosniff" {
		t.Fatalf("expected nosniff security header")
	}

	var env response.Envelope[domain.HealthStatus]
	if err := json.Unmarshal(rec.Body.Bytes(), &env); err != nil {
		t.Fatalf("unmarshal envelope: %v", err)
	}
	if env.Error != nil || env.Data == nil || env.Data.Status != "ok" {
		t.Fatalf("unexpected envelope: %+v", env)
	}
	if env.Meta.RequestID != "req_test_123" {
		t.Fatalf("expected meta.request_id req_test_123, got %q", env.Meta.RequestID)
	}
}

func TestHealthEndpointDegraded(t *testing.T) {
	router, _ := newTestRouter(t, map[string]domain.HealthChecker{
		"postgres": fnChecker(func(context.Context) error { return nil }),
		"redis":    fnChecker(func(context.Context) error { return errors.New("dial tcp timeout") }),
	})

	req := httptest.NewRequest(http.MethodGet, "/health", nil)
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusServiceUnavailable {
		t.Fatalf("expected 503, got %d body=%s", rec.Code, rec.Body.String())
	}

	var env response.Envelope[domain.HealthStatus]
	if err := json.Unmarshal(rec.Body.Bytes(), &env); err != nil {
		t.Fatalf("unmarshal envelope: %v", err)
	}
	if env.Error == nil || env.Error.Code != "SERVICE_DEGRADED" {
		t.Fatalf("expected SERVICE_DEGRADED error, got %+v", env.Error)
	}
	if env.Data == nil || env.Data.Status != "degraded" {
		t.Fatalf("expected degraded payload, got %+v", env.Data)
	}
}

func TestRouterNotFoundMethodNotAllowedCORSAndRecovery(t *testing.T) {
	router, _ := newTestRouter(t, map[string]domain.HealthChecker{})
	router.GET("/panic", func(_ *gin.Context) { panic("boom") })

	// 404 JSON envelope + generated safe request ID
	req404 := httptest.NewRequest(http.MethodGet, "/unknown", nil)
	req404.Header.Set("X-Request-ID", "bad id with spaces!")
	rec404 := httptest.NewRecorder()
	router.ServeHTTP(rec404, req404)
	if rec404.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d", rec404.Code)
	}
	if gotID := rec404.Header().Get("X-Request-ID"); gotID == "" || gotID == "bad id with spaces!" {
		t.Fatalf("expected unsafe request ID to be replaced, got %q", gotID)
	}

	// 405 JSON envelope
	req405 := httptest.NewRequest(http.MethodPost, "/health", nil)
	rec405 := httptest.NewRecorder()
	router.ServeHTTP(rec405, req405)
	if rec405.Code != http.StatusMethodNotAllowed {
		t.Fatalf("expected 405, got %d", rec405.Code)
	}

	// CORS allowed preflight
	reqCORS := httptest.NewRequest(http.MethodOptions, "/health", nil)
	reqCORS.Header.Set("Origin", "http://localhost:3000")
	recCORS := httptest.NewRecorder()
	router.ServeHTTP(recCORS, reqCORS)
	if recCORS.Code != http.StatusNoContent {
		t.Fatalf("expected 204 preflight, got %d", recCORS.Code)
	}
	if recCORS.Header().Get("Access-Control-Allow-Origin") != "http://localhost:3000" {
		t.Fatalf("expected allowed origin header")
	}

	// CORS disallowed origin
	reqBadCORS := httptest.NewRequest(http.MethodGet, "/health", nil)
	reqBadCORS.Header.Set("Origin", "https://evil.example")
	recBadCORS := httptest.NewRecorder()
	router.ServeHTTP(recBadCORS, reqBadCORS)
	if recBadCORS.Header().Get("Access-Control-Allow-Origin") != "" {
		t.Fatalf("expected disallowed origin to be omitted")
	}

	// Panic recovery -> 500 envelope
	reqPanic := httptest.NewRequest(http.MethodGet, "/panic", nil)
	recPanic := httptest.NewRecorder()
	router.ServeHTTP(recPanic, reqPanic)
	if recPanic.Code != http.StatusInternalServerError {
		t.Fatalf("expected 500 on panic, got %d", recPanic.Code)
	}
	var env response.Envelope[any]
	if err := json.Unmarshal(recPanic.Body.Bytes(), &env); err != nil {
		t.Fatalf("unmarshal panic envelope: %v", err)
	}
	if env.Error == nil || env.Error.Code != "INTERNAL_ERROR" {
		t.Fatalf("expected INTERNAL_ERROR envelope, got %+v", env)
	}
}
