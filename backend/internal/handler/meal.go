package handler

import (
	"errors"
	"math"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/handler/response"
	"github.com/kitalikedev/kcallift/backend/internal/middleware"
	"github.com/kitalikedev/kcallift/backend/internal/repository"
	"github.com/kitalikedev/kcallift/backend/internal/service"
)

// MealItemRequest defines one food item inside a meal log request.
type MealItemRequest struct {
	FoodRefID   *string `json:"food_ref_id" validate:"omitempty,uuid"`
	Name        string  `json:"name" validate:"required,min=1,max=120"`
	PortionText string  `json:"portion_text" validate:"required,min=1,max=64"`
	Calories    int     `json:"calories" validate:"min=0,max=10000"`
	ProteinG    float64 `json:"protein_g" validate:"min=0,max=500"`
	CarbsG      float64 `json:"carbs_g" validate:"min=0,max=1000"`
	FatG        float64 `json:"fat_g" validate:"min=0,max=500"`
	SortOrder   int     `json:"sort_order" validate:"min=0"`
}

// SaveMealRequest defines the validated body for POST/PUT /api/v1/meals.
type SaveMealRequest struct {
	LoggedDate        string            `json:"logged_date" validate:"required,datetime=2006-01-02"`
	MealType          string            `json:"meal_type" validate:"required,oneof=breakfast lunch dinner snack"`
	Title             string            `json:"title" validate:"required,min=2,max=120"`
	Source            string            `json:"source" validate:"omitempty,oneof=photo note hybrid manual"`
	RawNote           string            `json:"raw_note" validate:"max=500"`
	ImageKey          *string           `json:"image_key" validate:"omitempty,max=255"`
	AIConfidence      string            `json:"ai_confidence" validate:"omitempty,oneof=high medium low"`
	PortionMultiplier float64           `json:"portion_multiplier" validate:"required,min=0.25,max=2.5"`
	Items             []MealItemRequest `json:"items" validate:"required,min=1,max=30,dive"`
}

// DeleteMealResponse confirms removal of an owned meal log.
type DeleteMealResponse struct {
	Deleted bool   `json:"deleted"`
	ID      string `json:"id"`
}

// MealHandler serves /api/v1/meals and /api/v1/workouts/exercises endpoints.
type MealHandler struct {
	mealService  service.MealService
	exerciseRepo repository.ExerciseRepository
	validator    *validator.Validate
	onMutate     func(userID, date string)
}

// NewMealHandler constructs a MealHandler with an optional cache-invalidation hook.
func NewMealHandler(
	mealService service.MealService,
	exerciseRepo repository.ExerciseRepository,
	onMutate func(userID, date string),
) *MealHandler {
	return &MealHandler{
		mealService:  mealService,
		exerciseRepo: exerciseRepo,
		validator:    validator.New(),
		onMutate:     onMutate,
	}
}

// List handles GET /api/v1/meals with dynamic filtering and pagination.
// @Summary List meal history
// @Tags Meals
// @Produce json
// @Security BearerAuth
// @Param from query string false "Start date (YYYY-MM-DD)"
// @Param to query string false "End date (YYYY-MM-DD)"
// @Param meal_type query string false "Meal type filter"
// @Param min_cal query int false "Minimum calories"
// @Param max_cal query int false "Maximum calories"
// @Param q query string false "Keyword search"
// @Param page query int false "Page number"
// @Param page_size query int false "Page size (1-100)"
// @Success 200 {object} response.Envelope[[]domain.MealLog]
// @Router /api/v1/meals [get]
func (h *MealHandler) List(c *gin.Context) {
	claims, ok := middleware.AuthClaims(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required.", nil)
		return
	}
	filter := domain.MealFilter{
		From:     c.Query("from"),
		To:       c.Query("to"),
		MealType: c.Query("meal_type"),
		Query:    c.Query("q"),
		Page:     queryInt(c, "page", 1),
		PageSize: queryInt(c, "page_size", 20),
	}
	if filter.PageSize > 100 {
		filter.PageSize = 100
	}
	if raw := c.Query("min_cal"); raw != "" {
		if v, err := strconv.Atoi(raw); err == nil && v >= 0 {
			filter.MinCal = &v
		}
	}
	if raw := c.Query("max_cal"); raw != "" {
		if v, err := strconv.Atoi(raw); err == nil && v >= 0 {
			filter.MaxCal = &v
		}
	}

	meals, total, err := h.mealService.List(c.Request.Context(), claims.UserID, filter)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to list meals.", nil)
		return
	}
	totalPages := int(math.Ceil(float64(total) / float64(filter.PageSize)))
	c.JSON(http.StatusOK, response.Envelope[[]domain.MealLog]{
		Data: &meals,
		Meta: response.Meta{
			RequestID: response.RequestID(c),
			Pagination: &response.Pagination{
				Page:       filter.Page,
				PageSize:   filter.PageSize,
				TotalItems: int(total),
				TotalPages: totalPages,
			},
		},
		Error: nil,
	})
}

