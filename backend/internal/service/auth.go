package service

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"fmt"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/repository"
	"golang.org/x/crypto/bcrypt"
)

type jwtClaims struct {
	Email  string   `json:"email"`
	Role   string   `json:"role"`
	Scopes []string `json:"scopes"`
	jwt.RegisteredClaims
}

// TokenManager issues and verifies HS256 JWT access tokens with explicit scopes.
type TokenManager struct {
	secret     []byte
	accessTTL  time.Duration
	refreshTTL time.Duration
}

// NewTokenManager creates a TokenManager from the configured signing secret and TTLs.
func NewTokenManager(secret string, accessTTL, refreshTTL time.Duration) *TokenManager {
	if accessTTL <= 0 {
		accessTTL = 15 * time.Minute
	}
	if refreshTTL <= 0 {
		refreshTTL = 7 * 24 * time.Hour
	}
	return &TokenManager{
		secret:     []byte(secret),
		accessTTL:  accessTTL,
		refreshTTL: refreshTTL,
	}
}

// IssueAccessToken signs a JWT access token carrying user ID, role, and scopes.
func (m *TokenManager) IssueAccessToken(user domain.User) (string, int64, error) {
	now := time.Now().UTC()
	exp := now.Add(m.accessTTL)
	claims := jwtClaims{
		Email:  user.Email,
		Role:   user.Role,
		Scopes: []string(user.Scopes),
		RegisteredClaims: jwt.RegisteredClaims{
			Subject:   user.ID.String(),
			IssuedAt:  jwt.NewNumericDate(now),
			ExpiresAt: jwt.NewNumericDate(exp),
			ID:        uuid.NewString(),
		},
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	signed, err := token.SignedString(m.secret)
	if err != nil {
		return "", 0, fmt.Errorf("sign access token: %w", err)
	}
	return signed, int64(m.accessTTL.Seconds()), nil
}

// VerifyAccessToken parses and validates an HS256 JWT access token.
func (m *TokenManager) VerifyAccessToken(rawToken string) (*domain.AuthClaims, error) {
	parsed, err := jwt.ParseWithClaims(rawToken, &jwtClaims{}, func(t *jwt.Token) (any, error) {
		if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok || t.Method.Alg() != jwt.SigningMethodHS256.Alg() {
			return nil, fmt.Errorf("unexpected signing method: %v", t.Header["alg"])
		}
		return m.secret, nil
	})
	if err != nil || !parsed.Valid {
		return nil, fmt.Errorf("invalid access token")
	}
	claims, ok := parsed.Claims.(*jwtClaims)
	if !ok {
		return nil, fmt.Errorf("invalid token claims")
	}
	userID, err := uuid.Parse(claims.Subject)
	if err != nil {
		return nil, fmt.Errorf("invalid token subject")
	}
	return &domain.AuthClaims{
		UserID: userID,
		Email:  claims.Email,
		Role:   claims.Role,
		Scopes: claims.Scopes,
	}, nil
}

// NewOpaqueToken generates a cryptographically random token and its SHA-256 hash.
func NewOpaqueToken() (plain string, hash string, err error) {
	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		return "", "", fmt.Errorf("generate random token: %w", err)
	}
	plain = base64.RawURLEncoding.EncodeToString(buf)
	hash = HashToken(plain)
	return plain, hash, nil
}

// HashToken returns a deterministic hex SHA-256 digest of a raw token.
func HashToken(raw string) string {
	sum := sha256.Sum256([]byte(raw))
	return hex.EncodeToString(sum[:])
}

// AuthService orchestrates registration, login, refresh rotation, and logout.
type AuthService interface {
	Register(ctx context.Context, email, password string) (*domain.AuthSession, error)
	Login(ctx context.Context, email, password string) (*domain.AuthSession, error)
	Refresh(ctx context.Context, rawRefreshToken string) (*domain.AuthSession, error)
	Logout(ctx context.Context, rawRefreshToken string) error
}

