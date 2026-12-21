package handler

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/handler/response"
	"github.com/kitalikedev/kcallift/backend/internal/infrastructure/storage"
	"github.com/kitalikedev/kcallift/backend/internal/repository"
	"github.com/kitalikedev/kcallift/backend/internal/service"
)

type failingAnalyzer struct{ calls int }

func (f *failingAnalyzer) Analyze(context.Context, domain.AnalyzeMealInput) (domain.AnalyzeMealResult, error) {
	f.calls++
	return domain.AnalyzeMealResult{}, errors.New("upstream timeout")
}

func TestAIAnalyzeFallbackAndMIMEValidation(t *testing.T) {
	gin.SetMode(gin.TestMode)
	logger := slog.New(slog.NewJSONHandler(&bytes.Buffer{}, nil))
	tm := service.NewTokenManager("test-secret-key-at-least-32-chars", 15*time.Minute, time.Hour)
	analyzer := &failingAnalyzer{}
	pool := service.NewUploadWorkerPool(storage.NewLocalObjectStorage(t.TempDir()), logger, 2, 8)
	defer pool.Shutdown()

	aiSvc := service.NewAIAnalysisService(analyzer, newMemWorkoutRepo(), pool, 200*time.Millisecond)
	healthSvc := service.NewHealthService("kcallift-api", "0.1.0", time.Second, repository.NewHealthRepository(map[string]domain.HealthChecker{}))
	r := NewRouter(RouterDeps{
		Logger:         logger,
		AllowedOrigins: []string{"http://localhost:3000"},
		HealthHandler:  NewHealthHandler(healthSvc),
		AIHandler:      NewAIHandler(aiSvc),
		TokenManager:   tm,
	})

	tok, _, _ := tm.IssueAccessToken(domain.User{ID: uuid.New(), Email: "alex@example.com", Role: "user", Scopes: domain.StringList(domain.StandardUserScopes())})
	hdr := map[string]string{"Authorization": "Bearer " + tok}

	// Upstream failure triggers 1 retry (2 total calls) then Demo Fallback
	recFB := doJSON(r, http.MethodPost, "/api/v1/ai/analyze-meal", map[string]any{"note": "Grilled Chicken Breast"}, hdr)
	if recFB.Code != http.StatusOK {
		t.Fatalf("expected 200 fallback response, got %d body=%s", recFB.Code, recFB.Body.String())
	}
	var fbEnv response.Envelope[domain.AnalyzeMealResult]
	_ = json.Unmarshal(recFB.Body.Bytes(), &fbEnv)
	if !fbEnv.Data.IsFallback || analyzer.calls != 2 {
		t.Fatalf("expected fallback=true and 2 attempts (1 retry), got fallback=%v calls=%d", fbEnv.Data.IsFallback, analyzer.calls)
	}

	// Disguised text file uploaded as .jpg must fail magic-byte validation (400)
	var mpBad bytes.Buffer
	mw := multipart.NewWriter(&mpBad)
	_ = mw.WriteField("note", "pho bo")
	fw, _ := mw.CreateFormFile("image", "fake.jpg")
	_, _ = fw.Write([]byte("this is plain text not a jpeg"))
	_ = mw.Close()

	reqBad := httptest.NewRequest(http.MethodPost, "/api/v1/ai/analyze-meal", &mpBad)
	reqBad.Header.Set("Content-Type", mw.FormDataContentType())
	reqBad.Header.Set("Authorization", "Bearer "+tok)
	recBad := httptest.NewRecorder()
	r.ServeHTTP(recBad, reqBad)
	if recBad.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 rejecting spoofed image MIME, got %d body=%s", recBad.Code, recBad.Body.String())
	}

	// Valid WebP magic bytes succeed and enqueue upload
	webpBytes := append([]byte("RIFF\x24\x00\x00\x00WEBPVP8 "), make([]byte, 32)...)
	var mpOK bytes.Buffer
	mwOK := multipart.NewWriter(&mpOK)
	_ = mwOK.WriteField("force_fallback", "true")
	_ = mwOK.WriteField("note", "chicken")
	fwOK, _ := mwOK.CreateFormFile("image", "meal.webp")
	_, _ = fwOK.Write(webpBytes)
	_ = mwOK.Close()

	reqOK := httptest.NewRequest(http.MethodPost, "/api/v1/ai/analyze-meal", &mpOK)
	reqOK.Header.Set("Content-Type", mwOK.FormDataContentType())
	reqOK.Header.Set("Authorization", "Bearer "+tok)
	recOK := httptest.NewRecorder()
	r.ServeHTTP(recOK, reqOK)
	if recOK.Code != http.StatusOK {
		t.Fatalf("expected 200 valid WebP upload, got %d body=%s", recOK.Code, recOK.Body.String())
	}
	var okEnv response.Envelope[domain.AnalyzeMealResult]
	_ = json.Unmarshal(recOK.Body.Bytes(), &okEnv)
	if okEnv.Data.ImageKey == nil || *okEnv.Data.ImageKey == "" {
		t.Fatalf("expected image_key returned for valid WebP upload")
	}

	// Oversized multipart body (> 6MB) returns 413 FILE_TOO_LARGE via *http.MaxBytesError
	var mpBig bytes.Buffer
	mwBig := multipart.NewWriter(&mpBig)
	fwBig, _ := mwBig.CreateFormFile("image", "huge.webp")
	_, _ = fwBig.Write(make([]byte, 6*1024*1024+128))
	_ = mwBig.Close()

	reqBig := httptest.NewRequest(http.MethodPost, "/api/v1/ai/analyze-meal", &mpBig)
	reqBig.Header.Set("Content-Type", mwBig.FormDataContentType())
	reqBig.Header.Set("Authorization", "Bearer "+tok)
	recBig := httptest.NewRecorder()
	r.ServeHTTP(recBig, reqBig)
	if recBig.Code != http.StatusRequestEntityTooLarge {
		t.Fatalf("expected 413 FILE_TOO_LARGE for >6MB upload, got %d body=%s", recBig.Code, recBig.Body.String())
	}
}
