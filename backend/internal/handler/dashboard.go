package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/kitalikedev/kcallift/backend/internal/handler/response"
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
	claims, ok := requireClaims(c)
	if !ok {
		return
	}
	summary, cacheStatus, err := h.dashboardService.GetSummary(c.Request.Context(), claims.UserID, c.Query("date"))
	if err != nil {
		writeDomainError(c, err, domainErrorOpts{
			notFoundCode: "PROFILE_NOT_FOUND",
			notFoundMsg:  "Complete onboarding to view dashboard summary.",
			internalMsg:  "Unable to load dashboard summary.",
		})
		return
	}
	response.OKWithCache(c, http.StatusOK, *summary, cacheStatus)
}
