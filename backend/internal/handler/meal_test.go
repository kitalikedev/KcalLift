package handler

import (
	"bytes"
	"context"
	"encoding/json"
	"log/slog"
	"net/http"
	"strings"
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

type memMealRepo struct {
	mu    sync.Mutex
	meals map[uuid.UUID]domain.MealLog
}

func newMemMealRepo() *memMealRepo { return &memMealRepo{meals: make(map[uuid.UUID]domain.MealLog)} }

func (m *memMealRepo) List(_ context.Context, userID uuid.UUID, f domain.MealFilter) ([]domain.MealLog, int64, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	var out []domain.MealLog
	for _, meal := range m.meals {
		if meal.UserID != userID {
			continue
		}
		if f.MealType != "" && f.MealType != "all" && meal.MealType != f.MealType {
			continue
		}
		if f.MinCal != nil && meal.TotalCalories < *f.MinCal {
			continue
		}
		if f.MaxCal != nil && meal.TotalCalories > *f.MaxCal {
			continue
		}
		if f.Query != "" && !strings.Contains(strings.ToLower(meal.Title), strings.ToLower(f.Query)) {
			continue
		}
		out = append(out, meal)
	}
	return out, int64(len(out)), nil
}

func (m *memMealRepo) Create(_ context.Context, meal *domain.MealLog) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.meals[meal.ID] = *meal
	return nil
}

func (m *memMealRepo) UpdateWithItems(_ context.Context, meal *domain.MealLog) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	existing, ok := m.meals[meal.ID]
	if !ok {
		return domain.ErrNotFound
	}
	if existing.UserID != meal.UserID {
		return domain.ErrForbidden
	}
	meal.Source = existing.Source
	meal.ImageKey = existing.ImageKey
	meal.AIConfidence = existing.AIConfidence
	meal.CreatedAt = existing.CreatedAt
	m.meals[meal.ID] = *meal
	return nil
}

func (m *memMealRepo) DeleteOwned(_ context.Context, userID, mealID uuid.UUID) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	existing, ok := m.meals[mealID]
	if !ok {
		return domain.ErrNotFound
	}
	if existing.UserID != userID {
		return domain.ErrForbidden
	}
	delete(m.meals, mealID)
	return nil
}

func (m *memMealRepo) ListByDateRange(_ context.Context, userID uuid.UUID, fromDate, toDate string) ([]domain.MealLog, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	var out []domain.MealLog
	for _, meal := range m.meals {
		if meal.UserID == userID && meal.LoggedDate >= fromDate && meal.LoggedDate <= toDate {
			out = append(out, meal)
		}
	}
	return out, nil
}

type stubExerciseRepo struct{ items []domain.Exercise }

func (s stubExerciseRepo) List(_ context.Context, f domain.ExerciseFilter) ([]domain.Exercise, error) {
	var out []domain.Exercise
	for _, ex := range s.items {
		if f.MuscleGroup != "" && f.MuscleGroup != "all" && ex.MuscleGroup != f.MuscleGroup {
			continue
		}
		if f.Equipment != "" && f.Equipment != "all" && ex.Equipment != f.Equipment {
			continue
		}
		if f.Query != "" && !strings.Contains(strings.ToLower(ex.Name), strings.ToLower(f.Query)) {
			continue
		}
		out = append(out, ex)
	}
	return out, nil
}

