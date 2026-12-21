package service

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
)

// MealStore defines the minimal meal persistence contract consumed by MealService.
type MealStore interface {
	List(ctx context.Context, userID uuid.UUID, filter domain.MealFilter) ([]domain.MealLog, int64, error)
	Create(ctx context.Context, meal *domain.MealLog) error
	UpdateWithItems(ctx context.Context, meal *domain.MealLog) error
	DeleteOwned(ctx context.Context, userID, mealID uuid.UUID) error
}

// MealItemInput represents a sanitized item payload sent when creating or updating a meal.
type MealItemInput struct {
	FoodRefID   *uuid.UUID
	Name        string
	PortionText string
	Calories    int
	ProteinG    float64
	CarbsG      float64
	FatG        float64
	SortOrder   int
}

// SaveMealInput captures create/update meal fields.
type SaveMealInput struct {
	LoggedDate        string
	MealType          string
	Title             string
	Source            string
	RawNote           string
	ImageKey          *string
	AIConfidence      string
	PortionMultiplier float64
	Items             []MealItemInput
}

// MealService enforces ownership and server-side total recalculation for meals.
type MealService interface {
	List(ctx context.Context, userID uuid.UUID, filter domain.MealFilter) ([]domain.MealLog, int64, error)
	Create(ctx context.Context, userID uuid.UUID, in SaveMealInput) (*domain.MealLog, error)
	Update(ctx context.Context, userID, mealID uuid.UUID, in SaveMealInput) (*domain.MealLog, error)
	Delete(ctx context.Context, userID, mealID uuid.UUID) error
}

type mealService struct {
	repo  MealStore
	cache CacheInvalidator
}

// NewMealService constructs a MealService backed by MealStore and optional cache invalidation.
func NewMealService(repo MealStore, cacheInvalidator CacheInvalidator) MealService {
	return &mealService{repo: repo, cache: cacheInvalidator}
}

func (s *mealService) List(ctx context.Context, userID uuid.UUID, filter domain.MealFilter) ([]domain.MealLog, int64, error) {
	return s.repo.List(ctx, userID, filter)
}

func (s *mealService) Create(ctx context.Context, userID uuid.UUID, in SaveMealInput) (*domain.MealLog, error) {
	now := time.Now().UTC()
	mealID := uuid.New()
	items := buildMealItems(mealID, in.Items)
	totals := domain.ComputeMealTotals(items, in.PortionMultiplier)

	confidence := in.AIConfidence
	if confidence == "" {
		confidence = "high"
	}
	source := in.Source
	if source == "" {
		source = "manual"
	}

	meal := &domain.MealLog{
		ID:                mealID,
		UserID:            userID,
		LoggedDate:        in.LoggedDate,
		MealType:          in.MealType,
		Title:             domain.SanitizeText(in.Title),
		Source:            source,
		RawNote:           domain.SanitizeText(in.RawNote),
		ImageKey:          in.ImageKey,
		AIConfidence:      confidence,
		PortionMultiplier: in.PortionMultiplier,
		TotalCalories:     totals.Calories,
		TotalProteinG:     totals.ProteinG,
		TotalCarbsG:       totals.CarbsG,
		TotalFatG:         totals.FatG,
		Items:             items,
		CreatedAt:         now,
		UpdatedAt:         now,
	}
	if err := s.repo.Create(ctx, meal); err != nil {
		return nil, err
	}
	invalidatePrefix(ctx, s.cache, dashboardCachePrefix(userID.String()))
	return meal, nil
}

func (s *mealService) Update(ctx context.Context, userID, mealID uuid.UUID, in SaveMealInput) (*domain.MealLog, error) {
	items := buildMealItems(mealID, in.Items)
	totals := domain.ComputeMealTotals(items, in.PortionMultiplier)

	meal := &domain.MealLog{
		ID:                mealID,
		UserID:            userID,
		LoggedDate:        in.LoggedDate,
		MealType:          in.MealType,
		Title:             domain.SanitizeText(in.Title),
		RawNote:           domain.SanitizeText(in.RawNote),
		PortionMultiplier: in.PortionMultiplier,
		TotalCalories:     totals.Calories,
		TotalProteinG:     totals.ProteinG,
		TotalCarbsG:       totals.CarbsG,
		TotalFatG:         totals.FatG,
		Items:             items,
		UpdatedAt:         time.Now().UTC(),
	}

	if err := s.repo.UpdateWithItems(ctx, meal); err != nil {
		return nil, err
	}
	invalidatePrefix(ctx, s.cache, dashboardCachePrefix(userID.String()))
	return meal, nil
}

func (s *mealService) Delete(ctx context.Context, userID, mealID uuid.UUID) error {
	if err := s.repo.DeleteOwned(ctx, userID, mealID); err != nil {
		return err
	}
	invalidatePrefix(ctx, s.cache, dashboardCachePrefix(userID.String()))
	return nil
}

func buildMealItems(mealID uuid.UUID, raw []MealItemInput) []domain.MealItem {
	items := make([]domain.MealItem, len(raw))
	for i, it := range raw {
		order := it.SortOrder
		if order < 0 {
			order = i
		}
		items[i] = domain.MealItem{
			ID:          uuid.New(),
			MealLogID:   mealID,
			FoodRefID:   it.FoodRefID,
			Name:        domain.SanitizeText(it.Name),
			PortionText: domain.SanitizeText(it.PortionText),
			Calories:    it.Calories,
			ProteinG:    it.ProteinG,
			CarbsG:      it.CarbsG,
			FatG:        it.FatG,
			SortOrder:   order,
		}
	}
	return items
}
