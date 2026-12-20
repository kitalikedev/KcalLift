package handler

import (
	"errors"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/handler/response"
	"github.com/kitalikedev/kcallift/backend/internal/middleware"
	"github.com/kitalikedev/kcallift/backend/internal/service"
)

// CreateCompletionRequest defines the body for POST /api/v1/workouts/completions.
type CreateCompletionRequest struct {
	ProgramID       string `json:"program_id" validate:"required,min=2,max=80"`
	SessionDayIndex int    `json:"session_day_index" validate:"required,min=1,max=7"`
	WeekStartDate   string `json:"week_start_date" validate:"omitempty,datetime=2006-01-02"`
}

// UpsertProgramRequest defines the admin body for creating/updating a workout program.
type UpsertProgramRequest struct {
	ID              string `json:"id" validate:"required,min=2,max=80"`
	Name            string `json:"name" validate:"required,min=2,max=120"`
	Goal            string `json:"goal" validate:"required,oneof=cut maintain bulk"`
	ExperienceLevel string `json:"experience_level" validate:"required,oneof=beginner intermediate advanced"`
	Equipment       string `json:"equipment" validate:"required,oneof=full_gym home_dumbbell bodyweight"`
	DaysPerWeek     int    `json:"days_per_week" validate:"required,min=2,max=6"`
	Summary         string `json:"summary" validate:"required,min=5,max=500"`
	IsActive        bool   `json:"is_active"`
}

// DeletedIDResponse confirms deletion of a resource.
type DeletedIDResponse struct {
	Deleted bool   `json:"deleted"`
	ID      string `json:"id"`
}

// WorkoutHandler serves dashboard summary, workout recommendations, completions, and admin program CRUD.
type WorkoutHandler struct {
	workoutService   service.WorkoutService
	dashboardService service.DashboardService
	validator        *validator.Validate
	onMutate         func(kind, userID string)
}

// NewWorkoutHandler constructs a WorkoutHandler with optional cache invalidation hook.
func NewWorkoutHandler(
	workoutService service.WorkoutService,
	dashboardService service.DashboardService,
	onMutate func(kind, userID string),
) *WorkoutHandler {
	return &WorkoutHandler{
		workoutService:   workoutService,
		dashboardService: dashboardService,
		validator:        validator.New(),
		onMutate:         onMutate,
	}
}

// DashboardSummary handles GET /api/v1/dashboard/summary.
// @Summary Daily dashboard summary and Closed-Loop Insight
// @Tags Dashboard
// @Produce json
// @Security BearerAuth
// @Param date query string false "Target date (YYYY-MM-DD)"
// @Success 200 {object} response.Envelope[domain.DashboardSummary]
// @Router /api/v1/dashboard/summary [get]
func (h *WorkoutHandler) DashboardSummary(c *gin.Context) {
	claims, ok := middleware.AuthClaims(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required.", nil)
		return
	}
	dateISO := c.Query("date")
	if dateISO == "" {
		dateISO = time.Now().UTC().Format("2006-01-02")
	}
	summary, err := h.dashboardService.GetSummary(c.Request.Context(), claims.UserID, dateISO)
	if err != nil {
		if errors.Is(err, domain.ErrNotFound) {
			response.Error(c, http.StatusNotFound, "PROFILE_NOT_FOUND", "Complete onboarding to view dashboard summary.", nil)
			return
		}
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to load dashboard summary.", nil)
		return
	}
	response.OK(c, http.StatusOK, *summary)
}

// GetRecommendation handles GET /api/v1/workouts/recommendations.
// @Summary Get best-matched adaptive workout split
// @Tags Workouts
// @Produce json
// @Security BearerAuth
// @Success 200 {object} response.Envelope[domain.WorkoutRecommendation]
// @Router /api/v1/workouts/recommendations [get]
func (h *WorkoutHandler) GetRecommendation(c *gin.Context) {
	claims, ok := middleware.AuthClaims(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required.", nil)
		return
	}
	rec, err := h.workoutService.GetRecommendation(c.Request.Context(), claims.UserID, time.Now().UTC())
	if err != nil {
		if errors.Is(err, domain.ErrNotFound) {
			response.Error(c, http.StatusNotFound, "NOT_FOUND", "Profile or active workout programs not found.", nil)
			return
		}
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to generate recommendation.", nil)
		return
	}
	response.OK(c, http.StatusOK, *rec)
}

// ListCompletions handles GET /api/v1/workouts/completions.
func (h *WorkoutHandler) ListCompletions(c *gin.Context) {
	claims, ok := middleware.AuthClaims(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required.", nil)
		return
	}
	rows, err := h.workoutService.ListCompletions(c.Request.Context(), claims.UserID, c.Query("week_start"))
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to list completions.", nil)
		return
	}
	response.OK(c, http.StatusOK, rows)
}

