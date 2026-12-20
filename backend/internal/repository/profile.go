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

// ProfileRepository manages profiles and atomic weight-check-in updates.
type ProfileRepository interface {
	GetByUserID(ctx context.Context, userID uuid.UUID) (*domain.Profile, error)
	Upsert(ctx context.Context, profile *domain.Profile) error
	ListWeights(ctx context.Context, userID uuid.UUID, limit int) ([]domain.WeightLog, error)
	LogWeightWithProfileUpdate(
		ctx context.Context,
		entry *domain.WeightLog,
		recalculate func(p *domain.Profile, weightKG float64) error,
	) (*domain.WeightLog, *domain.Profile, error)
}

type gormProfileRepository struct {
	db *gorm.DB
}

// NewProfileRepository constructs a GORM-backed ProfileRepository.
func NewProfileRepository(db *gorm.DB) ProfileRepository {
	return &gormProfileRepository{db: db}
}

func (r *gormProfileRepository) GetByUserID(ctx context.Context, userID uuid.UUID) (*domain.Profile, error) {
	var profile domain.Profile
	err := r.db.WithContext(ctx).Where("user_id = ?", userID).First(&profile).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrNotFound
		}
		return nil, fmt.Errorf("get profile: %w", err)
	}
	return &profile, nil
}

func (r *gormProfileRepository) Upsert(ctx context.Context, profile *domain.Profile) error {
	profile.UpdatedAt = time.Now().UTC()
	return r.db.WithContext(ctx).Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: "user_id"}},
		UpdateAll: true,
	}).Create(profile).Error
}

func (r *gormProfileRepository) ListWeights(ctx context.Context, userID uuid.UUID, limit int) ([]domain.WeightLog, error) {
	if limit <= 0 || limit > 365 {
		limit = 30
	}
	var logs []domain.WeightLog
	err := r.db.WithContext(ctx).
		Where("user_id = ?", userID).
		Order("logged_date DESC").
		Limit(limit).
		Find(&logs).Error
	if err != nil {
		return nil, fmt.Errorf("list weight logs: %w", err)
	}
	return logs, nil
}

func (r *gormProfileRepository) LogWeightWithProfileUpdate(
	ctx context.Context,
	entry *domain.WeightLog,
	recalculate func(p *domain.Profile, weightKG float64) error,
) (*domain.WeightLog, *domain.Profile, error) {
	var updatedProfile domain.Profile
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Clauses(clause.OnConflict{
			Columns:   []clause.Column{{Name: "user_id"}, {Name: "logged_date"}},
			DoUpdates: clause.AssignmentColumns([]string{"weight_kg", "note"}),
		}).Create(entry).Error; err != nil {
			return fmt.Errorf("upsert weight log: %w", err)
		}

		if err := tx.Where("user_id = ?", entry.UserID).First(&updatedProfile).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return domain.ErrNotFound
			}
			return fmt.Errorf("load profile for weight sync: %w", err)
		}

		if err := recalculate(&updatedProfile, entry.WeightKG); err != nil {
			return err
		}
		updatedProfile.UpdatedAt = time.Now().UTC()

		if err := tx.Model(&domain.Profile{}).
			Where("user_id = ?", entry.UserID).
			Updates(map[string]any{
				"current_weight_kg": updatedProfile.CurrentWeightKG,
				"bmr":               updatedProfile.BMR,
				"tdee":              updatedProfile.TDEE,
				"target_calories":   updatedProfile.TargetCalories,
				"target_protein_g":  updatedProfile.TargetProteinG,
				"target_carbs_g":    updatedProfile.TargetCarbsG,
				"target_fat_g":      updatedProfile.TargetFatG,
				"updated_at":        updatedProfile.UpdatedAt,
			}).Error; err != nil {
			return fmt.Errorf("update profile targets: %w", err)
		}
		return nil
	})
	if err != nil {
		return nil, nil, err
	}
	return entry, &updatedProfile, nil
}