func TestMealsCRUDAndOwnershipAndExercisesFilter(t *testing.T) {
	gin.SetMode(gin.TestMode)
	logger := slog.New(slog.NewJSONHandler(&bytes.Buffer{}, nil))
	tm := service.NewTokenManager("test-secret-key-at-least-32-chars", 15*time.Minute, time.Hour)
	cacheStore := cache.NewMemoryStore()
	mealSvc := service.NewMealService(newMemMealRepo(), cacheStore)
	exRepo := stubExerciseRepo{items: []domain.Exercise{
		{ID: uuid.New(), Name: "Barbell Bench Press", MuscleGroup: "chest", Equipment: "full_gym", Difficulty: "intermediate"},
		{ID: uuid.New(), Name: "Lat Pulldown", MuscleGroup: "back", Equipment: "full_gym", Difficulty: "beginner"},
	}}
	workoutSvc := service.NewWorkoutService(newMemWorkoutRepo(), newMemProfileRepo(), exRepo, domain.NewRuleBasedWorkoutScorer(), cacheStore)
	healthSvc := service.NewHealthService("kcallift-api", "0.1.0", time.Second, repository.NewHealthRepository(map[string]domain.HealthChecker{}))

	r := NewRouter(RouterDeps{
		Logger:         logger,
		AllowedOrigins: []string{"http://localhost:3000"},
		HealthHandler:  NewHealthHandler(healthSvc),
		MealHandler:    NewMealHandler(mealSvc),
		WorkoutHandler: NewWorkoutHandler(workoutSvc),
		TokenManager:   tm,
	})

	ownerID := uuid.New()
	ownerTok, _, _ := tm.IssueAccessToken(domain.User{ID: ownerID, Email: "owner@example.com", Role: "user", Scopes: domain.StringList(domain.StandardUserScopes())})
	otherTok, _, _ := tm.IssueAccessToken(domain.User{ID: uuid.New(), Email: "other@example.com", Role: "user", Scopes: domain.StringList(domain.StandardUserScopes())})
	ownerHdr := map[string]string{"Authorization": "Bearer " + ownerTok}
	otherHdr := map[string]string{"Authorization": "Bearer " + otherTok}

	cacheKey := "dashboard:" + ownerID.String() + ":2026-12-20"
	cacheStore.Set(context.Background(), cacheKey, `{"cached":true}`, time.Minute)

	// Create meal with 1.5x multiplier (server recomputes totals!)
	recCreate := doJSON(r, http.MethodPost, "/api/v1/meals", map[string]any{
		"logged_date":        "2026-12-20",
		"meal_type":          "lunch",
		"title":              "Beef Pho Bowl",
		"source":             "note",
		"portion_multiplier": 1.5,
		"items": []map[string]any{
			{"name": "Beef Pho", "portion_text": "1 bowl", "calories": 460, "protein_g": 34, "carbs_g": 56, "fat_g": 11, "sort_order": 0},
		},
	}, ownerHdr)
	if recCreate.Code != http.StatusCreated {
		t.Fatalf("expected 201 create meal, got %d body=%s", recCreate.Code, recCreate.Body.String())
	}
	var cEnv response.Envelope[domain.MealLog]
	_ = json.Unmarshal(recCreate.Body.Bytes(), &cEnv)
	if cEnv.Data.TotalCalories != 690 || cEnv.Data.TotalProteinG != 51 {
		t.Fatalf("expected server-computed 690 kcal / 51g P, got %+v", cEnv.Data)
	}
	if _, ok := cacheStore.Get(context.Background(), cacheKey); ok {
		t.Fatalf("expected meal create to invalidate dashboard cache")
	}
	mealID := cEnv.Data.ID.String()

	// Cross-user update and delete blocked (403)
	if rec := doJSON(r, http.MethodPut, "/api/v1/meals/"+mealID, map[string]any{
		"logged_date":        "2026-12-20",
		"meal_type":          "lunch",
		"title":              "Hijacked",
		"portion_multiplier": 1.0,
		"items": []map[string]any{
			{"name": "Water", "portion_text": "1 cup", "calories": 0, "protein_g": 0, "carbs_g": 0, "fat_g": 0, "sort_order": 0},
		},
	}, otherHdr); rec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 cross-user update, got %d", rec.Code)
	}
	if rec := doJSON(r, http.MethodDelete, "/api/v1/meals/"+mealID, nil, otherHdr); rec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 cross-user delete, got %d", rec.Code)
	}

	// Owner update succeeds, recomputes totals, and preserves source
	recUpdate := doJSON(r, http.MethodPut, "/api/v1/meals/"+mealID, map[string]any{
		"logged_date":        "2026-12-20",
		"meal_type":          "lunch",
		"title":              "Beef Pho Large",
		"portion_multiplier": 1.0,
		"items": []map[string]any{
			{"name": "Beef Pho", "portion_text": "1 large bowl", "calories": 550, "protein_g": 40, "carbs_g": 62, "fat_g": 12, "sort_order": 0},
		},
	}, ownerHdr)
	if recUpdate.Code != http.StatusOK {
		t.Fatalf("expected 200 owner update, got %d body=%s", recUpdate.Code, recUpdate.Body.String())
	}
	var uEnv response.Envelope[domain.MealLog]
	_ = json.Unmarshal(recUpdate.Body.Bytes(), &uEnv)
	if uEnv.Data.TotalCalories != 550 || uEnv.Data.Source != "note" {
		t.Fatalf("unexpected updated meal: %+v", uEnv.Data)
	}

	// Dynamic filter match & miss
	recList := doJSON(r, http.MethodGet, "/api/v1/meals?q=pho&min_cal=500&max_cal=800&meal_type=lunch", nil, ownerHdr)
	if recList.Code != http.StatusOK {
		t.Fatalf("expected 200 list meals, got %d", recList.Code)
	}
	var lEnv response.Envelope[[]domain.MealLog]
	_ = json.Unmarshal(recList.Body.Bytes(), &lEnv)
	if len(*lEnv.Data) != 1 || lEnv.Meta.Pagination.TotalItems != 1 {
		t.Fatalf("expected 1 matching meal, got %+v", lEnv)
	}

	// Owner delete succeeds and invalidates cache
	cacheStore.Set(context.Background(), cacheKey, `{"cached":true}`, time.Minute)
	if rec := doJSON(r, http.MethodDelete, "/api/v1/meals/"+mealID, nil, ownerHdr); rec.Code != http.StatusOK {
		t.Fatalf("expected 200 owner delete, got %d", rec.Code)
	}
	if _, ok := cacheStore.Get(context.Background(), cacheKey); ok {
		t.Fatalf("expected meal delete to invalidate dashboard cache")
	}

	// Exercise library dynamic filter
	recEx := doJSON(r, http.MethodGet, "/api/v1/workouts/exercises?muscle_group=chest&q=bench", nil, ownerHdr)
	if recEx.Code != http.StatusOK {
		t.Fatalf("expected 200 exercises filter, got %d", recEx.Code)
	}
	var exEnv response.Envelope[[]domain.Exercise]
	_ = json.Unmarshal(recEx.Body.Bytes(), &exEnv)
	if len(*exEnv.Data) != 1 || (*exEnv.Data)[0].Name != "Barbell Bench Press" {
		t.Fatalf("unexpected filtered exercises: %+v", exEnv.Data)
	}
}