// MarkComplete handles POST /api/v1/workouts/completions.
func (h *WorkoutHandler) MarkComplete(c *gin.Context) {
	claims, ok := middleware.AuthClaims(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required.", nil)
		return
	}
	var req CreateCompletionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_JSON", "Invalid request body.", nil)
		return
	}
	if fields := validateStructFields(h.validator, req); len(fields) > 0 {
		response.Error(c, http.StatusBadRequest, "VALIDATION_ERROR", "Please fix the highlighted fields.", fields)
		return
	}
	row, err := h.workoutService.MarkComplete(c.Request.Context(), claims.UserID, req.ProgramID, req.SessionDayIndex, req.WeekStartDate)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to mark session complete.", nil)
		return
	}
	if h.onMutate != nil {
		h.onMutate("dashboard", claims.UserID.String())
	}
	response.OK(c, http.StatusCreated, *row)
}

// DeleteCompletion handles DELETE /api/v1/workouts/completions/:id.
func (h *WorkoutHandler) DeleteCompletion(c *gin.Context) {
	claims, ok := middleware.AuthClaims(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required.", nil)
		return
	}
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_ID", "Completion ID must be a valid UUID.", nil)
		return
	}
	if err := h.workoutService.RemoveCompletion(c.Request.Context(), claims.UserID, id); err != nil {
		if errors.Is(err, domain.ErrNotFound) {
			response.Error(c, http.StatusNotFound, "NOT_FOUND", "Completion record not found.", nil)
			return
		}
		if errors.Is(err, domain.ErrForbidden) {
			response.Error(c, http.StatusForbidden, "FORBIDDEN", "You do not own this completion record.", nil)
			return
		}
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to delete completion.", nil)
		return
	}
	if h.onMutate != nil {
		h.onMutate("dashboard", claims.UserID.String())
	}
	response.OK(c, http.StatusOK, DeletedIDResponse{Deleted: true, ID: id.String()})
}

// CreateProgram handles POST /api/v1/workouts/programs (admin scope only).
func (h *WorkoutHandler) CreateProgram(c *gin.Context) {
	var req UpsertProgramRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_JSON", "Invalid request body.", nil)
		return
	}
	if fields := validateStructFields(h.validator, req); len(fields) > 0 {
		response.Error(c, http.StatusBadRequest, "VALIDATION_ERROR", "Please fix the highlighted fields.", fields)
		return
	}
	p := domain.WorkoutProgram{
		ID:              req.ID,
		Name:            req.Name,
		Goal:            req.Goal,
		ExperienceLevel: req.ExperienceLevel,
		Equipment:       req.Equipment,
		DaysPerWeek:     req.DaysPerWeek,
		Summary:         req.Summary,
		IsActive:        req.IsActive,
	}
	if err := h.workoutService.CreateProgram(c.Request.Context(), &p); err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to create workout program.", nil)
		return
	}
	if h.onMutate != nil {
		h.onMutate("workouts", "")
	}
	response.OK(c, http.StatusCreated, p)
}

// UpdateProgram handles PUT /api/v1/workouts/programs/:id (admin scope only).
func (h *WorkoutHandler) UpdateProgram(c *gin.Context) {
	var req UpsertProgramRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_JSON", "Invalid request body.", nil)
		return
	}
	req.ID = c.Param("id")
	if fields := validateStructFields(h.validator, req); len(fields) > 0 {
		response.Error(c, http.StatusBadRequest, "VALIDATION_ERROR", "Please fix the highlighted fields.", fields)
		return
	}
	p := domain.WorkoutProgram{
		ID:              req.ID,
		Name:            req.Name,
		Goal:            req.Goal,
		ExperienceLevel: req.ExperienceLevel,
		Equipment:       req.Equipment,
		DaysPerWeek:     req.DaysPerWeek,
		Summary:         req.Summary,
		IsActive:        req.IsActive,
	}
	if err := h.workoutService.UpdateProgram(c.Request.Context(), &p); err != nil {
		if errors.Is(err, domain.ErrNotFound) {
			response.Error(c, http.StatusNotFound, "NOT_FOUND", "Workout program not found.", nil)
			return
		}
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to update workout program.", nil)
		return
	}
	if h.onMutate != nil {
		h.onMutate("workouts", "")
	}
	response.OK(c, http.StatusOK, p)
}

// DeleteProgram handles DELETE /api/v1/workouts/programs/:id (admin scope only).
func (h *WorkoutHandler) DeleteProgram(c *gin.Context) {
	id := c.Param("id")
	if err := h.workoutService.DeleteProgram(c.Request.Context(), id); err != nil {
		if errors.Is(err, domain.ErrNotFound) {
			response.Error(c, http.StatusNotFound, "NOT_FOUND", "Workout program not found.", nil)
			return
		}
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to delete workout program.", nil)
		return
	}
	if h.onMutate != nil {
		h.onMutate("workouts", "")
	}
	response.OK(c, http.StatusOK, DeletedIDResponse{Deleted: true, ID: id})
}
