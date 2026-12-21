package repository

import (
	"context"
	"fmt"

	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"gorm.io/gorm"
)

// FoodReferenceRepository queries the seeded nutrition reference catalog.
type FoodReferenceRepository interface {
	ListFoodReferences(ctx context.Context) ([]domain.FoodReference, error)
}

type gormFoodReferenceRepository struct {
	db *gorm.DB
}

// NewFoodReferenceRepository constructs a GORM-backed FoodReferenceRepository.
func NewFoodReferenceRepository(db *gorm.DB) FoodReferenceRepository {
	return &gormFoodReferenceRepository{db: db}
}

func (r *gormFoodReferenceRepository) ListFoodReferences(ctx context.Context) ([]domain.FoodReference, error) {
	var foods []domain.FoodReference
	if err := r.db.WithContext(ctx).Order("protein_g DESC, name ASC").Find(&foods).Error; err != nil {
		return nil, fmt.Errorf("list food references: %w", err)
	}
	return foods, nil
}
