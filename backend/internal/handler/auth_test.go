package handler

import (
	"bytes"
	"context"
	"encoding/json"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"sync"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/handler/response"
	"github.com/kitalikedev/kcallift/backend/internal/middleware"
	"github.com/kitalikedev/kcallift/backend/internal/repository"
	"github.com/kitalikedev/kcallift/backend/internal/service"
)

type memAuthRepo struct {
	mu     sync.Mutex
	users  map[uuid.UUID]domain.User
	byMail map[string]uuid.UUID
	tokens map[string]domain.RefreshToken
}

func newMemAuthRepo() *memAuthRepo {
	return &memAuthRepo{
		users:  make(map[uuid.UUID]domain.User),
		byMail: make(map[string]uuid.UUID),
		tokens: make(map[string]domain.RefreshToken),
	}
}

func (m *memAuthRepo) CreateUserWithToken(_ context.Context, user *domain.User, token *domain.RefreshToken) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if _, exists := m.byMail[user.Email]; exists {
		return domain.ErrEmailExists
	}
	m.users[user.ID] = *user
	m.byMail[user.Email] = user.ID
	m.tokens[token.TokenHash] = *token
	return nil
}

func (m *memAuthRepo) FindUserByEmail(_ context.Context, email string) (*domain.User, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	id, ok := m.byMail[email]
	if !ok {
		return nil, domain.ErrNotFound
	}
	u := m.users[id]
	return &u, nil
}

func (m *memAuthRepo) FindUserByID(_ context.Context, id uuid.UUID) (*domain.User, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	u, ok := m.users[id]
	if !ok {
		return nil, domain.ErrNotFound
	}
	return &u, nil
}

func (m *memAuthRepo) SaveRefreshToken(_ context.Context, token *domain.RefreshToken) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.tokens[token.TokenHash] = *token
	return nil
}

func (m *memAuthRepo) RotateRefreshToken(_ context.Context, oldHash string, newToken *domain.RefreshToken) (*domain.User, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	existing, ok := m.tokens[oldHash]
	if !ok || existing.RevokedAt != nil || time.Now().UTC().After(existing.ExpiresAt) {
		return nil, domain.ErrInvalidRefreshToken
	}
	now := time.Now().UTC()
	existing.RevokedAt = &now
	m.tokens[oldHash] = existing
	u := m.users[existing.UserID]
	newToken.UserID = u.ID
	m.tokens[newToken.TokenHash] = *newToken
	return &u, nil
}

func (m *memAuthRepo) RevokeRefreshToken(_ context.Context, tokenHash string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if existing, ok := m.tokens[tokenHash]; ok {
		now := time.Now().UTC()
		existing.RevokedAt = &now
		m.tokens[tokenHash] = existing
	}
	return nil
}

func newAuthTestRouter(t *testing.T) (*gin.Engine, *service.TokenManager) {
	t.Helper()
	gin.SetMode(gin.TestMode)
	logger := slog.New(slog.NewJSONHandler(&bytes.Buffer{}, nil))
	tm := service.NewTokenManager("test-secret-key-at-least-32-chars", 15*time.Minute, time.Hour)
	authSvc := service.NewAuthService(newMemAuthRepo(), tm)
	healthSvc := service.NewHealthService("kcallift-api", "0.1.0", time.Second, repository.NewHealthRepository(map[string]domain.HealthChecker{}))
	r := NewRouter(RouterDeps{
		Logger:         logger,
		AllowedOrigins: []string{"http://localhost:3000"},
		HealthHandler:  NewHealthHandler(healthSvc),
		AuthHandler:    NewAuthHandler(authSvc, false),
		TokenManager:   tm,
	})
	r.GET("/api/v1/protected-admin", middleware.RequireAuth(tm), middleware.RequireScopes(domain.ScopeAdmin), func(c *gin.Context) {
		response.OK(c, http.StatusOK, gin.H{"ok": true})
	})
	r.GET("/api/v1/protected-meals", middleware.RequireAuth(tm), middleware.RequireScopes(domain.ScopeReadMeals), func(c *gin.Context) {
		response.OK(c, http.StatusOK, gin.H{"ok": true})
	})
	return r, tm
}

func doJSON(r *gin.Engine, method, path string, payload any, headers map[string]string, cookies ...*http.Cookie) *httptest.ResponseRecorder {
	var body bytes.Buffer
	if payload != nil {
		_ = json.NewEncoder(&body).Encode(payload)
	}
	req := httptest.NewRequest(method, path, &body)
	req.Header.Set("Content-Type", "application/json")
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	for _, ck := range cookies {
		req.AddCookie(ck)
	}
	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, req)
	return rec
}

