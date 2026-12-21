package handler

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/handler/response"
	"github.com/kitalikedev/kcallift/backend/internal/middleware"
)

var requestValidator = validator.New()

// DeletedIDResponse confirms deletion of an owned or admin-managed resource.
type DeletedIDResponse struct {
	Deleted bool   `json:"deleted"`
	ID      string `json:"id"`
}

func requireClaims(c *gin.Context) (*domain.AuthClaims, bool) {
	claims, ok := middleware.AuthClaims(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required.", nil)
		return nil, false
	}
	return claims, true
}

func bindJSON[T any](c *gin.Context) (*T, bool) {
	var req T
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_JSON", "Invalid request body.", nil)
		return nil, false
	}
	return &req, true
}

func validateRequest(c *gin.Context, value any) bool {
	if fields := validateStructFields(value); len(fields) > 0 {
		response.Error(c, http.StatusBadRequest, "VALIDATION_ERROR", "Please fix the highlighted fields.", fields)
		return false
	}
	return true
}

func bindAndValidate[T any](c *gin.Context) (*T, bool) {
	req, ok := bindJSON[T](c)
	if !ok {
		return nil, false
	}
	if !validateRequest(c, *req) {
		return nil, false
	}
	return req, true
}

func parseUUIDParam(c *gin.Context, param, label string) (uuid.UUID, bool) {
	id, err := uuid.Parse(c.Param(param))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_ID", label+" must be a valid UUID.", nil)
		return uuid.Nil, false
	}
	return id, true
}

type domainErrorOpts struct {
	validationCode string
	notFoundCode   string
	notFoundMsg    string
	forbiddenMsg   string
	internalMsg    string
}

func writeDomainError(c *gin.Context, err error, opts domainErrorOpts) {
	switch {
	case errors.Is(err, domain.ErrValidation):
		code := opts.validationCode
		if code == "" {
			code = "VALIDATION_ERROR"
		}
		response.Error(c, http.StatusBadRequest, code, err.Error(), nil)
	case errors.Is(err, domain.ErrNotFound):
		response.Error(c, http.StatusNotFound, opts.notFoundCode, opts.notFoundMsg, nil)
	case errors.Is(err, domain.ErrForbidden):
		response.Error(c, http.StatusForbidden, "FORBIDDEN", opts.forbiddenMsg, nil)
	default:
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", opts.internalMsg, nil)
	}
}

func validateStructFields(value any) map[string]string {
	err := requestValidator.Struct(value)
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
