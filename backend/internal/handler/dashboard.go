package handler

import (
	"errors"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/handler/response"
	"github.com/kitalikedev/kcallift/backend/internal/middleware"
	"github.com/kitalikedev/kcallift/backend/internal/service"
)

// DashboardHandler serves daily nutrition summary and Closed-Loop Insight endpoints.
type DashboardHandler struct {
	dashboardService service.DashboardService
}

// NewDashboardHandler constructs a DashboardHandler.
func NewDashboardHandler(dashboardService service.DashboardService) *DashboardHandler {
	return &DashboardHandler{dashboardService: dashboardService}
}

// Summary handles GET /api/v1/dashboard/summary.
// @Summary Daily dashboard summary and Closed-Loop Insight
// @Tags Dashboard
// @Produce json
// @Security BearerAuth
// @Param date query string false "Target date (YYYY-MM-DD)"
// @Success 200 {object} response.Envelope[domain.DashboardSummary]
// @Router /api/v1/dashboard/summary [get]
func (h *DashboardHandler) Summary(c *gin.Context) {
	claims, ok := middleware.AuthClaims(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required.", nil)
		return
	}
	dateISO := c.Query("date")
	if dateISO == "" {
		dateISO = time.Now().UTC().Format("2006-01-02")
	}
	summary, cacheStatus, err := h.dashboardService.GetSummary(c.Request.Context(), claims.UserID, dateISO)
	if err != nil {
		if errors.Is(err, domain.ErrNotFound) {
			response.Error(c, http.StatusNotFound, "PROFILE_NOT_FOUND", "Complete onboarding to view dashboard summary.", nil)
			return
		}
		response.Error(c, http.StatusInternalServerError, "INTERNAL_ERROR", "Unable to load dashboard summary.", nil)
		return
	}
	response.OKWithCache(c, http.StatusOK, *summary, cacheStatus)
}
