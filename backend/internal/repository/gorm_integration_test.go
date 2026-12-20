package repository

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/seed"
	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
)

func openTestDB(t *testing.T) *gorm.DB {
	t.Helper()
	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{})
	if err != nil {
		t.Fatalf("open sqlite memory db: %v", err)
	}
	if err := db.AutoMigrate(
		&domain.User{},
		&domain.RefreshToken{},
		&domain.Profile{},
		&domain.WeightLog{},
		&domain.FoodReference{},
		&domain.MealLog{},
		&domain.MealItem{},
		&domain.WorkoutProgram{},
		&domain.Exercise{},
		&domain.WorkoutProgramExercise{},
		&domain.WorkoutCompletion{},
	); err != nil {
		t.Fatalf("migrate sqlite schema: %v", err)
	}
	return db
}

func TestGormAuthProfileMealWorkoutRepositories(t *testing.T) {
	ctx := context.Background()
	db := openTestDB(t)

	// 1. AuthRepository lifecycle (create, duplicate, find, rotate, replay, revoke)
	authRepo := NewAuthRepository(db)
	user := &domain.User{
		ID:           uuid.New(),
		Email:        "alex@test.local",
		PasswordHash: "hashed",
		Role:         "user",
		Scopes:       domain.StringList(domain.StandardUserScopes()),
	}
	tok1 := &domain.RefreshToken{
		ID:        uuid.New(),
		UserID:    user.ID,
		TokenHash: "hash-1",
		ExpiresAt: time.Now().UTC().Add(time.Hour),
	}
	if err := authRepo.CreateUserWithToken(ctx, user, tok1); err != nil {
		t.Fatalf("CreateUserWithToken failed: %v", err)
	}
	if err := authRepo.CreateUserWithToken(ctx, &domain.User{ID: uuid.New(), Email: "alex@test.local", PasswordHash: "x", Role: "user"}, &domain.RefreshToken{ID: uuid.New(), TokenHash: "h2", ExpiresAt: time.Now().Add(time.Hour)}); !errors.Is(err, domain.ErrEmailExists) {
		t.Fatalf("expected ErrEmailExists, got %v", err)
	}
	if _, err := authRepo.FindUserByEmail(ctx, "alex@test.local"); err != nil {
		t.Fatalf("FindUserByEmail failed: %v", err)
	}
	if _, err := authRepo.FindUserByEmail(ctx, "missing@test.local"); !errors.Is(err, domain.ErrNotFound) {
		t.Fatalf("expected ErrNotFound, got %v", err)
	}
	if _, err := authRepo.FindUserByID(ctx, user.ID); err != nil {
		t.Fatalf("FindUserByID failed: %v", err)
	}
	if _, err := authRepo.FindUserByID(ctx, uuid.New()); !errors.Is(err, domain.ErrNotFound) {
		t.Fatalf("expected ErrNotFound for missing user id, got %v", err)
	}

	tok2 := &domain.RefreshToken{ID: uuid.New(), TokenHash: "hash-2", ExpiresAt: time.Now().UTC().Add(time.Hour)}
	if _, err := authRepo.RotateRefreshToken(ctx, "hash-1", tok2); err != nil {
		t.Fatalf("RotateRefreshToken failed: %v", err)
	}
	if _, err := authRepo.RotateRefreshToken(ctx, "hash-1", &domain.RefreshToken{ID: uuid.New(), TokenHash: "hash-3", ExpiresAt: time.Now().Add(time.Hour)}); !errors.Is(err, domain.ErrInvalidRefreshToken) {
		t.Fatalf("expected replay ErrInvalidRefreshToken, got %v", err)
	}
	if err := authRepo.SaveRefreshToken(ctx, &domain.RefreshToken{ID: uuid.New(), UserID: user.ID, TokenHash: "hash-save", ExpiresAt: time.Now().Add(time.Hour)}); err != nil {
		t.Fatalf("SaveRefreshToken failed: %v", err)
	}
	if err := authRepo.RevokeRefreshToken(ctx, "hash-2"); err != nil {
		t.Fatalf("RevokeRefreshToken failed: %v", err)
	}

	// 2. ProfileRepository upsert & transactional weight check-in
	profRepo := NewProfileRepository(db)
	if _, err := profRepo.GetByUserID(ctx, user.ID); !errors.Is(err, domain.ErrNotFound) {
		t.Fatalf("expected ErrNotFound profile, got %v", err)
	}
	prof := &domain.Profile{
		UserID: user.ID, DisplayName: "Alex", Sex: "male", Age: 26, HeightCM: 174, CurrentWeightKG: 74.5,
		ActivityLevel: "moderate", Goal: "cut", ExperienceLevel: "intermediate", Equipment: "full_gym",
		WorkoutDaysPerWeek: 4, BMR: 1708, TDEE: 2647, TargetCalories: 2247, TargetProteinG: 164, TargetCarbsG: 247, TargetFatG: 67,
	}
	if err := profRepo.Upsert(ctx, prof); err != nil {
		t.Fatalf("Upsert profile failed: %v", err)
	}
	if _, err := profRepo.GetByUserID(ctx, user.ID); err != nil {
		t.Fatalf("GetByUserID failed: %v", err)
	}
	wEntry := &domain.WeightLog{ID: uuid.New(), UserID: user.ID, WeightKG: 73.0, LoggedDate: "2026-12-20", Note: "fasted"}
	_, updatedProf, err := profRepo.LogWeightWithProfileUpdate(ctx, wEntry, func(p *domain.Profile, w float64) error {
		p.CurrentWeightKG = w
		p.TDEE = 2610
		return nil
	})
	if err != nil || updatedProf.CurrentWeightKG != 73.0 || updatedProf.TDEE != 2610 {
		t.Fatalf("LogWeightWithProfileUpdate unexpected result: %+v err=%v", updatedProf, err)
	}
	logs, err := profRepo.ListWeights(ctx, user.ID, 0)
	if err != nil || len(logs) != 1 {
		t.Fatalf("expected 1 weight log, got %d err=%v", len(logs), err)
	}

	// 3. MealRepository CRUD, dynamic filters, ownership, and date range
	mealRepo := NewMealRepository(db)
	mealID := uuid.New()
	meal := &domain.MealLog{
		ID: mealID, UserID: user.ID, LoggedDate: "2026-12-20", MealType: "lunch", Title: "Chicken Rice Bowl",
		Source: "note", RawNote: "chicken jasmine rice", AIConfidence: "high", PortionMultiplier: 1.0,
		TotalCalories: 640, TotalProteinG: 52, TotalCarbsG: 68, TotalFatG: 14,
		Items: []domain.MealItem{{ID: uuid.New(), MealLogID: mealID, Name: "Chicken", PortionText: "150g", Calories: 640, ProteinG: 52, CarbsG: 68, FatG: 14}},
	}
	if err := mealRepo.Create(ctx, meal); err != nil {
		t.Fatalf("Create meal failed: %v", err)
	}
	minCal, maxCal := 500, 700
	listed, total, err := mealRepo.List(ctx, user.ID, domain.MealFilter{From: "2026-12-19", To: "2026-12-21", MealType: "lunch", MinCal: &minCal, MaxCal: &maxCal, Query: "chicken", Page: 1, PageSize: 10})
	if err != nil || total != 1 || len(listed) != 1 || len(listed[0].Items) != 1 {
		t.Fatalf("List meals filter failed: total=%d len=%d err=%v", total, len(listed), err)
	}
	if _, err := mealRepo.FindByID(ctx, mealID); err != nil {
		t.Fatalf("FindByID failed: %v", err)
	}
	if err := mealRepo.UpdateWithItems(ctx, &domain.MealLog{ID: mealID, UserID: uuid.New(), Title: "bad"}); !errors.Is(err, domain.ErrForbidden) {
		t.Fatalf("expected ErrForbidden cross-user update, got %v", err)
	}
	meal.Title = "Updated Bowl"
	meal.Items = []domain.MealItem{{ID: uuid.New(), MealLogID: mealID, Name: "Chicken", PortionText: "200g", Calories: 700, ProteinG: 60, CarbsG: 68, FatG: 14}}
	if err := mealRepo.UpdateWithItems(ctx, meal); err != nil {
		t.Fatalf("UpdateWithItems failed: %v", err)
	}
	byRange, err := mealRepo.ListByDateRange(ctx, user.ID, "2026-12-14", "2026-12-20")
	if err != nil || len(byRange) != 1 {
		t.Fatalf("ListByDateRange failed: len=%d err=%v", len(byRange), err)
	}
	if err := mealRepo.DeleteOwned(ctx, uuid.New(), mealID); !errors.Is(err, domain.ErrForbidden) {
		t.Fatalf("expected ErrForbidden cross-user delete, got %v", err)
	}
	if err := mealRepo.DeleteOwned(ctx, user.ID, mealID); err != nil {
		t.Fatalf("DeleteOwned failed: %v", err)
	}

	// 4. ExerciseRepository & WorkoutRepository
	if err := db.Create(&domain.Exercise{ID: uuid.New(), Name: "Bench Press", MuscleGroup: "chest", Equipment: "full_gym", Difficulty: "intermediate", DefaultSets: 4, DefaultReps: "6-8", RestSec: 120, Cue: "Arch slightly"}).Error; err != nil {
		t.Fatalf("insert exercise: %v", err)
	}
	exRepo := NewExerciseRepository(db)
	exs, err := exRepo.List(ctx, domain.ExerciseFilter{MuscleGroup: "chest", Equipment: "full_gym", Difficulty: "intermediate", Query: "bench"})
	if err != nil || len(exs) != 1 {
		t.Fatalf("ExerciseRepository.List failed: len=%d err=%v", len(exs), err)
	}

	wRepo := NewWorkoutRepository(db)
	prog := &domain.WorkoutProgram{ID: "prog-1", Name: "UL 4D", Goal: "cut", ExperienceLevel: "intermediate", Equipment: "full_gym", DaysPerWeek: 4, Summary: "Upper lower", IsActive: true}
	if err := wRepo.CreateProgram(ctx, prog); err != nil {
		t.Fatalf("CreateProgram failed: %v", err)
	}
	prog.Name = "UL 4D Updated"
	if err := wRepo.UpdateProgram(ctx, prog); err != nil {
		t.Fatalf("UpdateProgram failed: %v", err)
	}
	progs, err := wRepo.ListActivePrograms(ctx)
	if err != nil || len(progs) != 1 {
		t.Fatalf("ListActivePrograms failed: len=%d err=%v", len(progs), err)
	}
	comp := &domain.WorkoutCompletion{ID: uuid.New(), UserID: user.ID, ProgramID: "prog-1", SessionDayIndex: 1, WeekStartDate: "2026-12-14", CompletedAt: time.Now().UTC()}
	if err := wRepo.UpsertCompletion(ctx, comp); err != nil {
		t.Fatalf("UpsertCompletion failed: %v", err)
	}
	comps, err := wRepo.ListCompletions(ctx, user.ID, "2026-12-14")
	if err != nil || len(comps) != 1 {
		t.Fatalf("ListCompletions failed: len=%d err=%v", len(comps), err)
	}
	if err := wRepo.DeleteCompletionOwned(ctx, uuid.New(), comp.ID); !errors.Is(err, domain.ErrForbidden) {
		t.Fatalf("expected ErrForbidden completion delete, got %v", err)
	}
	if err := wRepo.DeleteCompletionOwned(ctx, user.ID, comp.ID); err != nil {
		t.Fatalf("DeleteCompletionOwned failed: %v", err)
	}
	if err := wRepo.DeleteProgram(ctx, "prog-1"); err != nil {
		t.Fatalf("DeleteProgram failed: %v", err)
	}
	if _, err := wRepo.ListFoodReferences(ctx); err != nil {
		t.Fatalf("ListFoodReferences failed: %v", err)
	}

	// 5. Idempotent seed.Run executed twice yields identical row counts
	seedOpts := seed.Options{AppEnv: "development"}
	if err := seed.Run(ctx, db, seedOpts); err != nil {
		t.Fatalf("first seed.Run failed: %v", err)
	}
	if err := seed.Run(ctx, db, seedOpts); err != nil {
		t.Fatalf("second idempotent seed.Run failed: %v", err)
	}
	var foodCount int64
	db.Model(&domain.FoodReference{}).Count(&foodCount)
	if foodCount != 10 {
		t.Fatalf("expected 10 seeded foods after double run, got %d", foodCount)
	}
}
