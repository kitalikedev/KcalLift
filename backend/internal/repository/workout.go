package repository

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// WorkoutRepository manages workout programs, weekly completions, and food references.
type WorkoutRepository interface {
	ListActivePrograms(ctx context.Context) ([]domain.WorkoutProgram, error)
	CreateProgram(ctx context.Context, program *domain.WorkoutProgram) error
	UpdateProgram(ctx context.Context, program *domain.WorkoutProgram) error
	DeleteProgram(ctx context.Context, id string) error
	ListCompletions(ctx context.Context, userID uuid.UUID, weekStart string) ([]domain.WorkoutCompletion, error)
	UpsertCompletion(ctx context.Context, c *domain.WorkoutCompletion) error
	DeleteCompletionOwned(ctx context.Context, userID, completionID uuid.UUID) error
	ListFoodReferences(ctx context.Context) ([]domain.FoodReference, error)
}

type gormWorkoutRepository struct {
	db *gorm.DB
}

// NewWorkoutRepository constructs a GORM-backed WorkoutRepository.
func NewWorkoutRepository(db *gorm.DB) WorkoutRepository {
	return &gormWorkoutRepository{db: db}
}

func (r *gormWorkoutRepository) ListActivePrograms(ctx context.Context) ([]domain.WorkoutProgram, error) {
	var programs []domain.WorkoutProgram
	err := r.db.WithContext(ctx).
		Where("is_active = ?", true).
		Preload("Sessions", func(db *gorm.DB) *gorm.DB {
			return db.Order("day_index ASC, sort_order ASC")
		}).
		Preload("Sessions.Exercise").
		Order("id ASC").
		Find(&programs).Error
	if err != nil {
		return nil, fmt.Errorf("list active workout programs: %w", err)
	}
	return programs, nil
}

func (r *gormWorkoutRepository) CreateProgram(ctx context.Context, program *domain.WorkoutProgram) error {
	if err := r.db.WithContext(ctx).Create(program).Error; err != nil {
		return fmt.Errorf("create workout program: %w", err)
	}
	return nil
}

func (r *gormWorkoutRepository) UpdateProgram(ctx context.Context, program *domain.WorkoutProgram) error {
	program.UpdatedAt = time.Now().UTC()
	res := r.db.WithContext(ctx).Model(&domain.WorkoutProgram{}).Where("id = ?", program.ID).Updates(map[string]any{
		"name":             program.Name,
		"goal":             program.Goal,
		"experience_level": program.ExperienceLevel,
		"equipment":        program.Equipment,
		"days_per_week":    program.DaysPerWeek,
		"summary":          program.Summary,
		"is_active":        program.IsActive,
		"updated_at":       program.UpdatedAt,
	})
	if res.Error != nil {
		return fmt.Errorf("update workout program: %w", res.Error)
	}
	if res.RowsAffected == 0 {
		return domain.ErrNotFound
	}
	return nil
}

func (r *gormWorkoutRepository) DeleteProgram(ctx context.Context, id string) error {
	res := r.db.WithContext(ctx).Where("id = ?", id).Delete(&domain.WorkoutProgram{})
	if res.Error != nil {
		return fmt.Errorf("delete workout program: %w", res.Error)
	}
	if res.RowsAffected == 0 {
		return domain.ErrNotFound
	}
	return nil
}

func (r *gormWorkoutRepository) ListCompletions(ctx context.Context, userID uuid.UUID, weekStart string) ([]domain.WorkoutCompletion, error) {
	var rows []domain.WorkoutCompletion
	tx := r.db.WithContext(ctx).Where("user_id = ?", userID)
	if weekStart != "" {
		tx = tx.Where("week_start_date = ?", weekStart)
	}
	if err := tx.Order("week_start_date DESC, session_day_index ASC").Find(&rows).Error; err != nil {
		return nil, fmt.Errorf("list workout completions: %w", err)
	}
	return rows, nil
}

func (r *gormWorkoutRepository) UpsertCompletion(ctx context.Context, c *domain.WorkoutCompletion) error {
	return r.db.WithContext(ctx).Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: "user_id"}, {Name: "program_id"}, {Name: "session_day_index"}, {Name: "week_start_date"}},
		DoNothing: true,
	}).Create(c).Error
}

func (r *gormWorkoutRepository) DeleteCompletionOwned(ctx context.Context, userID, completionID uuid.UUID) error {
	var existing domain.WorkoutCompletion
	if err := r.db.WithContext(ctx).Select("id", "user_id").Where("id = ?", completionID).First(&existing).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return domain.ErrNotFound
		}
		return fmt.Errorf("find completion: %w", err)
	}
	if existing.UserID != userID {
		return domain.ErrForbidden
	}
	return r.db.WithContext(ctx).Where("id = ? AND user_id = ?", completionID, userID).Delete(&domain.WorkoutCompletion{}).Error
}

func (r *gormWorkoutRepository) ListFoodReferences(ctx context.Context) ([]domain.FoodReference, error) {
	var foods []domain.FoodReference
	if err := r.db.WithContext(ctx).Order("protein_g DESC, name ASC").Find(&foods).Error; err != nil {
		return nil, fmt.Errorf("list food references: %w", err)
	}
	return foods, nil
}
