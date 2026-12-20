package handler

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/handler/response"
	"github.com/kitalikedev/kcallift/backend/internal/middleware"
	"github.com/kitalikedev/kcallift/backend/internal/service"
)

// AuthCredentialsRequest defines the payload for registration and login.
type AuthCredentialsRequest struct {
	Email    string `json:"email" validate:"required,email,max=254"`
	Password string `json:"password" validate:"required,min=8,max=72"`
}

// RefreshTokenRequest defines the payload for refresh rotation and logout.
type RefreshTokenRequest struct {
	RefreshToken string `json:"refresh_token" validate:"required,min=16"`
}

// CSRFTokenResponse wraps an issued double-submit CSRF token.
type CSRFTokenResponse struct {
	CSRFToken string `json:"csrf_token"`
}

// LogoutResponse confirms refresh token revocation.
type LogoutResponse struct {
	LoggedOut bool `json:"logged_out"`
}

// AuthHandler handles /api/v1/auth endpoints.
type AuthHandler struct {
	authService  service.AuthService
	validator    *validator.Validate
	secureCookie bool
}

// NewAuthHandler constructs an AuthHandler.
func NewAuthHandler(authService service.AuthService, secureCookie bool) *AuthHandler {
	return &AuthHandler{
		authService:  authService,
		validator:    validator.New(),
		secureCookie: secureCookie,
	}
}

// CSRFToken issues a double-submit CSRF cookie and returns its token value.
// @Summary Issue CSRF token
// @Tags Auth
// @Produce json
// @Success 200 {object} response.Envelope[CSRFTokenResponse]
// @Router /api/v1/auth/csrf [get]
func (h *AuthHandler) CSRFToken(c *gin.Context) {
	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to generate CSRF token.", nil)
		return
	}
	token := hex.EncodeToString(buf)
	c.SetSameSite(http.SameSiteLaxMode)
	c.SetCookie(middleware.CSRFCookieName, token, 3600, "/", "", h.secureCookie, false)
	response.OK(c, http.StatusOK, CSRFTokenResponse{CSRFToken: token})
}

// Register creates a new user account and issues JWT access/refresh tokens.
// @Summary Register account
// @Tags Auth
// @Accept json
// @Produce json
// @Param payload body AuthCredentialsRequest true "Registration credentials"
// @Success 201 {object} response.Envelope[domain.AuthSession]
// @Failure 400 {object} response.Envelope[any]
// @Failure 409 {object} response.Envelope[any]
// @Router /api/v1/auth/register [post]
func (h *AuthHandler) Register(c *gin.Context) {
	var req AuthCredentialsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_JSON", "Invalid request body.", nil)
		return
	}
	if fields := validateStructFields(h.validator, req); len(fields) > 0 {
		response.Error(c, http.StatusBadRequest, "VALIDATION_ERROR", "Please fix the highlighted fields.", fields)
		return
	}
	session, err := h.authService.Register(c.Request.Context(), req.Email, req.Password)
	if err != nil {
		if errors.Is(err, domain.ErrEmailExists) {
			response.Error(c, http.StatusConflict, "EMAIL_EXISTS", "An account with this email already exists.", map[string]string{"email": "already registered"})
			return
		}
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Could not register account.", nil)
		return
	}
	response.OK(c, http.StatusCreated, *session)
}

// Login authenticates an existing user and issues JWT access/refresh tokens.
// @Summary Sign in
// @Tags Auth
// @Accept json
// @Produce json
// @Param payload body AuthCredentialsRequest true "Login credentials"
// @Success 200 {object} response.Envelope[domain.AuthSession]
// @Failure 400 {object} response.Envelope[any]
// @Failure 401 {object} response.Envelope[any]
// @Router /api/v1/auth/login [post]
func (h *AuthHandler) Login(c *gin.Context) {
	var req AuthCredentialsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_JSON", "Invalid request body.", nil)
		return
	}
	if fields := validateStructFields(h.validator, req); len(fields) > 0 {
		response.Error(c, http.StatusBadRequest, "VALIDATION_ERROR", "Please fix the highlighted fields.", fields)
		return
	}
	session, err := h.authService.Login(c.Request.Context(), req.Email, req.Password)
	if err != nil {
		if errors.Is(err, domain.ErrInvalidCredentials) {
			response.Error(c, http.StatusUnauthorized, "INVALID_CREDENTIALS", "Invalid email or password.", nil)
			return
		}
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Could not sign in.", nil)
		return
	}
	response.OK(c, http.StatusOK, *session)
}

// Refresh rotates a valid refresh token and issues a new token pair.
// @Summary Refresh access token
// @Tags Auth
// @Accept json
// @Produce json
// @Param payload body RefreshTokenRequest true "Refresh token"
// @Success 200 {object} response.Envelope[domain.AuthSession]
// @Failure 401 {object} response.Envelope[any]
// @Router /api/v1/auth/refresh [post]
func (h *AuthHandler) Refresh(c *gin.Context) {
	var req RefreshTokenRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_JSON", "Invalid request body.", nil)
		return
	}
	if fields := validateStructFields(h.validator, req); len(fields) > 0 {
		response.Error(c, http.StatusBadRequest, "VALIDATION_ERROR", "Please provide a valid refresh token.", fields)
		return
	}
	session, err := h.authService.Refresh(c.Request.Context(), req.RefreshToken)
	if err != nil {
		if errors.Is(err, domain.ErrInvalidRefreshToken) {
			response.Error(c, http.StatusUnauthorized, "INVALID_REFRESH_TOKEN", "Refresh token is invalid, expired, or already revoked.", nil)
			return
		}
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Could not refresh session.", nil)
		return
	}
	response.OK(c, http.StatusOK, *session)
}

// Logout revokes the supplied refresh token.
// @Summary Sign out
// @Tags Auth
// @Accept json
// @Produce json
// @Param payload body RefreshTokenRequest true "Refresh token to revoke"
// @Success 200 {object} response.Envelope[LogoutResponse]
// @Security BearerAuth
// @Router /api/v1/auth/logout [post]
func (h *AuthHandler) Logout(c *gin.Context) {
	var req RefreshTokenRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_JSON", "Invalid request body.", nil)
		return
	}
	_ = h.authService.Logout(c.Request.Context(), req.RefreshToken)
	response.OK(c, http.StatusOK, LogoutResponse{LoggedOut: true})
}

func validateStructFields(v *validator.Validate, value any) map[string]string {
	err := v.Struct(value)
	if err == nil {
		return nil
	}
	var ve validator.ValidationErrors
	if !errors.As(err, &ve) {
		return map[string]string{"_error": "invalid payload"}
	}
	fields := make(map[string]string, len(ve))
	for _, fe := range ve {
		key := fe.Field()
		switch fe.Tag() {
		case "required":
			fields[key] = "is required"
		case "email":
			fields[key] = "must be a valid email address"
		case "min":
			fields[key] = "must be at least " + fe.Param()
		case "max":
			fields[key] = "must be at most " + fe.Param()
		default:
			fields[key] = "is invalid"
		}
	}
	return fields
}
