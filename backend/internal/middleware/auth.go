package middleware

import (
	"crypto/hmac"
	"net/http"
	"slices"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/handler/response"
)

// AccessTokenVerifier validates a raw Bearer JWT and returns its verified claims.
type AccessTokenVerifier interface {
	VerifyAccessToken(tokenStr string) (*domain.AuthClaims, error)
}

const (
	AuthClaimsContextKey = "auth_claims"
	CSRFCookieName       = "kcallift_csrf"
	CSRFHeaderName       = "X-CSRF-Token"
)

// AuthClaims extracts verified JWT claims from the Gin context.
func AuthClaims(c *gin.Context) (*domain.AuthClaims, bool) {
	raw, ok := c.Get(AuthClaimsContextKey)
	if !ok {
		return nil, false
	}
	claims, ok := raw.(*domain.AuthClaims)
	return claims, ok
}

// RequireAuth validates the Bearer access token and attaches verified claims to context.
func RequireAuth(verifier AccessTokenVerifier) gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := strings.TrimSpace(c.GetHeader("Authorization"))
		parts := strings.SplitN(authHeader, " ", 2)
		if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") || strings.TrimSpace(parts[1]) == "" {
			response.Error(c, http.StatusUnauthorized, "UNAUTHORIZED", "Missing or malformed Authorization Bearer token.", nil)
			c.Abort()
			return
		}
		claims, err := verifier.VerifyAccessToken(strings.TrimSpace(parts[1]))
		if err != nil {
			response.Error(c, http.StatusUnauthorized, "UNAUTHORIZED", "Invalid or expired access token.", nil)
			c.Abort()
			return
		}
		c.Set(AuthClaimsContextKey, claims)
		c.Next()
	}
}

// RequireScopes enforces that the authenticated token contains all required scopes (or admin).
func RequireScopes(required ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		claims, ok := AuthClaims(c)
		if !ok {
			response.Error(c, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required.", nil)
			c.Abort()
			return
		}
		if slices.Contains(claims.Scopes, domain.ScopeAdmin) {
			c.Next()
			return
		}
		for _, scope := range required {
			if !slices.Contains(claims.Scopes, scope) {
				response.Error(c, http.StatusForbidden, "FORBIDDEN", "Insufficient token scope for this endpoint.", nil)
				c.Abort()
				return
			}
		}
		c.Next()
	}
}

// CSRFDoubleSubmit guards unsafe cookie-based web requests while permitting stateless Bearer API clients.
func CSRFDoubleSubmit() gin.HandlerFunc {
	return func(c *gin.Context) {
		switch c.Request.Method {
		case http.MethodGet, http.MethodHead, http.MethodOptions:
			c.Next()
			return
		}
		// Stateless Bearer clients (e.g., mobile app or API consumers) bypass cookie CSRF checks.
		if strings.HasPrefix(strings.ToLower(strings.TrimSpace(c.GetHeader("Authorization"))), "bearer ") {
			c.Next()
			return
		}
		cookieToken, err := c.Cookie(CSRFCookieName)
		if err != nil || cookieToken == "" {
			c.Next()
			return
		}
		headerToken := strings.TrimSpace(c.GetHeader(CSRFHeaderName))
		if headerToken == "" || !hmac.Equal([]byte(cookieToken), []byte(headerToken)) {
			response.Error(c, http.StatusForbidden, "CSRF_INVALID", "Invalid or missing CSRF token.", nil)
			c.Abort()
			return
		}
		c.Next()
	}
}
