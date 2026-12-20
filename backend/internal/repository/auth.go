package repository

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"gorm.io/gorm"
)

// AuthRepository manages user credentials and refresh token rotation atomically.
type AuthRepository interface {
	CreateUserWithToken(ctx context.Context, user *domain.User, token *domain.RefreshToken) error
	FindUserByEmail(ctx context.Context, email string) (*domain.User, error)
	FindUserByID(ctx context.Context, id uuid.UUID) (*domain.User, error)
	SaveRefreshToken(ctx context.Context, token *domain.RefreshToken) error
	RotateRefreshToken(ctx context.Context, oldHash string, newToken *domain.RefreshToken) (*domain.User, error)
	RevokeRefreshToken(ctx context.Context, tokenHash string) error
}

type gormAuthRepository struct {
	db *gorm.DB
}

// NewAuthRepository constructs a GORM-backed AuthRepository.
func NewAuthRepository(db *gorm.DB) AuthRepository {
	return &gormAuthRepository{db: db}
}

func (r *gormAuthRepository) CreateUserWithToken(ctx context.Context, user *domain.User, token *domain.RefreshToken) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var existing domain.User
		err := tx.Select("id").Where("email = ?", user.Email).First(&existing).Error
		if err == nil {
			return domain.ErrEmailExists
		}
		if !errors.Is(err, gorm.ErrRecordNotFound) {
			return fmt.Errorf("check existing email: %w", err)
		}
		if err := tx.Create(user).Error; err != nil {
			return fmt.Errorf("create user: %w", err)
		}
		if err := tx.Create(token).Error; err != nil {
			return fmt.Errorf("create refresh token: %w", err)
		}
		return nil
	})
}

func (r *gormAuthRepository) FindUserByEmail(ctx context.Context, email string) (*domain.User, error) {
	var user domain.User
	err := r.db.WithContext(ctx).Where("email = ?", email).First(&user).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrNotFound
		}
		return nil, fmt.Errorf("find user by email: %w", err)
	}
	return &user, nil
}

func (r *gormAuthRepository) FindUserByID(ctx context.Context, id uuid.UUID) (*domain.User, error) {
	var user domain.User
	err := r.db.WithContext(ctx).Where("id = ?", id).First(&user).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrNotFound
		}
		return nil, fmt.Errorf("find user by id: %w", err)
	}
	return &user, nil
}

func (r *gormAuthRepository) SaveRefreshToken(ctx context.Context, token *domain.RefreshToken) error {
	if err := r.db.WithContext(ctx).Create(token).Error; err != nil {
		return fmt.Errorf("save refresh token: %w", err)
	}
	return nil
}

func (r *gormAuthRepository) RotateRefreshToken(ctx context.Context, oldHash string, newToken *domain.RefreshToken) (*domain.User, error) {
	var user domain.User
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var existing domain.RefreshToken
		if err := tx.Where("token_hash = ?", oldHash).First(&existing).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return domain.ErrInvalidRefreshToken
			}
			return fmt.Errorf("find refresh token: %w", err)
		}
		now := time.Now().UTC()
		if existing.RevokedAt != nil || now.After(existing.ExpiresAt) {
			return domain.ErrInvalidRefreshToken
		}
		res := tx.Model(&domain.RefreshToken{}).
			Where("id = ? AND revoked_at IS NULL", existing.ID).
			Updates(map[string]any{"revoked_at": now})
		if res.Error != nil {
			return fmt.Errorf("revoke old refresh token: %w", res.Error)
		}
		if res.RowsAffected == 0 {
			return domain.ErrInvalidRefreshToken
		}
		if err := tx.Where("id = ?", existing.UserID).First(&user).Error; err != nil {
			return fmt.Errorf("load user for refresh: %w", err)
		}
		newToken.UserID = user.ID
		if err := tx.Create(newToken).Error; err != nil {
			return fmt.Errorf("save rotated refresh token: %w", err)
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	return &user, nil
}

func (r *gormAuthRepository) RevokeRefreshToken(ctx context.Context, tokenHash string) error {
	now := time.Now().UTC()
	if err := r.db.WithContext(ctx).
		Model(&domain.RefreshToken{}).
		Where("token_hash = ? AND revoked_at IS NULL", tokenHash).
		Updates(map[string]any{"revoked_at": now}).Error; err != nil {
		return fmt.Errorf("revoke refresh token: %w", err)
	}
	return nil
}