func TestAuthLifecycleAndScopesAndCSRF(t *testing.T) {
	r, tm := newAuthTestRouter(t)

	// Validation error on weak password
	recBad := doJSON(r, http.MethodPost, "/api/v1/auth/register", map[string]string{
		"email":    "bad",
		"password": "short",
	}, nil)
	if recBad.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 on invalid register, got %d body=%s", recBad.Code, recBad.Body.String())
	}

	// Register user
	recReg := doJSON(r, http.MethodPost, "/api/v1/auth/register", map[string]string{
		"email":    "Alex@Example.com",
		"password": "StrongPassword123!",
	}, nil)
	if recReg.Code != http.StatusCreated {
		t.Fatalf("expected 201 on register, got %d body=%s", recReg.Code, recReg.Body.String())
	}
	var regEnv response.Envelope[domain.AuthSession]
	if err := json.Unmarshal(recReg.Body.Bytes(), &regEnv); err != nil || regEnv.Data == nil {
		t.Fatalf("decode register envelope failed: %v", err)
	}
	if regEnv.Data.User.Email != "alex@example.com" {
		t.Fatalf("expected normalized email, got %q", regEnv.Data.User.Email)
	}

	// Duplicate register returns 409
	recDup := doJSON(r, http.MethodPost, "/api/v1/auth/register", map[string]string{
		"email":    "alex@example.com",
		"password": "StrongPassword123!",
	}, nil)
	if recDup.Code != http.StatusConflict {
		t.Fatalf("expected 409 on duplicate email, got %d", recDup.Code)
	}

	// Wrong login returns 401
	recBadLogin := doJSON(r, http.MethodPost, "/api/v1/auth/login", map[string]string{
		"email":    "alex@example.com",
		"password": "WrongPassword!",
	}, nil)
	if recBadLogin.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 on wrong password, got %d", recBadLogin.Code)
	}

	// Valid login
	recLogin := doJSON(r, http.MethodPost, "/api/v1/auth/login", map[string]string{
		"email":    "alex@example.com",
		"password": "StrongPassword123!",
	}, nil)
	if recLogin.Code != http.StatusOK {
		t.Fatalf("expected 200 on login, got %d", recLogin.Code)
	}
	var loginEnv response.Envelope[domain.AuthSession]
	_ = json.Unmarshal(recLogin.Body.Bytes(), &loginEnv)
	access := loginEnv.Data.AccessToken
	refresh := loginEnv.Data.RefreshToken

	// Refresh rotation invalidates old refresh token
	recRef := doJSON(r, http.MethodPost, "/api/v1/auth/refresh", map[string]string{
		"refresh_token": refresh,
	}, nil)
	if recRef.Code != http.StatusOK {
		t.Fatalf("expected 200 on refresh, got %d body=%s", recRef.Code, recRef.Body.String())
	}
	var refEnv response.Envelope[domain.AuthSession]
	_ = json.Unmarshal(recRef.Body.Bytes(), &refEnv)

	recReplay := doJSON(r, http.MethodPost, "/api/v1/auth/refresh", map[string]string{
		"refresh_token": refresh,
	}, nil)
	if recReplay.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 on refresh token replay, got %d", recReplay.Code)
	}

	// Logout revokes new refresh token
	recOut := doJSON(r, http.MethodPost, "/api/v1/auth/logout", map[string]string{
		"refresh_token": refEnv.Data.RefreshToken,
	}, map[string]string{"Authorization": "Bearer " + access})
	if recOut.Code != http.StatusOK {
		t.Fatalf("expected 200 on logout, got %d", recOut.Code)
	}
	recAfterOut := doJSON(r, http.MethodPost, "/api/v1/auth/refresh", map[string]string{
		"refresh_token": refEnv.Data.RefreshToken,
	}, nil)
	if recAfterOut.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 after logout revocation, got %d", recAfterOut.Code)
	}

	// Scopes enforcement: user can read meals (200) but cannot hit admin route (403)
	recMeals := doJSON(r, http.MethodGet, "/api/v1/protected-meals", nil, map[string]string{
		"Authorization": "Bearer " + access,
	})
	if recMeals.Code != http.StatusOK {
		t.Fatalf("expected 200 with read:meals scope, got %d", recMeals.Code)
	}
	recAdmin := doJSON(r, http.MethodGet, "/api/v1/protected-admin", nil, map[string]string{
		"Authorization": "Bearer " + access,
	})
	if recAdmin.Code != http.StatusForbidden {
		t.Fatalf("expected 403 without admin scope, got %d", recAdmin.Code)
	}

	// Missing Bearer returns 401
	recNoAuth := doJSON(r, http.MethodGet, "/api/v1/protected-meals", nil, nil)
	if recNoAuth.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 without bearer token, got %d", recNoAuth.Code)
	}

	// CSRF double-submit check
	recCSRF := doJSON(r, http.MethodGet, "/api/v1/auth/csrf", nil, nil)
	if recCSRF.Code != http.StatusOK {
		t.Fatalf("expected 200 on csrf issue, got %d", recCSRF.Code)
	}
	var csrfEnv response.Envelope[CSRFTokenResponse]
	_ = json.Unmarshal(recCSRF.Body.Bytes(), &csrfEnv)
	csrfCookie := &http.Cookie{Name: middleware.CSRFCookieName, Value: csrfEnv.Data.CSRFToken}

	recCSRFBad := doJSON(r, http.MethodPost, "/api/v1/auth/login", map[string]string{
		"email":    "alex@example.com",
		"password": "StrongPassword123!",
	}, map[string]string{middleware.CSRFHeaderName: "mismatch"}, csrfCookie)
	if recCSRFBad.Code != http.StatusForbidden {
		t.Fatalf("expected 403 on mismatched CSRF header, got %d", recCSRFBad.Code)
	}

	recCSRFOK := doJSON(r, http.MethodPost, "/api/v1/auth/login", map[string]string{
		"email":    "alex@example.com",
		"password": "StrongPassword123!",
	}, map[string]string{middleware.CSRFHeaderName: csrfEnv.Data.CSRFToken}, csrfCookie)
	if recCSRFOK.Code != http.StatusOK {
		t.Fatalf("expected 200 on matching CSRF header, got %d", recCSRFOK.Code)
	}

	// Reject wrong signing algorithm (alg:none / HS384)
	badAlg := jwt.NewWithClaims(jwt.SigningMethodHS384, jwt.MapClaims{
		"sub": uuid.NewString(),
		"exp": time.Now().Add(time.Hour).Unix(),
	})
	signedBad, _ := badAlg.SignedString([]byte("test-secret-key-at-least-32-chars"))
	if _, err := tm.VerifyAccessToken(signedBad); err == nil {
		t.Fatalf("expected HS384 token to be rejected")
	}
}
