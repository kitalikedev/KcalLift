package repository

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"gorm.io/gorm"
)

// MealRepository manages transactional meal persistence and dynamic filter queries.
type MealRepository interface {
	List(ctx context.Context, userID uuid.UUID, filter domain.MealFilter) ([]domain.MealLog, int64, error)
	FindByID(ctx context.Context, id uuid.UUID) (*domain.MealLog, error)
	Create(ctx context.Context, meal *domain.MealLog) error
	UpdateWithItems(ctx context.Context, meal *domain.MealLog) error
	DeleteOwned(ctx context.Context, userID, mealID uuid.UUID) error
	ListByDateRange(ctx context.Context, userID uuid.UUID, fromDate, toDate string) ([]domain.MealLog, error)
}

type gormMealRepository struct {
	db *gorm.DB
}

// NewMealRepository creates a GORM-backed MealRepository.
func NewMealRepository(db *gorm.DB) MealRepository {
	return &gormMealRepository{db: db}
}

func (r *gormMealRepository) List(ctx context.Context, userID uuid.UUID, filter domain.MealFilter) ([]domain.MealLog, int64, error) {
	tx := r.db.WithContext(ctx).Model(&domain.MealLog{}).Where("user_id = ?", userID)
	if filter.From != "" {
		tx = tx.Where("logged_date >= ?", filter.From)
	}
	if filter.To != "" {
		tx = tx.Where("logged_date <= ?", filter.To)
	}
	if filter.MealType != "" && filter.MealType != "all" {
		tx = tx.Where("meal_type = ?", filter.MealType)
	}
	if filter.MinCal != nil {
		tx = tx.Where("total_calories >= ?", *filter.MinCal)
	}
	if filter.MaxCal != nil {
		tx = tx.Where("total_calories <= ?", *filter.MaxCal)
	}
	if q := strings.TrimSpace(filter.Query); q != "" {
		pattern := "%" + strings.ToLower(q) + "%"
		tx = tx.Where("LOWER(title) LIKE ? OR LOWER(raw_note) LIKE ?", pattern, pattern)
	}

	var total int64
	if err := tx.Count(&total).Error; err != nil {
		return nil, 0, fmt.Errorf("count meals: %w", err)
	}

	page := filter.Page
	if page <= 0 {
		page = 1
	}
	pageSize := filter.PageSize
	if pageSize <= 0 || pageSize > 100 {
		pageSize = 20
	}

	var meals []domain.MealLog
	err := tx.
		Preload("Items", func(db *gorm.DB) *gorm.DB {
			return db.Order("sort_order ASC")
		}).
		Order("logged_date DESC, created_at DESC").
		Limit(pageSize).
		Offset((page - 1) * pageSize).
		Find(&meals).Error
	if err != nil {
		return nil, 0, fmt.Errorf("list meals: %w", err)
	}
	return meals, total, nil
}

func (r *gormMealRepository) FindByID(ctx context.Context, id uuid.UUID) (*domain.MealLog, error) {
	var meal domain.MealLog
	err := r.db.WithContext(ctx).
		Preload("Items", func(db *gorm.DB) *gorm.DB { return db.Order("sort_order ASC") }).
		Where("id = ?", id).
		First(&meal).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrNotFound
		}
		return nil, fmt.Errorf("find meal: %w", err)
	}
	return &meal, nil
}

func (r *gormMealRepository) Create(ctx context.Context, meal *domain.MealLog) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(meal).Error; err != nil {
			return fmt.Errorf("create meal log: %w", err)
		}
		return nil
	})
}

