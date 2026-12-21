package handler

import (
	"bytes"
	"context"
	"encoding/json"
	"log/slog"
	"net/http"
	"sync"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/handler/response"
	"github.com/kitalikedev/kcallift/backend/internal/infrastructure/cache"
	"github.com/kitalikedev/kcallift/backend/internal/repository"
	"github.com/kitalikedev/kcallift/backend/internal/service"
)

type memProfileRepo struct {
	mu       sync.Mutex
	profiles map[uuid.UUID]domain.Profile
	weights  map[uuid.UUID][]domain.WeightLog
}

func newMemProfileRepo() *memProfileRepo {
	return &memProfileRepo{
		profiles: make(map[uuid.UUID]domain.Profile),
		weights:  make(map[uuid.UUID][]domain.WeightLog),
	}
}

func (m *memProfileRepo) GetByUserID(_ context.Context, userID uuid.UUID) (*domain.Profile, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	p, ok := m.profiles[userID]
	if !ok {
		return nil, domain.ErrNotFound
	}
	return &p, nil
}

func (m *memProfileRepo) Upsert(_ context.Context, profile *domain.Profile) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.profiles[profile.UserID] = *profile
	return nil
}

func (m *memProfileRepo) ListWeights(_ context.Context, userID uuid.UUID, _ int) ([]domain.WeightLog, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	return append([]domain.WeightLog{}, m.weights[userID]...), nil
}

func (m *memProfileRepo) LogWeightWithProfileUpdate(
	_ context.Context,
	entry *domain.WeightLog,
	recalc func(p *domain.Profile, weightKG float64) error,
) (*domain.WeightLog, *domain.Profile, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	p, ok := m.profiles[entry.UserID]
	if !ok {
		return nil, nil, domain.ErrNotFound
	}
	if err := recalc(&p, entry.WeightKG); err != nil {
		return nil, nil, err
	}
	m.profiles[entry.UserID] = p
	m.weights[entry.UserID] = append([]domain.WeightLog{*entry}, m.weights[entry.UserID]...)
	return entry, &p, nil
}