type authService struct {
	repo     repository.AuthRepository
	tokenMgr *TokenManager
}

// NewAuthService creates an AuthService wired with repository and TokenManager.
func NewAuthService(repo repository.AuthRepository, tokenMgr *TokenManager) AuthService {
	return &authService{repo: repo, tokenMgr: tokenMgr}
}

func (s *authService) Register(ctx context.Context, email, password string) (*domain.AuthSession, error) {
	normEmail := domain.NormalizeEmail(email)
	passwordHash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return nil, fmt.Errorf("hash password: %w", err)
	}

	rawRefresh, refreshHash, err := NewOpaqueToken()
	if err != nil {
		return nil, err
	}

	now := time.Now().UTC()
	user := &domain.User{
		ID:           uuid.New(),
		Email:        normEmail,
		PasswordHash: string(passwordHash),
		Role:         "user",
		Scopes:       domain.StringList(domain.StandardUserScopes()),
		CreatedAt:    now,
		UpdatedAt:    now,
	}
	rt := &domain.RefreshToken{
		ID:        uuid.New(),
		UserID:    user.ID,
		TokenHash: refreshHash,
		ExpiresAt: now.Add(s.tokenMgr.refreshTTL),
		CreatedAt: now,
	}
	if err := s.repo.CreateUserWithToken(ctx, user, rt); err != nil {
		return nil, err
	}
	return s.buildSession(*user, rawRefresh)
}

func (s *authService) Login(ctx context.Context, email, password string) (*domain.AuthSession, error) {
	normEmail := domain.NormalizeEmail(email)
	user, err := s.repo.FindUserByEmail(ctx, normEmail)
	if err != nil {
		if errors.Is(err, domain.ErrNotFound) {
			return nil, domain.ErrInvalidCredentials
		}
		return nil, err
	}
	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(password)); err != nil {
		return nil, domain.ErrInvalidCredentials
	}

	rawRefresh, refreshHash, err := NewOpaqueToken()
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	rt := &domain.RefreshToken{
		ID:        uuid.New(),
		UserID:    user.ID,
		TokenHash: refreshHash,
		ExpiresAt: now.Add(s.tokenMgr.refreshTTL),
		CreatedAt: now,
	}
	if err := s.repo.SaveRefreshToken(ctx, rt); err != nil {
		return nil, err
	}
	return s.buildSession(*user, rawRefresh)
}

func (s *authService) Refresh(ctx context.Context, rawRefreshToken string) (*domain.AuthSession, error) {
	if rawRefreshToken == "" {
		return nil, domain.ErrInvalidRefreshToken
	}
	oldHash := HashToken(rawRefreshToken)
	newRaw, newHash, err := NewOpaqueToken()
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	newToken := &domain.RefreshToken{
		ID:        uuid.New(),
		TokenHash: newHash,
		ExpiresAt: now.Add(s.tokenMgr.refreshTTL),
		CreatedAt: now,
	}
	user, err := s.repo.RotateRefreshToken(ctx, oldHash, newToken)
	if err != nil {
		return nil, err
	}
	return s.buildSession(*user, newRaw)
}

func (s *authService) Logout(ctx context.Context, rawRefreshToken string) error {
	if rawRefreshToken == "" {
		return nil
	}
	return s.repo.RevokeRefreshToken(ctx, HashToken(rawRefreshToken))
}

func (s *authService) buildSession(user domain.User, refreshToken string) (*domain.AuthSession, error) {
	accessToken, expiresIn, err := s.tokenMgr.IssueAccessToken(user)
	if err != nil {
		return nil, err
	}
	return &domain.AuthSession{
		User: domain.AuthUserView{
			ID:     user.ID,
			Email:  user.Email,
			Role:   user.Role,
			Scopes: []string(user.Scopes),
		},
		AccessToken:  accessToken,
		RefreshToken: refreshToken,
		TokenType:    "Bearer",
		ExpiresIn:    expiresIn,
	}, nil
}