func (r *gormMealRepository) UpdateWithItems(ctx context.Context, meal *domain.MealLog) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var existing domain.MealLog
		if err := tx.Select("id", "user_id").Where("id = ?", meal.ID).First(&existing).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return domain.ErrNotFound
			}
			return fmt.Errorf("load meal for update: %w", err)
		}
		if existing.UserID != meal.UserID {
			return domain.ErrForbidden
		}

		if err := tx.Model(&domain.MealLog{}).Where("id = ?", meal.ID).Updates(map[string]any{
			"logged_date":        meal.LoggedDate,
			"meal_type":          meal.MealType,
			"title":              meal.Title,
			"raw_note":           meal.RawNote,
			"portion_multiplier": meal.PortionMultiplier,
			"total_calories":     meal.TotalCalories,
			"total_protein_g":    meal.TotalProteinG,
			"total_carbs_g":      meal.TotalCarbsG,
			"total_fat_g":        meal.TotalFatG,
			"updated_at":         meal.UpdatedAt,
		}).Error; err != nil {
			return fmt.Errorf("update meal log: %w", err)
		}

		if err := tx.Where("meal_log_id = ?", meal.ID).Delete(&domain.MealItem{}).Error; err != nil {
			return fmt.Errorf("replace meal items delete: %w", err)
		}
		if len(meal.Items) > 0 {
			if err := tx.Create(&meal.Items).Error; err != nil {
				return fmt.Errorf("replace meal items insert: %w", err)
			}
		}
		return nil
	})
}

func (r *gormMealRepository) DeleteOwned(ctx context.Context, userID, mealID uuid.UUID) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var existing domain.MealLog
		if err := tx.Select("id", "user_id").Where("id = ?", mealID).First(&existing).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return domain.ErrNotFound
			}
			return fmt.Errorf("load meal for delete: %w", err)
		}
		if existing.UserID != userID {
			return domain.ErrForbidden
		}
		if err := tx.Where("id = ? AND user_id = ?", mealID, userID).Delete(&domain.MealLog{}).Error; err != nil {
			return fmt.Errorf("delete meal log: %w", err)
		}
		return nil
	})
}

func (r *gormMealRepository) ListByDateRange(ctx context.Context, userID uuid.UUID, fromDate, toDate string) ([]domain.MealLog, error) {
	var meals []domain.MealLog
	err := r.db.WithContext(ctx).
		Preload("Items", func(db *gorm.DB) *gorm.DB { return db.Order("sort_order ASC") }).
		Where("user_id = ? AND logged_date >= ? AND logged_date <= ?", userID, fromDate, toDate).
		Order("logged_date ASC, created_at ASC").
		Find(&meals).Error
	if err != nil {
		return nil, fmt.Errorf("list meals by date range: %w", err)
	}
	return meals, nil
}

// ExerciseRepository queries the normalized exercise catalog.
type ExerciseRepository interface {
	List(ctx context.Context, filter domain.ExerciseFilter) ([]domain.Exercise, error)
}

type gormExerciseRepository struct {
	db *gorm.DB
}

// NewExerciseRepository creates a GORM-backed ExerciseRepository.
func NewExerciseRepository(db *gorm.DB) ExerciseRepository {
	return &gormExerciseRepository{db: db}
}

func (r *gormExerciseRepository) List(ctx context.Context, filter domain.ExerciseFilter) ([]domain.Exercise, error) {
	tx := r.db.WithContext(ctx).Model(&domain.Exercise{})
	if filter.MuscleGroup != "" && filter.MuscleGroup != "all" {
		tx = tx.Where("muscle_group = ?", filter.MuscleGroup)
	}
	if filter.Equipment != "" && filter.Equipment != "all" {
		tx = tx.Where("equipment = ?", filter.Equipment)
	}
	if filter.Difficulty != "" && filter.Difficulty != "all" {
		tx = tx.Where("difficulty = ?", filter.Difficulty)
	}
	if q := strings.TrimSpace(filter.Query); q != "" {
		pattern := "%" + strings.ToLower(q) + "%"
		tx = tx.Where("LOWER(name) LIKE ? OR LOWER(cue) LIKE ?", pattern, pattern)
	}

	var exercises []domain.Exercise
	if err := tx.Order("muscle_group ASC, name ASC").Find(&exercises).Error; err != nil {
		return nil, fmt.Errorf("list exercises: %w", err)
	}
	return exercises, nil
}