func TestProfileAndWeightsFlow(t *testing.T) {
	gin.SetMode(gin.TestMode)
	logger := slog.New(slog.NewJSONHandler(&bytes.Buffer{}, nil))
	tm := service.NewTokenManager("test-secret-key-at-least-32-chars", 15*time.Minute, time.Hour)
	cacheStore := cache.NewMemoryStore()
	profileSvc := service.NewProfileService(newMemProfileRepo(), domain.NewMifflinStJeorCalculator(), cacheStore)
	healthSvc := service.NewHealthService("kcallift-api", "0.1.0", time.Second, repository.NewHealthRepository(map[string]domain.HealthChecker{}))

	r := NewRouter(RouterDeps{
		Logger:         logger,
		AllowedOrigins: []string{"http://localhost:3000"},
		HealthHandler:  NewHealthHandler(healthSvc),
		ProfileHandler: NewProfileHandler(profileSvc),
		TokenManager:   tm,
	})

	user := domain.User{
		ID:     uuid.New(),
		Email:  "alex@example.com",
		Role:   "user",
		Scopes: domain.StringList(domain.StandardUserScopes()),
	}
	tok, _, err := tm.IssueAccessToken(user)
	if err != nil {
		t.Fatalf("issue token: %v", err)
	}
	hdr := map[string]string{"Authorization": "Bearer " + tok}

	// GET missing profile -> 404
	if rec := doJSON(r, http.MethodGet, "/api/v1/profile", nil, hdr); rec.Code != http.StatusNotFound {
		t.Fatalf("expected 404 before onboarding, got %d", rec.Code)
	}

	// Pre-populate cached dashboard entry and verify profile update invalidates it
	cacheKey := "dashboard:" + user.ID.String() + ":2026-12-20"
	cacheStore.Set(context.Background(), cacheKey, `{"cached":true}`, time.Minute)

	// PUT valid profile -> 200 with server-computed TDEE
	recUpd := doJSON(r, http.MethodPut, "/api/v1/profile", map[string]any{
		"display_name":          "<b>Alex</b> Morgan",
		"sex":                   "male",
		"age":                   26,
		"height_cm":             174,
		"current_weight_kg":     74.5,
		"activity_level":        "moderate",
		"goal":                  "cut",
		"experience_level":      "intermediate",
		"equipment":             "full_gym",
		"workout_days_per_week": 4,
		"onboarding_completed":  true,
	}, hdr)
	if recUpd.Code != http.StatusOK {
		t.Fatalf("expected 200 on profile update, got %d body=%s", recUpd.Code, recUpd.Body.String())
	}
	var pEnv response.Envelope[domain.Profile]
	_ = json.Unmarshal(recUpd.Body.Bytes(), &pEnv)
	if pEnv.Data.BMR != 1708 || pEnv.Data.TDEE != 2647 || pEnv.Data.DisplayName != "Alex Morgan" {
		t.Fatalf("unexpected profile computed: %+v", pEnv.Data)
	}
	if _, ok := cacheStore.Get(context.Background(), cacheKey); ok {
		t.Fatalf("expected profile update to invalidate user dashboard cache")
	}

	// Re-populate cache and verify weight log invalidates it
	cacheStore.Set(context.Background(), cacheKey, `{"cached":true}`, time.Minute)

	// POST weight check-in recalculates targets atomically
	recW := doJSON(r, http.MethodPost, "/api/v1/weights", map[string]any{
		"weight_kg":   72.0,
		"logged_date": "2026-12-20",
		"note":        "Morning fasted",
	}, hdr)
	if recW.Code != http.StatusCreated {
		t.Fatalf("expected 201 on weight log, got %d body=%s", recW.Code, recW.Body.String())
	}
	var wEnv response.Envelope[service.WeightLogResult]
	_ = json.Unmarshal(recW.Body.Bytes(), &wEnv)
	if wEnv.Data.Profile.CurrentWeightKG != 72.0 || wEnv.Data.Profile.TDEE >= 2647 {
		t.Fatalf("expected updated lower weight and TDEE, got %+v", wEnv.Data.Profile)
	}
	if _, ok := cacheStore.Get(context.Background(), cacheKey); ok {
		t.Fatalf("expected weight check-in to invalidate user dashboard cache")
	}

	// GET weights
	recList := doJSON(r, http.MethodGet, "/api/v1/weights?limit=10", nil, hdr)
	if recList.Code != http.StatusOK {
		t.Fatalf("expected 200 on weights list, got %d", recList.Code)
	}

	// Domain validation error surfaced by service maps to 400 rather than 500
	badCalcSvc := service.NewProfileService(&validationWeightRepo{}, nil, cacheStore)
	rVal := NewRouter(RouterDeps{
		Logger:         logger,
		AllowedOrigins: []string{"http://localhost:3000"},
		HealthHandler:  NewHealthHandler(healthSvc),
		ProfileHandler: NewProfileHandler(badCalcSvc),
		TokenManager:   tm,
	})
	recErr := doJSON(rVal, http.MethodPost, "/api/v1/weights", map[string]any{
		"weight_kg":   72.0,
		"logged_date": "2026-12-20",
	}, hdr)
	if recErr.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 VALIDATION_ERROR on LogWeight validation failure, got %d body=%s", recErr.Code, recErr.Body.String())
	}
}

type validationWeightRepo struct{ memProfileRepo }

func (v *validationWeightRepo) LogWeightWithProfileUpdate(
	_ context.Context,
	_ *domain.WeightLog,
	_ func(p *domain.Profile, weightKG float64) error,
) (*domain.WeightLog, *domain.Profile, error) {
	return nil, nil, domain.ErrValidation
}
