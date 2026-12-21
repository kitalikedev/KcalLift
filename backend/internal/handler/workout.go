package handler

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/handler/response"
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

// WorkoutHandler serves workout recommendations, exercise library search, completions, and admin program CRUD.
type WorkoutHandler struct {
	workoutService service.WorkoutService
}

// NewWorkoutHandler constructs a WorkoutHandler.
func NewWorkoutHandler(workoutService service.WorkoutService) *WorkoutHandler {
	return &WorkoutHandler{workoutService: workoutService}
}

// ListExercises handles GET /api/v1/workouts/exercises with dynamic filters.
// @Summary Search exercise library
// @Tags Workouts
// @Produce json
// @Security BearerAuth
// @Param muscle_group query string false "Muscle group filter"
// @Param equipment query string false "Equipment filter"
// @Param difficulty query string false "Difficulty filter"
// @Param q query string false "Search query"
// @Success 200 {object} response.Envelope[[]domain.Exercise]
// @Router /api/v1/workouts/exercises [get]
func (h *WorkoutHandler) ListExercises(c *gin.Context) {
	exercises, err := h.workoutService.ListExercises(c.Request.Context(), domain.ExerciseFilter{
		MuscleGroup: c.Query("muscle_group"),
		Equipment:   c.Query("equipment"),
		Difficulty:  c.Query("difficulty"),
		Query:       c.Query("q"),
	})
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to query exercise library.", nil)
		return
	}
	c.Header("Cache-Control", "public, max-age=300")
	response.OK(c, http.StatusOK, exercises)
}

// GetRecommendation handles GET /api/v1/workouts/recommendations.
// @Summary Get best-matched adaptive workout split
// @Tags Workouts
// @Produce json
// @Security BearerAuth
// @Success 200 {object} response.Envelope[domain.WorkoutRecommendation]
// @Router /api/v1/workouts/recommendations [get]
func (h *WorkoutHandler) GetRecommendation(c *gin.Context) {
	claims, ok := requireClaims(c)
	if !ok {
		return
	}
	rec, cacheStatus, err := h.workoutService.GetRecommendation(c.Request.Context(), claims.UserID, time.Now().UTC())
	if err != nil {
		writeDomainError(c, err, domainErrorOpts{
			notFoundCode: "NOT_FOUND",
			notFoundMsg:  "Profile or active workout programs not found.",
			internalMsg:  "Unable to generate recommendation.",
		})
		return
	}
	response.OKWithCache(c, http.StatusOK, *rec, cacheStatus)
}

// ListCompletions handles GET /api/v1/workouts/completions.
func (h *WorkoutHandler) ListCompletions(c *gin.Context) {
	claims, ok := requireClaims(c)
	if !ok {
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
	claims, ok := requireClaims(c)
	if !ok {
		return
	}
	req, ok := bindAndValidate[CreateCompletionRequest](c)
	if !ok {
		return
	}
	row, err := h.workoutService.MarkComplete(c.Request.Context(), claims.UserID, req.ProgramID, req.SessionDayIndex, req.WeekStartDate)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to mark session complete.", nil)
		return
	}
	response.OK(c, http.StatusCreated, *row)
}

// DeleteCompletion handles DELETE /api/v1/workouts/completions/:id.
func (h *WorkoutHandler) DeleteCompletion(c *gin.Context) {
	claims, ok := requireClaims(c)
	if !ok {
		return
	}
	id, ok := parseUUIDParam(c, "id", "Completion ID")
	if !ok {
		return
	}
	if err := h.workoutService.RemoveCompletion(c.Request.Context(), claims.UserID, id); err != nil {
		writeDomainError(c, err, domainErrorOpts{
			notFoundCode: "NOT_FOUND",
			notFoundMsg:  "Completion record not found.",
			forbiddenMsg: "You do not own this completion record.",
			internalMsg:  "Unable to delete completion.",
		})
		return
	}
	response.OK(c, http.StatusOK, DeletedIDResponse{Deleted: true, ID: id.String()})
}

// CreateProgram handles POST /api/v1/workouts/programs (admin scope only).
func (h *WorkoutHandler) CreateProgram(c *gin.Context) {
	req, ok := bindAndValidate[UpsertProgramRequest](c)
	if !ok {
		return
	}
	p := toDomainProgram(*req)
	if err := h.workoutService.CreateProgram(c.Request.Context(), &p); err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to create workout program.", nil)
		return
	}
	response.OK(c, http.StatusCreated, p)
}

// UpdateProgram handles PUT /api/v1/workouts/programs/:id (admin scope only).
func (h *WorkoutHandler) UpdateProgram(c *gin.Context) {
	req, ok := bindJSON[UpsertProgramRequest](c)
	if !ok {
		return
	}
	req.ID = c.Param("id")
	if !validateRequest(c, *req) {
		return
	}
	p := toDomainProgram(*req)
	if err := h.workoutService.UpdateProgram(c.Request.Context(), &p); err != nil {
		writeDomainError(c, err, domainErrorOpts{
			notFoundCode: "NOT_FOUND",
			notFoundMsg:  "Workout program not found.",
			internalMsg:  "Unable to update workout program.",
		})
		return
	}
	response.OK(c, http.StatusOK, p)
}

// DeleteProgram handles DELETE /api/v1/workouts/programs/:id (admin scope only).
func (h *WorkoutHandler) DeleteProgram(c *gin.Context) {
	id := c.Param("id")
	if err := h.workoutService.DeleteProgram(c.Request.Context(), id); err != nil {
		writeDomainError(c, err, domainErrorOpts{
			notFoundCode: "NOT_FOUND",
			notFoundMsg:  "Workout program not found.",
			internalMsg:  "Unable to delete workout program.",
		})
		return
	}
	response.OK(c, http.StatusOK, DeletedIDResponse{Deleted: true, ID: id})
}

func toDomainProgram(req UpsertProgramRequest) domain.WorkoutProgram {
	return domain.WorkoutProgram{
		ID:              req.ID,
		Name:            req.Name,
		Goal:            req.Goal,
		ExperienceLevel: req.ExperienceLevel,
		Equipment:       req.Equipment,
		DaysPerWeek:     req.DaysPerWeek,
		Summary:         req.Summary,
		IsActive:        req.IsActive,
	}
}
