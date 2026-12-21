package handler

import (
	"errors"
	"io"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/handler/response"
	"github.com/kitalikedev/kcallift/backend/internal/service"
)

const maxMultipartBodyBytes = 6 * 1024 * 1024

// AnalyzeNoteJSONRequest handles JSON-only meal note analysis requests.
type AnalyzeNoteJSONRequest struct {
	Note          string `json:"note"`
	ForceFallback bool   `json:"force_fallback"`
}

// AIHandler serves POST /api/v1/ai/analyze-meal.
type AIHandler struct {
	aiService service.AIAnalysisService
}

// NewAIHandler constructs an AIHandler.
func NewAIHandler(aiService service.AIAnalysisService) *AIHandler {
	return &AIHandler{aiService: aiService}
}

// AnalyzeMeal accepts multipart/form-data (photo + note) or JSON note-only payloads.
// @Summary Analyze meal photo or note
// @Tags AI
// @Accept mpfd
// @Produce json
// @Security BearerAuth
// @Success 200 {object} response.Envelope[domain.AnalyzeMealResult]
// @Failure 400 {object} response.Envelope[any]
// @Failure 413 {object} response.Envelope[any]
// @Router /api/v1/ai/analyze-meal [post]
func (h *AIHandler) AnalyzeMeal(c *gin.Context) {
	claims, ok := requireClaims(c)
	if !ok {
		return
	}

	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maxMultipartBodyBytes)

	var in domain.AnalyzeMealInput
	ct := strings.ToLower(c.GetHeader("Content-Type"))
	if strings.HasPrefix(ct, "multipart/form-data") {
		if err := c.Request.ParseMultipartForm(maxMultipartBodyBytes); err != nil {
			if strings.Contains(strings.ToLower(err.Error()), "too large") {
				response.Error(c, http.StatusRequestEntityTooLarge, "FILE_TOO_LARGE", "Meal upload exceeds 5MB limit.", nil)
				return
			}
			response.Error(c, http.StatusBadRequest, "INVALID_MULTIPART", "Invalid multipart upload.", nil)
			return
		}
		in.Note = domain.SanitizeText(c.PostForm("note"))
		in.ForceFallback = strings.EqualFold(c.PostForm("force_fallback"), "true")

		file, _, err := c.Request.FormFile("image")
		if err == nil {
			defer func() { _ = file.Close() }()
			data, readErr := io.ReadAll(io.LimitReader(file, service.MaxMealImageBytes+1))
			if readErr != nil {
				response.Error(c, http.StatusBadRequest, "READ_IMAGE_ERROR", "Unable to read uploaded image.", nil)
				return
			}
			in.ImageBytes = data
		}
	} else {
		var req AnalyzeNoteJSONRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			response.Error(c, http.StatusBadRequest, "INVALID_JSON", "Invalid request body.", nil)
			return
		}
		in.Note = domain.SanitizeText(req.Note)
		in.ForceFallback = req.ForceFallback
	}

	if in.Note == "" && len(in.ImageBytes) == 0 {
		response.Error(c, http.StatusBadRequest, "EMPTY_INPUT", "Provide a meal photo or quick note.", nil)
		return
	}

	res, err := h.aiService.AnalyzeMeal(c.Request.Context(), claims.UserID, in)
	if err != nil {
		if errors.Is(err, domain.ErrValidation) {
			response.Error(c, http.StatusBadRequest, "INVALID_IMAGE", err.Error(), nil)
			return
		}
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to analyze meal.", nil)
		return
	}
	response.OK(c, http.StatusOK, *res)
}
