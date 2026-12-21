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

type memWorkoutRepo struct {
	mu          sync.Mutex
	programs    map[string]domain.WorkoutProgram
	completions map[uuid.UUID]domain.WorkoutCompletion
	foods       []domain.FoodReference
}

func newMemWorkoutRepo() *memWorkoutRepo {
	return &memWorkoutRepo{
		programs: map[string]domain.WorkoutProgram{
			"prog-ul-4d": {
				ID: "prog-ul-4d", Name: "Upper / Lower 4-Day", Goal: "cut",
				ExperienceLevel: "intermediate", Equipment: "full_gym", DaysPerWeek: 4, IsActive: true,
				Sessions: []domain.WorkoutProgramExercise{{DayIndex: 1, SessionTitle: "Upper Body A"}},
			},
		},
		completions: make(map[uuid.UUID]domain.WorkoutCompletion),
		foods: []domain.FoodReference{
			{ID: uuid.New(), Name: "Chicken Breast", ProteinG: 46, CaloriesPerServing: 248},
			{ID: uuid.New(), Name: "Greek Yogurt", ProteinG: 22, CaloriesPerServing: 215},
		},
	}
}

func (m *memWorkoutRepo) ListActivePrograms(context.Context) ([]domain.WorkoutProgram, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	var out []domain.WorkoutProgram
	for _, p := range m.programs {
		if p.IsActive {
			out = append(out, p)
		}
	}
	return out, nil
}
func (m *memWorkoutRepo) CreateProgram(_ context.Context, p *domain.WorkoutProgram) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.programs[p.ID] = *p
	return nil
}
func (m *memWorkoutRepo) UpdateProgram(_ context.Context, p *domain.WorkoutProgram) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if _, ok := m.programs[p.ID]; !ok {
		return domain.ErrNotFound
	}
	m.programs[p.ID] = *p
	return nil
}
func (m *memWorkoutRepo) DeleteProgram(_ context.Context, id string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if _, ok := m.programs[id]; !ok {
		return domain.ErrNotFound
	}
	delete(m.programs, id)
	return nil
}
func (m *memWorkoutRepo) ListCompletions(_ context.Context, userID uuid.UUID, weekStart string) ([]domain.WorkoutCompletion, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	var out []domain.WorkoutCompletion
	for _, c := range m.completions {
		if c.UserID == userID && (weekStart == "" || c.WeekStartDate == weekStart) {
			out = append(out, c)
		}
	}
	return out, nil
}
func (m *memWorkoutRepo) UpsertCompletion(_ context.Context, c *domain.WorkoutCompletion) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.completions[c.ID] = *c
	return nil
}
func (m *memWorkoutRepo) DeleteCompletionOwned(_ context.Context, userID, completionID uuid.UUID) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	c, ok := m.completions[completionID]
	if !ok {
		return domain.ErrNotFound
	}
	if c.UserID != userID {
		return domain.ErrForbidden
	}
	delete(m.completions, completionID)
	return nil
}
func (m *memWorkoutRepo) ListFoodReferences(context.Context) ([]domain.FoodReference, error) {
	return m.foods, nil
}

