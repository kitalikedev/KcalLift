package handler

import (
	"errors"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/handler/response"
	"github.com/kitalikedev/kcallift/backend/internal/middleware"
	"github.com/kitalikedev/kcallift/backend/internal/service"
)

// UpdateProfileRequest defines the validated body for PUT /api/v1/profile.
type UpdateProfileRequest struct {
	DisplayName         string  `json:"display_name" validate:"required,min=2,max=80"`
	Sex                 string  `json:"sex" validate:"required,oneof=male female"`
	Age                 int     `json:"age" validate:"required,min=13,max=100"`
	HeightCM            float64 `json:"height_cm" validate:"required,min=100,max=250"`
	CurrentWeightKG     float64 `json:"current_weight_kg" validate:"required,min=30,max=300"`
	ActivityLevel       string  `json:"activity_level" validate:"required,oneof=sedentary light moderate active very_active"`
	Goal                string  `json:"goal" validate:"required,oneof=cut maintain bulk"`
	ExperienceLevel     string  `json:"experience_level" validate:"required,oneof=beginner intermediate advanced"`
	Equipment           string  `json:"equipment" validate:"required,oneof=full_gym home_dumbbell bodyweight"`
	WorkoutDaysPerWeek  int     `json:"workout_days_per_week" validate:"required,min=2,max=6"`
	Timezone            string  `json:"timezone" validate:"omitempty,max=64"`
	OnboardingCompleted bool    `json:"onboarding_completed"`
	TargetCalories      *int    `json:"target_calories" validate:"omitempty,min=1200,max=8000"`
	TargetProteinG      *int    `json:"target_protein_g" validate:"omitempty,min=40,max=500"`
	TargetCarbsG        *int    `json:"target_carbs_g" validate:"omitempty,min=20,max=1000"`
	TargetFatG          *int    `json:"target_fat_g" validate:"omitempty,min=25,max=300"`
}

// LogWeightRequest defines the validated body for POST /api/v1/weights.
type LogWeightRequest struct {
	WeightKG   float64 `json:"weight_kg" validate:"required,min=30,max=300"`
	LoggedDate string  `json:"logged_date" validate:"required,datetime=2006-01-02"`
	Note       string  `json:"note" validate:"max=200"`
}

// ProfileHandler serves /api/v1/profile and /api/v1/weights endpoints.
type ProfileHandler struct {
	profileService service.ProfileService
	validator      *validator.Validate
	onMutate       func(userID string)
}

// NewProfileHandler constructs a ProfileHandler with an optional post-mutation hook (e.g., cache invalidation).
func NewProfileHandler(profileService service.ProfileService, onMutate func(userID string)) *ProfileHandler {
	return &ProfileHandler{
		profileService: profileService,
		validator:      validator.New(),
		onMutate:       onMutate,
	}
}

// Get handles GET /api/v1/profile.
// @Summary Get user profile and targets
// @Tags Profile
// @Produce json
// @Security BearerAuth
// @Success 200 {object} response.Envelope[domain.Profile]
// @Failure 404 {object} response.Envelope[any]
// @Router /api/v1/profile [get]
func (h *ProfileHandler) Get(c *gin.Context) {
	claims, ok := middleware.AuthClaims(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required.", nil)
		return
	}
	profile, err := h.profileService.Get(c.Request.Context(), claims.UserID)
	if err != nil {
		if errors.Is(err, domain.ErrNotFound) {
			response.Error(c, http.StatusNotFound, "PROFILE_NOT_FOUND", "Profile has not been initialized yet.", nil)
			return
		}
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to load profile.", nil)
		return
	}
	c.Header("Cache-Control", "private, max-age=60")
	response.OK(c, http.StatusOK, *profile)
}