// Create handles POST /api/v1/meals.
// @Summary Create meal log
// @Tags Meals
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param payload body SaveMealRequest true "Meal entry"
// @Success 201 {object} response.Envelope[domain.MealLog]
// @Router /api/v1/meals [post]
func (h *MealHandler) Create(c *gin.Context) {
	claims, ok := middleware.AuthClaims(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required.", nil)
		return
	}
	var req SaveMealRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_JSON", "Invalid request body.", nil)
		return
	}
	if fields := validateStructFields(h.validator, req); len(fields) > 0 {
		response.Error(c, http.StatusBadRequest, "VALIDATION_ERROR", "Please fix the highlighted fields.", fields)
		return
	}
	meal, err := h.mealService.Create(c.Request.Context(), claims.UserID, toSaveMealInput(req))
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to create meal log.", nil)
		return
	}
	if h.onMutate != nil {
		h.onMutate(claims.UserID.String(), meal.LoggedDate)
	}
	response.OK(c, http.StatusCreated, *meal)
}

// Update handles PUT /api/v1/meals/:id with strict ownership verification.
// @Summary Update meal log
// @Tags Meals
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param id path string true "Meal UUID"
// @Param payload body SaveMealRequest true "Updated meal entry"
// @Success 200 {object} response.Envelope[domain.MealLog]
// @Failure 403 {object} response.Envelope[any]
// @Failure 404 {object} response.Envelope[any]
// @Router /api/v1/meals/{id} [put]
func (h *MealHandler) Update(c *gin.Context) {
	claims, ok := middleware.AuthClaims(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required.", nil)
		return
	}
	mealID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_ID", "Meal ID must be a valid UUID.", nil)
		return
	}
	var req SaveMealRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_JSON", "Invalid request body.", nil)
		return
	}
	if fields := validateStructFields(h.validator, req); len(fields) > 0 {
		response.Error(c, http.StatusBadRequest, "VALIDATION_ERROR", "Please fix the highlighted fields.", fields)
		return
	}
	meal, err := h.mealService.Update(c.Request.Context(), claims.UserID, mealID, toSaveMealInput(req))
	if err != nil {
		if errors.Is(err, domain.ErrNotFound) {
			response.Error(c, http.StatusNotFound, "MEAL_NOT_FOUND", "Meal log not found.", nil)
			return
		}
		if errors.Is(err, domain.ErrForbidden) {
			response.Error(c, http.StatusForbidden, "FORBIDDEN", "You do not own this meal log.", nil)
			return
		}
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to update meal log.", nil)
		return
	}
	if h.onMutate != nil {
		h.onMutate(claims.UserID.String(), meal.LoggedDate)
	}
	response.OK(c, http.StatusOK, *meal)
}

// Delete handles DELETE /api/v1/meals/:id with strict ownership verification.
// @Summary Delete meal log
// @Tags Meals
// @Produce json
// @Security BearerAuth
// @Param id path string true "Meal UUID"
// @Success 200 {object} response.Envelope[DeleteMealResponse]
// @Failure 403 {object} response.Envelope[any]
// @Failure 404 {object} response.Envelope[any]
// @Router /api/v1/meals/{id} [delete]
func (h *MealHandler) Delete(c *gin.Context) {
	claims, ok := middleware.AuthClaims(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required.", nil)
		return
	}
	mealID, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "INVALID_ID", "Meal ID must be a valid UUID.", nil)
		return
	}
	if err := h.mealService.Delete(c.Request.Context(), claims.UserID, mealID); err != nil {
		if errors.Is(err, domain.ErrNotFound) {
			response.Error(c, http.StatusNotFound, "MEAL_NOT_FOUND", "Meal log not found.", nil)
			return
		}
		if errors.Is(err, domain.ErrForbidden) {
			response.Error(c, http.StatusForbidden, "FORBIDDEN", "You do not own this meal log.", nil)
			return
		}
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to delete meal log.", nil)
		return
	}
	if h.onMutate != nil {
		h.onMutate(claims.UserID.String(), "")
	}
	response.OK(c, http.StatusOK, DeleteMealResponse{Deleted: true, ID: mealID.String()})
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
func (h *MealHandler) ListExercises(c *gin.Context) {
	exercises, err := h.exerciseRepo.List(c.Request.Context(), domain.ExerciseFilter{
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

func toSaveMealInput(req SaveMealRequest) service.SaveMealInput {
	items := make([]service.MealItemInput, len(req.Items))
	for i, it := range req.Items {
		var refID *uuid.UUID
		if it.FoodRefID != nil && *it.FoodRefID != "" {
			if parsed, err := uuid.Parse(*it.FoodRefID); err == nil {
				refID = &parsed
			}
		}
		items[i] = service.MealItemInput{
			FoodRefID:   refID,
			Name:        it.Name,
			PortionText: it.PortionText,
			Calories:    it.Calories,
			ProteinG:    it.ProteinG,
			CarbsG:      it.CarbsG,
			FatG:        it.FatG,
			SortOrder:   it.SortOrder,
		}
	}
	return service.SaveMealInput{
		LoggedDate:        req.LoggedDate,
		MealType:          req.MealType,
		Title:             req.Title,
		Source:            req.Source,
		RawNote:           req.RawNote,
		ImageKey:          req.ImageKey,
		AIConfidence:      req.AIConfidence,
		PortionMultiplier: req.PortionMultiplier,
		Items:             items,
	}
}

func queryInt(c *gin.Context, key string, fallback int) int {
	raw := c.Query(key)
	if raw == "" {
		return fallback
	}
	v, err := strconv.Atoi(raw)
	if err != nil || v <= 0 {
		return fallback
	}
	return v
}