func TestWorkoutsAdminRBACAndDashboardSummary(t *testing.T) {
	gin.SetMode(gin.TestMode)
	logger := slog.New(slog.NewJSONHandler(&bytes.Buffer{}, nil))
	tm := service.NewTokenManager("test-secret-key-at-least-32-chars", 15*time.Minute, time.Hour)

	profileRepo := newMemProfileRepo()
	mealRepo := newMemMealRepo()
	workoutRepo := newMemWorkoutRepo()
	userID := uuid.New()
	_ = profileRepo.Upsert(context.Background(), &domain.Profile{
		UserID: userID, DisplayName: "Alex", Sex: "male", Age: 26, HeightCM: 174, CurrentWeightKG: 74.5,
		ActivityLevel: "moderate", Goal: "cut", ExperienceLevel: "intermediate", Equipment: "full_gym",
		WorkoutDaysPerWeek: 4, TargetCalories: 2250, TargetProteinG: 175, TargetCarbsG: 230, TargetFatG: 70,
	})
	_ = mealRepo.Create(context.Background(), &domain.MealLog{
		ID: uuid.New(), UserID: userID, LoggedDate: "2026-12-21", MealType: "lunch",
		Title: "Chicken Rice", TotalCalories: 640, TotalProteinG: 52, TotalCarbsG: 68, TotalFatG: 14,
	})

	cacheStore := cache.NewMemoryStore()
	scorer := domain.NewRuleBasedWorkoutScorer()
	insightEngine := domain.NewClosedLoopInsightEngine()
	workoutSvc := service.NewWorkoutService(workoutRepo, profileRepo, nil, scorer, cacheStore)
	dashSvc := service.NewDashboardService(profileRepo, mealRepo, workoutRepo, workoutRepo, scorer, insightEngine, cacheStore)
	healthSvc := service.NewHealthService("kcallift-api", "0.1.0", time.Second, repository.NewHealthRepository(map[string]domain.HealthChecker{}))

	r := NewRouter(RouterDeps{
		Logger:           logger,
		AllowedOrigins:   []string{"http://localhost:3000"},
		HealthHandler:    NewHealthHandler(healthSvc),
		WorkoutHandler:   NewWorkoutHandler(workoutSvc),
		DashboardHandler: NewDashboardHandler(dashSvc),
		TokenManager:     tm,
	})

	userTok, _, _ := tm.IssueAccessToken(domain.User{ID: userID, Email: "alex@example.com", Role: "user", Scopes: domain.StringList(domain.StandardUserScopes())})
	adminTok, _, _ := tm.IssueAccessToken(domain.User{ID: uuid.New(), Email: "admin@example.com", Role: "admin", Scopes: domain.StringList{domain.ScopeAdmin}})
	userHdr := map[string]string{"Authorization": "Bearer " + userTok}
	adminHdr := map[string]string{"Authorization": "Bearer " + adminTok}

	// Regular user cannot manage programs (403)
	if rec := doJSON(r, http.MethodPost, "/api/v1/workouts/programs", map[string]any{
		"id": "prog-new", "name": "New Split", "goal": "bulk", "experience_level": "advanced",
		"equipment": "full_gym", "days_per_week": 5, "summary": "High volume split.", "is_active": true,
	}, userHdr); rec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for non-admin program create, got %d", rec.Code)
	}

	// Admin can create, update, and delete programs
	if rec := doJSON(r, http.MethodPost, "/api/v1/workouts/programs", map[string]any{
		"id": "prog-new", "name": "New Split", "goal": "bulk", "experience_level": "advanced",
		"equipment": "full_gym", "days_per_week": 5, "summary": "High volume split.", "is_active": true,
	}, adminHdr); rec.Code != http.StatusCreated {
		t.Fatalf("expected 201 for admin program create, got %d body=%s", rec.Code, rec.Body.String())
	}
	if rec := doJSON(r, http.MethodPut, "/api/v1/workouts/programs/prog-new", map[string]any{
		"id": "prog-new", "name": "Updated Split", "goal": "bulk", "experience_level": "advanced",
		"equipment": "full_gym", "days_per_week": 5, "summary": "Updated summary.", "is_active": true,
	}, adminHdr); rec.Code != http.StatusOK {
		t.Fatalf("expected 200 for admin program update, got %d", rec.Code)
	}
	if rec := doJSON(r, http.MethodDelete, "/api/v1/workouts/programs/prog-new", nil, adminHdr); rec.Code != http.StatusOK {
		t.Fatalf("expected 200 for admin program delete, got %d", rec.Code)
	}

	// Recommendations cache MISS -> HIT, then completion invalidates cache
	recRec := doJSON(r, http.MethodGet, "/api/v1/workouts/recommendations", nil, userHdr)
	if recRec.Code != http.StatusOK {
		t.Fatalf("expected 200 recommendation, got %d", recRec.Code)
	}
	var recEnv1 response.Envelope[domain.WorkoutRecommendation]
	_ = json.Unmarshal(recRec.Body.Bytes(), &recEnv1)
	if recEnv1.Meta.Cache != service.CacheMiss {
		t.Fatalf("expected recommendation cache MISS, got %q", recEnv1.Meta.Cache)
	}
	recRec2 := doJSON(r, http.MethodGet, "/api/v1/workouts/recommendations", nil, userHdr)
	var recEnv2 response.Envelope[domain.WorkoutRecommendation]
	_ = json.Unmarshal(recRec2.Body.Bytes(), &recEnv2)
	if recEnv2.Meta.Cache != service.CacheHit {
		t.Fatalf("expected recommendation cache HIT, got %q", recEnv2.Meta.Cache)
	}

	recComp := doJSON(r, http.MethodPost, "/api/v1/workouts/completions", map[string]any{
		"program_id": "prog-ul-4d", "session_day_index": 1, "week_start_date": "2026-12-21",
	}, userHdr)
	if recComp.Code != http.StatusCreated {
		t.Fatalf("expected 201 mark complete, got %d", recComp.Code)
	}
	var compEnv response.Envelope[domain.WorkoutCompletion]
	_ = json.Unmarshal(recComp.Body.Bytes(), &compEnv)

	// Closed-Loop Dashboard Summary (2026-12-21 is Monday -> Day 1 Upper Body A completed!): MISS -> HIT
	recDash := doJSON(r, http.MethodGet, "/api/v1/dashboard/summary?date=2026-12-21", nil, userHdr)
	if recDash.Code != http.StatusOK {
		t.Fatalf("expected 200 dashboard summary, got %d body=%s", recDash.Code, recDash.Body.String())
	}
	var dashEnv response.Envelope[domain.DashboardSummary]
	_ = json.Unmarshal(recDash.Body.Bytes(), &dashEnv)
	if dashEnv.Meta.Cache != service.CacheMiss || dashEnv.Data.ConsumedCalories != 640 || !dashEnv.Data.TrainingContext.CompletedToday || len(dashEnv.Data.SevenDayTrend) != 7 {
		t.Fatalf("unexpected dashboard summary: %+v meta=%+v", dashEnv.Data, dashEnv.Meta)
	}
	recDash2 := doJSON(r, http.MethodGet, "/api/v1/dashboard/summary?date=2026-12-21", nil, userHdr)
	var dashEnv2 response.Envelope[domain.DashboardSummary]
	_ = json.Unmarshal(recDash2.Body.Bytes(), &dashEnv2)
	if dashEnv2.Meta.Cache != service.CacheHit {
		t.Fatalf("expected dashboard summary cache HIT, got %q", dashEnv2.Meta.Cache)
	}

	// Delete completion invalidates dashboard cache -> next read is MISS with CompletedToday=false
	if rec := doJSON(r, http.MethodDelete, "/api/v1/workouts/completions/"+compEnv.Data.ID.String(), nil, userHdr); rec.Code != http.StatusOK {
		t.Fatalf("expected 200 delete completion, got %d", rec.Code)
	}
	recDash3 := doJSON(r, http.MethodGet, "/api/v1/dashboard/summary?date=2026-12-21", nil, userHdr)
	var dashEnv3 response.Envelope[domain.DashboardSummary]
	_ = json.Unmarshal(recDash3.Body.Bytes(), &dashEnv3)
	if dashEnv3.Meta.Cache != service.CacheMiss || dashEnv3.Data.TrainingContext.CompletedToday {
		t.Fatalf("expected cache MISS and CompletedToday=false after delete, got meta=%+v ctx=%+v", dashEnv3.Meta, dashEnv3.Data.TrainingContext)
	}
}