// Update handles PUT /api/v1/profile.
// @Summary Update profile and recalculate TDEE targets
// @Tags Profile
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param payload body UpdateProfileRequest true "Profile metrics and goals"
// @Success 200 {object} response.Envelope[domain.Profile]
// @Failure 400 {object} response.Envelope[any]
// @Router /api/v1/profile [put]
func (h *ProfileHandler) Update(c *gin.Context) {
	claims, ok := middleware.AuthClaims(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required.", nil)
		return
	}
	var req UpdateProfileRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_JSON", "Invalid request body.", nil)
		return
	}
	if fields := validateStructFields(h.validator, req); len(fields) > 0 {
		response.Error(c, http.StatusBadRequest, "VALIDATION_ERROR", "Please fix the highlighted fields.", fields)
		return
	}

	profile, err := h.profileService.Update(c.Request.Context(), claims.UserID, service.UpdateProfileInput{
		DisplayName:         req.DisplayName,
		Sex:                 req.Sex,
		Age:                 req.Age,
		HeightCM:            req.HeightCM,
		CurrentWeightKG:     req.CurrentWeightKG,
		ActivityLevel:       req.ActivityLevel,
		Goal:                req.Goal,
		ExperienceLevel:     req.ExperienceLevel,
		Equipment:           req.Equipment,
		WorkoutDaysPerWeek:  req.WorkoutDaysPerWeek,
		Timezone:            req.Timezone,
		OnboardingCompleted: req.OnboardingCompleted,
		TargetCalories:      req.TargetCalories,
		TargetProteinG:      req.TargetProteinG,
		TargetCarbsG:        req.TargetCarbsG,
		TargetFatG:          req.TargetFatG,
	})
	if err != nil {
		response.Error(c, http.StatusBadRequest, "TDEE_CALC_ERROR", err.Error(), nil)
		return
	}
	if h.onMutate != nil {
		h.onMutate(claims.UserID.String())
	}
	response.OK(c, http.StatusOK, *profile)
}

// ListWeights handles GET /api/v1/weights.
// @Summary List daily weight check-ins
// @Tags Profile
// @Produce json
// @Security BearerAuth
// @Param limit query int false "Maximum entries (1-365)"
// @Success 200 {object} response.Envelope[[]domain.WeightLog]
// @Router /api/v1/weights [get]
func (h *ProfileHandler) ListWeights(c *gin.Context) {
	claims, ok := middleware.AuthClaims(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required.", nil)
		return
	}
	limit := 30
	if raw := c.Query("limit"); raw != "" {
		if parsed, err := strconv.Atoi(raw); err == nil && parsed > 0 && parsed <= 365 {
			limit = parsed
		}
	}
	logs, err := h.profileService.ListWeights(c.Request.Context(), claims.UserID, limit)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to load weight history.", nil)
		return
	}
	response.OK(c, http.StatusOK, logs)
}

// LogWeight handles POST /api/v1/weights.
// @Summary Log daily weight and atomically sync TDEE targets
// @Tags Profile
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param payload body LogWeightRequest true "Weight log entry"
// @Success 201 {object} response.Envelope[service.WeightLogResult]
// @Failure 400 {object} response.Envelope[any]
// @Failure 404 {object} response.Envelope[any]
// @Router /api/v1/weights [post]
func (h *ProfileHandler) LogWeight(c *gin.Context) {
	claims, ok := middleware.AuthClaims(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required.", nil)
		return
	}
	var req LogWeightRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_JSON", "Invalid request body.", nil)
		return
	}
	if fields := validateStructFields(h.validator, req); len(fields) > 0 {
		response.Error(c, http.StatusBadRequest, "VALIDATION_ERROR", "Please fix the highlighted fields.", fields)
		return
	}
	res, err := h.profileService.LogWeight(c.Request.Context(), claims.UserID, service.LogWeightInput{
		WeightKG:   req.WeightKG,
		LoggedDate: req.LoggedDate,
		Note:       req.Note,
	})
	if err != nil {
		if errors.Is(err, domain.ErrNotFound) {
			response.Error(c, http.StatusNotFound, "PROFILE_NOT_FOUND", "Complete profile onboarding before logging weight.", nil)
			return
		}
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to save weight check-in.", nil)
		return
	}
	if h.onMutate != nil {
		h.onMutate(claims.UserID.String())
	}
	response.OK(c, http.StatusCreated, *res)
}
