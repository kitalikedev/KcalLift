package handler

import (
	"bytes"
	"context"
	"encoding/json"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/infrastructure/cache"
	"github.com/kitalikedev/kcallift/backend/internal/middleware"
	"github.com/kitalikedev/kcallift/backend/internal/repository"
	"github.com/kitalikedev/kcallift/backend/internal/service"
)

func TestETagRateLimitAndOpenAPIDocs(t *testing.T) {
	gin.SetMode(gin.TestMode)
	store := cache.NewMemoryStore()

	// Cache Store set/get/prefix invalidation
	store.Set(context.Background(), "dashboard:u1:2026-12-20", "cached", time.Minute)
	if v, ok := store.Get(context.Background(), "dashboard:u1:2026-12-20"); !ok || v != "cached" {
		t.Fatalf("expected cache hit, got %q (%v)", v, ok)
	}
	store.DeleteByPrefix(context.Background(), "dashboard:u1:")
	if _, ok := store.Get(context.Background(), "dashboard:u1:2026-12-20"); ok {
		t.Fatalf("expected cache invalidated by prefix")
	}

	logger := slog.New(slog.NewJSONHandler(&bytes.Buffer{}, nil))
	healthSvc := service.NewHealthService("kcallift-api", "0.1.0", time.Second, repository.NewHealthRepository(map[string]domain.HealthChecker{}))
	r := NewRouter(RouterDeps{
		Logger:         logger,
		AllowedOrigins: []string{"http://localhost:3000"},
		HealthHandler:  NewHealthHandler(healthSvc),
		CacheStore:     store,
	})
	r.GET("/api/v1/etag-test", middleware.ETag(), func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"ok": true})
	})
	r.GET("/api/v1/limited", middleware.RateLimit(store, "test", 2, time.Minute), func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"ok": true})
	})

	// ETag 200 -> 304
	rec1 := httptest.NewRecorder()
	r.ServeHTTP(rec1, httptest.NewRequest(http.MethodGet, "/api/v1/etag-test", nil))
	etag := rec1.Header().Get("ETag")
	if rec1.Code != http.StatusOK || etag == "" {
		t.Fatalf("expected 200 with ETag, got %d etag=%q", rec1.Code, etag)
	}
	req2 := httptest.NewRequest(http.MethodGet, "/api/v1/etag-test", nil)
	req2.Header.Set("If-None-Match", etag)
	rec2 := httptest.NewRecorder()
	r.ServeHTTP(rec2, req2)
	if rec2.Code != http.StatusNotModified {
		t.Fatalf("expected 304 on matching ETag, got %d", rec2.Code)
	}

	// Rate limit 2 allowed, 3rd returns 429
	for i := 0; i < 2; i++ {
		rec := httptest.NewRecorder()
		r.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/v1/limited", nil))
		if rec.Code != http.StatusOK {
			t.Fatalf("request %d expected 200, got %d", i+1, rec.Code)
		}
	}
	rec429 := httptest.NewRecorder()
	r.ServeHTTP(rec429, httptest.NewRequest(http.MethodGet, "/api/v1/limited", nil))
	if rec429.Code != http.StatusTooManyRequests {
		t.Fatalf("expected 429 after exceeding limit, got %d", rec429.Code)
	}

	// OpenAPI JSON & Scalar UI
	recSpec := httptest.NewRecorder()
	r.ServeHTTP(recSpec, httptest.NewRequest(http.MethodGet, "/docs/openapi.json", nil))
	if recSpec.Code != http.StatusOK {
		t.Fatalf("expected 200 openapi.json, got %d", recSpec.Code)
	}
	var doc map[string]any
	if err := json.Unmarshal(recSpec.Body.Bytes(), &doc); err != nil || doc["openapi"] != "3.0.3" {
		t.Fatalf("invalid openapi.json: %v", err)
	}

	recUI := httptest.NewRecorder()
	r.ServeHTTP(recUI, httptest.NewRequest(http.MethodGet, "/docs", nil))
	if recUI.Code != http.StatusOK || !strings.Contains(recUI.Body.String(), "/docs/openapi.json") {
		t.Fatalf("expected Scalar UI HTML referencing /docs/openapi.json")
	}
}
