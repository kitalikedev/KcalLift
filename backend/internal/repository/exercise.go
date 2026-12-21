package repository

import (
	"context"
	"fmt"
	"strings"

	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"gorm.io/gorm"
)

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
