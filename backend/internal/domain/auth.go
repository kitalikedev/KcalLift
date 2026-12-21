package domain

import (
	"errors"
	"regexp"
	"strings"
	"unicode"

	"github.com/google/uuid"
)

const (
	ScopeReadProfile   = "read:profile"
	ScopeWriteProfile  = "write:profile"
	ScopeReadMeals     = "read:meals"
	ScopeWriteMeals    = "write:meals"
	ScopeAIAnalyze     = "ai:analyze"
	ScopeReadWorkouts  = "read:workouts"
	ScopeWriteWorkouts = "write:workouts"
	ScopeAdmin         = "admin"
)

var (
	ErrEmailExists         = errors.New("email already registered")
	ErrInvalidCredentials  = errors.New("invalid email or password")
	ErrInvalidRefreshToken = errors.New("invalid or expired refresh token")
	ErrNotFound            = errors.New("record not found")
	ErrForbidden           = errors.New("forbidden")
	ErrValidation          = errors.New("validation error")
)

var htmlTagRegex = regexp.MustCompile(`<[^>]*>`)

// StandardUserScopes returns the default scope set assigned to newly registered users.
func StandardUserScopes() []string {
	return []string{
		ScopeReadProfile,
		ScopeWriteProfile,
		ScopeReadMeals,
		ScopeWriteMeals,
		ScopeAIAnalyze,
		ScopeReadWorkouts,
		ScopeWriteWorkouts,
	}
}

// AuthClaims holds verified identity and scope claims extracted from a JWT access token.
type AuthClaims struct {
	UserID uuid.UUID `json:"user_id"`
	Email  string    `json:"email"`
	Role   string    `json:"role"`
	Scopes []string  `json:"scopes"`
}

// AuthUserView exposes safe public user fields in auth responses.
type AuthUserView struct {
	ID     uuid.UUID `json:"id"`
	Email  string    `json:"email"`
	Role   string    `json:"role"`
	Scopes []string  `json:"scopes"`
}

// AuthSession represents an issued JWT access/refresh token pair and user summary.
type AuthSession struct {
	User         AuthUserView `json:"user"`
	AccessToken  string       `json:"access_token"`
	RefreshToken string       `json:"refresh_token"`
	TokenType    string       `json:"token_type"`
	ExpiresIn    int64        `json:"expires_in"`
}

// SanitizeText trims whitespace, strips HTML tags, and removes ASCII control characters.
func SanitizeText(raw string) string {
	stripped := htmlTagRegex.ReplaceAllString(raw, "")
	var b strings.Builder
	b.Grow(len(stripped))
	for _, r := range stripped {
		if unicode.IsControl(r) && r != '\n' && r != '\t' {
			continue
		}
		b.WriteRune(r)
	}
	return strings.TrimSpace(b.String())
}

// NormalizeEmail trims and lowercases an email address.
func NormalizeEmail(raw string) string {
	return strings.ToLower(strings.TrimSpace(raw))
}
