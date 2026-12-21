package handler

import (
	"bytes"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/infrastructure/observability"
	"github.com/kitalikedev/kcallift/backend/internal/repository"
	"github.com/kitalikedev/kcallift/backend/internal/service"
)

func TestMetricsAndAdminGuardedPprof(t *testing.T) {
	gin.SetMode(gin.TestMode)
	logger := slog.New(slog.NewJSONHandler(&bytes.Buffer{}, nil))
	tm := service.NewTokenManager("test-secret-key-at-least-32-chars", 15*time.Minute, time.Hour)
	metrics := observability.NewMetrics()
	healthSvc := service.NewHealthService("kcallift-api", "0.1.0", time.Second, repository.NewHealthRepository(map[string]domain.HealthChecker{}))

	r := NewRouter(RouterDeps{
		Logger:         logger,
		AllowedOrigins: []string{"http://localhost:3000"},
		HealthHandler:  NewHealthHandler(healthSvc),
		TokenManager:   tm,
		Metrics:        metrics,
		EnablePprof:    true,
	})

	recMetrics := httptest.NewRecorder()
	r.ServeHTTP(recMetrics, httptest.NewRequest(http.MethodGet, "/metrics", nil))
	if recMetrics.Code != http.StatusOK || !strings.Contains(recMetrics.Body.String(), "http_requests_total") {
		t.Fatalf("unexpected /metrics response: %d %s", recMetrics.Code, recMetrics.Body.String())
	}

	userTok, _, _ := tm.IssueAccessToken(domain.User{ID: uuid.New(), Email: "u@test.local", Role: "user", Scopes: domain.StringList(domain.StandardUserScopes())})
	adminTok, _, _ := tm.IssueAccessToken(domain.User{ID: uuid.New(), Email: "a@test.local", Role: "admin", Scopes: domain.StringList{domain.ScopeAdmin}})

	reqUser := httptest.NewRequest(http.MethodGet, "/debug/pprof/", nil)
	reqUser.Header.Set("Authorization", "Bearer "+userTok)
	recUser := httptest.NewRecorder()
	r.ServeHTTP(recUser, reqUser)
	if recUser.Code != http.StatusForbidden {
		t.Fatalf("expected 403 non-admin pprof, got %d", recUser.Code)
	}

	reqAdmin := httptest.NewRequest(http.MethodGet, "/debug/pprof/", nil)
	reqAdmin.Header.Set("Authorization", "Bearer "+adminTok)
	recAdmin := httptest.NewRecorder()
	r.ServeHTTP(recAdmin, reqAdmin)
	if recAdmin.Code != http.StatusOK {
		t.Fatalf("expected 200 admin pprof, got %d", recAdmin.Code)
	}

	// Typed-nil observability.Metrics must not panic and renders zero exposition safely.
	var typedNil *observability.Metrics
	rNil := NewRouter(RouterDeps{
		Logger:         logger,
		AllowedOrigins: []string{"http://localhost:3000"},
		HealthHandler:  NewHealthHandler(healthSvc),
		Metrics:        typedNil,
	})
	recNil := httptest.NewRecorder()
	rNil.ServeHTTP(recNil, httptest.NewRequest(http.MethodGet, "/metrics", nil))
	if recNil.Code != http.StatusOK || !strings.Contains(recNil.Body.String(), "http_requests_total 0") {
		t.Fatalf("unexpected typed-nil /metrics response: %d %s", recNil.Code, recNil.Body.String())
	}
}
